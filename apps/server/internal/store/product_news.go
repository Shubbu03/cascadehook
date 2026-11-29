package store

import (
	"context"
	"fmt"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
)

type ProductNewsUser struct {
	ID      uuid.UUID
	Subject string
	Synced  bool
}


func (s *Store) ProductNewsUsers(ctx context.Context) ([]ProductNewsUser, error) {
	rows, err := s.pool.Query(ctx, `SELECT id, identity_subject, product_news_synced_at IS NOT NULL
		FROM users WHERE deletion_requested_at IS NULL ORDER BY id`)
	if err != nil {
		return nil, fmt.Errorf("list product news users: %w", err)
	}
	users, err := pgx.CollectRows(rows, pgx.RowToStructByPos[ProductNewsUser])
	if err != nil {
		return nil, fmt.Errorf("read product news users: %w", err)
	}
	return users, nil
}

func (s *Store) MarkProductNewsSynced(ctx context.Context, id uuid.UUID) error {
	if _, err := s.pool.Exec(ctx, `UPDATE users SET product_news_synced_at = clock_timestamp()
		WHERE id = $1 AND product_news_synced_at IS NULL`, id); err != nil {
		return fmt.Errorf("mark product news synced: %w", err)
	}
	return nil
}
