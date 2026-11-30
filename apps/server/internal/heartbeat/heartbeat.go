// Package heartbeat pings an external uptime monitor while the delivery loop is healthy.
package heartbeat

import (
	"context"
	"fmt"
	"log/slog"
	"net/http"
	"net/url"
	"sync/atomic"
	"time"
)

const (
	Interval       = time.Minute
	requestTimeout = 10 * time.Second
)

// URL is the monitor's ping address. It embeds the monitor's token, so it is never printed.
type URL string

func (URL) String() string                 { return "[redacted heartbeat URL]" }
func (URL) GoString() string               { return "[redacted heartbeat URL]" }
func (URL) LogValue() slog.Value           { return slog.StringValue("[redacted heartbeat URL]") }
func (u URL) MarshalText() ([]byte, error) { return []byte(u.String()), nil }

func ParseURL(value string) (URL, error) {
	parsed, err := url.Parse(value)
	if err != nil || parsed.Scheme != "https" || parsed.Host == "" || parsed.User != nil {
		return "", fmt.Errorf("HEARTBEAT_URL must be an https URL")
	}
	return URL(value), nil
}

// Monitor is nil-safe so callers can mark progress without checking whether a URL is configured.
type Monitor struct {
	url     URL
	client  *http.Client
	healthy atomic.Int64
	now     func() time.Time
}

func New(target URL) *Monitor {
	if target == "" {
		return nil
	}
	return &Monitor{url: target, client: &http.Client{Timeout: requestTimeout}, now: time.Now}
}

// Mark records that the delivery loop just completed a healthy iteration.
func (m *Monitor) Mark() {
	if m != nil {
		m.healthy.Store(m.now().UnixNano())
	}
}

// Run pings only while Mark is recent, so a stalled loop or an unreachable
// database stops the pings even though this goroutine keeps running.
func (m *Monitor) Run(ctx context.Context, logger *slog.Logger) {
	if m == nil {
		return
	}
	ticker := time.NewTicker(Interval)
	defer ticker.Stop()
	for {
		select {
		case <-ctx.Done():
			return
		case <-ticker.C:
			if m.fresh() {
				m.ping(ctx, logger)
			}
		}
	}
}

func (m *Monitor) fresh() bool {
	last := m.healthy.Load()
	return last != 0 && m.now().Sub(time.Unix(0, last)) <= 2*Interval
}

func (m *Monitor) ping(ctx context.Context, logger *slog.Logger) {
	request, err := http.NewRequestWithContext(ctx, http.MethodGet, string(m.url), nil)
	if err != nil {
		return
	}
	response, err := m.client.Do(request)
	// The error text contains the URL, so only the failure kind is logged.
	if err != nil {
		if ctx.Err() == nil {
			logger.Warn("heartbeat ping failed", "reason", "request")
		}
		return
	}
	_ = response.Body.Close()
	if response.StatusCode >= 300 {
		logger.Warn("heartbeat ping failed", "status", response.StatusCode)
	}
}
