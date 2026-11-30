package heartbeat

import (
	"bytes"
	"context"
	"fmt"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"strings"
	"sync/atomic"
	"testing"
	"time"
)

func TestParseURL(t *testing.T) {
	for value, ok := range map[string]bool{
		"https://uptime.betterstack.com/api/v1/heartbeat/abc": true,
		"http://uptime.betterstack.com/api/v1/heartbeat/abc":  false,
		"https://user:pass@example.com/":                      false,
		"not a url":                                           false,
		"":                                                    false,
	} {
		if _, err := ParseURL(value); (err == nil) != ok {
			t.Errorf("ParseURL(%q) error = %v, want ok=%v", value, err, ok)
		}
	}
}

func TestURLIsRedacted(t *testing.T) {
	secret := URL("https://uptime.betterstack.com/api/v1/heartbeat/token123")
	var logs bytes.Buffer
	slog.New(slog.NewJSONHandler(&logs, nil)).Info("x", "url", secret)
	for _, formatted := range []string{fmt.Sprint(secret), fmt.Sprintf("%v %+v %#v %s", secret, secret, secret, secret), logs.String()} {
		if strings.Contains(formatted, "token123") {
			t.Fatalf("heartbeat URL leaked: %s", formatted)
		}
	}
}

func TestPingsOnlyWhileFresh(t *testing.T) {
	var pings atomic.Int32
	server := httptest.NewTLSServer(http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) { pings.Add(1) }))
	defer server.Close()
	now := time.Unix(1_800_000_000, 0)
	monitor := New(URL(server.URL))
	monitor.client = server.Client()
	monitor.now = func() time.Time { return now }
	logger := slog.New(slog.NewTextHandler(&bytes.Buffer{}, nil))

	if monitor.fresh() {
		t.Fatal("fresh before any Mark")
	}
	monitor.Mark()
	now = now.Add(2 * Interval)
	if !monitor.fresh() {
		t.Fatal("not fresh within two intervals")
	}
	monitor.ping(context.Background(), logger)
	if pings.Load() != 1 {
		t.Fatalf("pings = %d, want 1", pings.Load())
	}
	now = now.Add(time.Second)
	if monitor.fresh() {
		t.Fatal("still fresh after two intervals without Mark")
	}
}

func TestNilMonitor(t *testing.T) {
	monitor := New("")
	monitor.Mark()
	monitor.Run(context.Background(), slog.Default())
}
