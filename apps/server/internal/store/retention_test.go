package store

import (
	"testing"
	"time"

	"cascadehook/internal/retention"
)

// Every phase's SQL must plan and run against the migrated schema, including the plan-aware cutoffs.
func TestRetentionPhasesRun(t *testing.T) {
	s := notificationTestStore(t)
	reference := time.Now().UTC()
	for _, phase := range retention.Phases() {
		batch := retention.Batch{Phase: phase, Limit: 10, Reference: reference,
			Cutoff: reference.AddDate(0, 0, -30), NotificationCutoff: reference.AddDate(0, 0, -90)}
		if _, err := s.PreviewRetentionBatch(t.Context(), batch); err != nil {
			t.Fatalf("preview %s: %v", phase, err)
		}
		if phase == retention.DeleteProviderAccounts {
			continue // Runs outside a database transaction, through the provider client.
		}
		if _, err := s.CleanupRetentionBatch(t.Context(), batch); err != nil {
			t.Fatalf("cleanup %s: %v", phase, err)
		}
	}
}
