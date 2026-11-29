// newsctl keeps the Resend product news segment in step with active accounts.
// Resend sends the Broadcasts and runs their unsubscribe flow.
package main

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"flag"
	"fmt"
	"io"
	"log/slog"
	"net/http"
	"net/url"
	"os"
	"regexp"
	"strings"
	"time"

	"cascadehook/internal/clerk"
	"cascadehook/internal/config"
	"cascadehook/internal/store"
)

const usage = "usage: newsctl sync --segment SEGMENT_ID [--dry-run]"

var segmentPattern = regexp.MustCompile(`^[A-Za-z0-9-]{8,64}$`)

type report struct {
	Users          int  `json:"active_users"`
	Added          int  `json:"added"`
	AlreadyInList  int  `json:"already_in_resend"`
	PreviouslyDone int  `json:"previously_synced"`
	NoVerified     int  `json:"no_verified_email"`
	Removed        int  `json:"removed_closed_accounts"`
	DryRun         bool `json:"dry_run"`
}

func main() {
	if err := run(); err != nil {
		slog.Error("newsctl failed", "error", err)
		os.Exit(1)
	}
}

func run() error {
	if len(os.Args) < 2 || os.Args[1] != "sync" {
		return errors.New(usage)
	}
	flags := flag.NewFlagSet("newsctl sync", flag.ContinueOnError)
	segment := flags.String("segment", "", "Resend segment ID that product news Broadcasts are sent to")
	dryRun := flags.Bool("dry-run", false, "report what would change without writing")
	if err := flags.Parse(os.Args[2:]); err != nil {
		if errors.Is(err, flag.ErrHelp) {
			return nil
		}
		return err
	}
	if flags.NArg() != 0 || !segmentPattern.MatchString(*segment) {
		return errors.New(usage)
	}
	cfg, err := config.LoadAPI()
	if err != nil {
		return err
	}
	// Contacts need a full-access key; the worker's key can stay sending-only.
	key := os.Getenv("RESEND_CONTACTS_API_KEY")
	if key == "" {
		key = cfg.Email.APIKey
	}
	if !strings.HasPrefix(key, "re_") {
		return errors.New("set RESEND_CONTACTS_API_KEY to a Resend API key with full access")
	}
	identity, err := clerk.New(cfg.ClerkBackend)
	if err != nil || identity == nil {
		return errors.New("CLERK_SECRET_KEY is required to look up account emails")
	}
	ctx, cancel := context.WithTimeout(context.Background(), 15*time.Minute)
	defer cancel()
	db, err := store.Open(ctx, cfg.DatabaseURL)
	if err != nil {
		return err
	}
	defer db.Close()

	users, err := db.ProductNewsUsers(ctx)
	if err != nil {
		return err
	}
	emails := make(map[string]string, len(users))
	for start := 0; start < len(users); start += 100 {
		batch := users[start:min(start+100, len(users))]
		subjects := make([]string, len(batch))
		for i, user := range batch {
			subjects[i] = user.Subject
		}
		profiles, err := identity.MemberProfiles(ctx, subjects)
		if err != nil {
			return err
		}
		for subject, profile := range profiles {
			emails[subject] = profile.Email
		}
	}

	resend := &resendClient{key: key, http: &http.Client{Timeout: 15 * time.Second}}
	all, err := resend.contacts(ctx, "")
	if err != nil {
		return err
	}
	inSegment, err := resend.contacts(ctx, *segment)
	if err != nil {
		return err
	}
	known := make(map[string]bool, len(all))
	for _, contact := range all {
		known[strings.ToLower(contact.Email)] = true
	}

	result := report{Users: len(users), DryRun: *dryRun}
	active := make(map[string]bool, len(users))
	for _, user := range users {
		email := emails[user.Subject]
		if email == "" {
			result.NoVerified++
			continue
		}
		active[strings.ToLower(email)] = true
		switch {
		case user.Synced:
			result.PreviouslyDone++
		case known[strings.ToLower(email)]:
			result.AlreadyInList++
			if !*dryRun {
				if err := db.MarkProductNewsSynced(ctx, user.ID); err != nil {
					return err
				}
			}
		default:
			result.Added++
			if *dryRun {
				continue
			}
			if err := resend.create(ctx, email, *segment); err != nil {
				return err
			}
			if err := db.MarkProductNewsSynced(ctx, user.ID); err != nil {
				return err
			}
		}
	}
	for _, contact := range inSegment {
		if active[strings.ToLower(contact.Email)] {
			continue
		}
		result.Removed++
		if !*dryRun {
			if err := resend.remove(ctx, contact.ID); err != nil {
				return err
			}
		}
	}
	return json.NewEncoder(os.Stdout).Encode(result)
}

type contact struct {
	ID    string `json:"id"`
	Email string `json:"email"`
}

type resendClient struct {
	key  string
	http *http.Client
}

func (c *resendClient) contacts(ctx context.Context, segment string) ([]contact, error) {
	var all []contact
	after := ""
	for {
		query := url.Values{"limit": {"100"}}
		if segment != "" {
			query.Set("segment_id", segment)
		}
		if after != "" {
			query.Set("after", after)
		}
		var page struct {
			HasMore bool      `json:"has_more"`
			Data    []contact `json:"data"`
		}
		if err := c.call(ctx, http.MethodGet, "/contacts?"+query.Encode(), nil, &page); err != nil {
			return nil, err
		}
		all = append(all, page.Data...)
		if !page.HasMore || len(page.Data) == 0 {
			return all, nil
		}
		after = page.Data[len(page.Data)-1].ID
	}
}

func (c *resendClient) create(ctx context.Context, email, segment string) error {
	body := map[string]any{"email": email, "unsubscribed": false, "segments": []map[string]string{{"id": segment}}}
	return c.call(ctx, http.MethodPost, "/contacts", body, nil)
}

func (c *resendClient) remove(ctx context.Context, id string) error {
	return c.call(ctx, http.MethodDelete, "/contacts/"+url.PathEscape(id), nil, nil)
}

// call never returns response bodies, which can echo contact addresses.
func (c *resendClient) call(ctx context.Context, method, path string, body, out any) error {
	var data []byte
	if body != nil {
		var err error
		if data, err = json.Marshal(body); err != nil {
			return err
		}
	}
	endpoint := strings.SplitN(path, "?", 2)[0]
	for attempt := 0; ; attempt++ {
		request, err := http.NewRequestWithContext(ctx, method, "https://api.resend.com"+path, bytes.NewReader(data))
		if err != nil {
			return err
		}
		request.Header.Set("Authorization", "Bearer "+c.key)
		request.Header.Set("Content-Type", "application/json")
		response, err := c.http.Do(request)
		if err != nil {
			return fmt.Errorf("resend %s %s unavailable", method, endpoint)
		}
		reply, _ := io.ReadAll(io.LimitReader(response.Body, 4<<20))
		response.Body.Close()
		// Resend allows a few requests per second; back off and retry when throttled.
		if response.StatusCode == http.StatusTooManyRequests && attempt < 5 {
			time.Sleep(time.Duration(attempt+1) * time.Second)
			continue
		}
		if response.StatusCode < 200 || response.StatusCode >= 300 {
			return fmt.Errorf("resend %s %s returned HTTP %d", method, endpoint, response.StatusCode)
		}
		time.Sleep(600 * time.Millisecond)
		if out != nil && json.Unmarshal(reply, out) != nil {
			return fmt.Errorf("invalid resend response")
		}
		return nil
	}
}
