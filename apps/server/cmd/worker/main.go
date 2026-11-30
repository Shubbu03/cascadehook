package main

import (
	"context"
	"log/slog"
	"os"
	"time"

	"cascadehook/internal/clerk"
	"cascadehook/internal/config"
	"cascadehook/internal/delivery"
	"cascadehook/internal/heartbeat"
	"cascadehook/internal/mailoutbox"
	"cascadehook/internal/notifications"
	"cascadehook/internal/process"
	"cascadehook/internal/signing"
	"cascadehook/internal/store"
	"cascadehook/internal/telemetry"
	"cascadehook/internal/worker"
)

func main() {
	if err := run(); err != nil {
		slog.Error("worker failed", "error", err)
		os.Exit(1)
	}
}

func run() error {
	// Configuration failures also use structured logging.
	process.StartLogging("worker", os.Stdout)
	cfg, err := config.LoadWorker()
	if err != nil {
		return err
	}
	logger := process.Logger("worker", os.Stdout, cfg.LogLevel)
	vault, err := signing.NewVaultWithPrevious(cfg.SigningEncryptionKey, cfg.PreviousEncryptionKey)
	if err != nil {
		return err
	}
	outbound, err := delivery.NewClient(cfg.Concurrency, cfg.DestinationConcurrency)
	if err != nil {
		return err
	}
	defer outbound.CloseIdleConnections()
	identity, err := clerk.New(cfg.ClerkBackend)
	if err != nil {
		return err
	}
	if identity != nil {
		defer identity.CloseIdleConnections()
	}
	emailCipher, err := mailoutbox.NewCipher(cfg.SigningEncryptionKey, cfg.PreviousEncryptionKey)
	if err != nil {
		return err
	}

	ctx, stop := process.SignalContext()
	defer stop()
	go func() {
		<-ctx.Done()
		// A second signal can terminate immediately while the first stops the loop.
		stop()
	}()

	db, err := store.Open(ctx, cfg.DatabaseURL)
	if err != nil {
		return err
	}
	defer db.Close()
	readyCtx, cancel := context.WithTimeout(ctx, 5*time.Second)
	err = db.Ready(readyCtx)
	cancel()
	if err != nil {
		return err
	}

	var metrics *telemetry.Metrics
	var workerMetrics *telemetry.Worker
	if cfg.Metrics.Enabled() {
		metrics = telemetry.New("worker", db.PoolStats)
		workerMetrics = metrics.Worker(cfg.Concurrency)
		metrics.Queue(db)
	}
	return telemetry.Run(
		ctx,
		cfg.Metrics,
		metrics,
		logger,
		func(serviceCtx context.Context) error {
			maintenanceCtx, stopMaintenance := context.WithCancel(serviceCtx)
			defer stopMaintenance()
			maintenanceDone := make(chan struct{})
			emailDone := make(chan struct{})
			heartbeatDone := make(chan struct{})
			beat := heartbeat.New(cfg.HeartbeatURL)
			go func() {
				defer close(heartbeatDone)
				beat.Run(maintenanceCtx, logger)
			}()
			go func() {
				defer close(emailDone)
				mailoutbox.Run(maintenanceCtx, cfg.Email, db, identity, emailCipher, logger)
			}()
			go func() {
				defer close(maintenanceDone)
				notifications.RunMaintenance(maintenanceCtx, db, logger)
			}()
			err := worker.Run(
				serviceCtx,
				worker.Options{
					PollInterval:           cfg.PollInterval,
					ShutdownTimeout:        cfg.ShutdownTimeout,
					Concurrency:            cfg.Concurrency,
					DestinationConcurrency: cfg.DestinationConcurrency,
					ClaimBatchSize:         cfg.ClaimBatchSize,
					Metrics:                workerMetrics,
					Heartbeat:              beat,
				},
				db,
				outbound,
				vault,
				logger,
			)
			stopMaintenance()
			<-maintenanceDone
			<-emailDone
			<-heartbeatDone
			return err
		},
	)
}
