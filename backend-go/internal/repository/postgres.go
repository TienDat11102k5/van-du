package repository

import (
	"context"
	"errors"
	"fmt"
	"strings"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgconn"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/vandu/api/internal/domain"
)

// PostgresStore implements DestinationRepository and InquiryRepository
// backed by PostgreSQL via pgx/v5 connection pooling.
type PostgresStore struct {
	pool *pgxpool.Pool
}

func NewPostgresStore(ctx context.Context, databaseURL string) (*PostgresStore, error) {
	cfg, err := pgxpool.ParseConfig(databaseURL)
	if err != nil {
		return nil, fmt.Errorf("parse database url: %w", err)
	}
	cfg.MaxConns = 10

	pool, err := pgxpool.NewWithConfig(ctx, cfg)
	if err != nil {
		return nil, fmt.Errorf("create pgx pool: %w", err)
	}

	pingCtx, cancel := context.WithTimeout(ctx, 5*time.Second)
	defer cancel()
	if err := pool.Ping(pingCtx); err != nil {
		pool.Close()
		return nil, fmt.Errorf("ping postgres: %w", err)
	}

	return &PostgresStore{pool: pool}, nil
}

func (s *PostgresStore) Ping(ctx context.Context) error {
	return s.pool.Ping(ctx)
}

func (s *PostgresStore) Close() {
	s.pool.Close()
}

func (s *PostgresStore) Destinations() DestinationRepository {
	return &postgresDestinationRepo{pool: s.pool}
}

func (s *PostgresStore) Inquiries() InquiryRepository {
	return &postgresInquiryRepo{pool: s.pool}
}

// SeedDestinationsIfEmpty inserts the curated 5 destinations idempotently
// when the destinations table is empty.
func (s *PostgresStore) SeedDestinationsIfEmpty(ctx context.Context) error {
	var count int
	if err := s.pool.QueryRow(ctx, `SELECT COUNT(*) FROM destinations`).Scan(&count); err != nil {
		return fmt.Errorf("count destinations: %w", err)
	}
	if count > 0 {
		return nil
	}

	tx, err := s.pool.Begin(ctx)
	if err != nil {
		return fmt.Errorf("begin seed tx: %w", err)
	}
	defer func() {
		_ = tx.Rollback(ctx)
	}()

	const insertDest = `
		INSERT INTO destinations (
			slug, name, province, region, region_label, difficulty, difficulty_label,
			image, image_aspect, coordinates, elevation, best_season, duration_days,
			price_from_vnd, tagline, summary, editorial_note, highlights
		) VALUES (
			$1, $2, $3, $4, $5, $6, $7,
			$8, $9, $10, $11, $12, $13,
			$14, $15, $16, $17, $18
		) ON CONFLICT (slug) DO NOTHING`

	const insertDay = `
		INSERT INTO itinerary_days (destination_slug, day, title, summary, highlight)
		VALUES ($1, $2, $3, $4, $5)
		ON CONFLICT (destination_slug, day) DO NOTHING`

	for _, d := range SeedDestinations() {
		if _, err := tx.Exec(
			ctx,
			insertDest,
			d.Slug, d.Name, d.Province, string(d.Region), d.RegionLabel,
			string(d.Difficulty), d.DifficultyLabel, d.Image, d.ImageAspect,
			d.Coordinates, d.Elevation, d.BestSeason, d.DurationDays,
			d.PriceFromVnd, d.Tagline, d.Summary, d.EditorialNote, d.Highlights,
		); err != nil {
			return fmt.Errorf("seed destination %s: %w", d.Slug, err)
		}

		for _, day := range d.Itinerary {
			if _, err := tx.Exec(
				ctx,
				insertDay,
				d.Slug, day.Day, day.Title, day.Summary, day.Highlight,
			); err != nil {
				return fmt.Errorf("seed itinerary %s day %d: %w", d.Slug, day.Day, err)
			}
		}
	}

	if err := tx.Commit(ctx); err != nil {
		return fmt.Errorf("commit seed tx: %w", err)
	}
	return nil
}

type postgresDestinationRepo struct {
	pool *pgxpool.Pool
}

func (r *postgresDestinationRepo) FindAll(ctx context.Context, filter domain.DestinationFilter) ([]domain.Destination, error) {
	conditions := make([]string, 0, 2)
	args := make([]any, 0, 2)

	if filter.Region != "" {
		args = append(args, string(filter.Region))
		conditions = append(conditions, fmt.Sprintf("region = $%d", len(args)))
	}
	if filter.Difficulty != "" {
		args = append(args, string(filter.Difficulty))
		conditions = append(conditions, fmt.Sprintf("difficulty = $%d", len(args)))
	}

	sqlQuery := `
		SELECT
			slug, name, province, region, region_label, difficulty, difficulty_label,
			image, image_aspect, coordinates, elevation, best_season, duration_days,
			price_from_vnd, tagline, summary, editorial_note, highlights
		FROM destinations`
	if len(conditions) > 0 {
		sqlQuery += " WHERE " + strings.Join(conditions, " AND ")
	}
	sqlQuery += " ORDER BY price_from_vnd ASC, slug ASC"

	rows, err := r.pool.Query(ctx, sqlQuery, args...)
	if err != nil {
		return nil, fmt.Errorf("query destinations: %w", err)
	}
	defer rows.Close()

	items := make([]domain.Destination, 0)
	slugs := make([]string, 0)
	for rows.Next() {
		var d domain.Destination
		var region, difficulty string
		if err := rows.Scan(
			&d.Slug, &d.Name, &d.Province, &region, &d.RegionLabel,
			&difficulty, &d.DifficultyLabel, &d.Image, &d.ImageAspect,
			&d.Coordinates, &d.Elevation, &d.BestSeason, &d.DurationDays,
			&d.PriceFromVnd, &d.Tagline, &d.Summary, &d.EditorialNote, &d.Highlights,
		); err != nil {
			return nil, fmt.Errorf("scan destination: %w", err)
		}
		d.Region = domain.Region(region)
		d.Difficulty = domain.Difficulty(difficulty)
		if d.Highlights == nil {
			d.Highlights = []string{}
		}
		d.Itinerary = []domain.ItineraryDay{}
		items = append(items, d)
		slugs = append(slugs, d.Slug)
	}
	if err := rows.Err(); err != nil {
		return nil, fmt.Errorf("iterate destinations: %w", err)
	}

	if len(slugs) > 0 {
		itineraryMap, err := fetchItineraryDays(ctx, r.pool, slugs)
		if err != nil {
			return nil, err
		}
		for i := range items {
			if days, ok := itineraryMap[items[i].Slug]; ok {
				items[i].Itinerary = days
			}
		}
	}

	query := normalizeVietnamese(filter.Q)
	if query == "" {
		return items, nil
	}

	filtered := make([]domain.Destination, 0, len(items))
	for _, item := range items {
		parts := make([]string, 0, 6+len(item.Highlights))
		parts = append(parts,
			item.Name,
			item.Province,
			item.RegionLabel,
			item.DifficultyLabel,
			item.Tagline,
			item.Summary,
		)
		parts = append(parts, item.Highlights...)
		if strings.Contains(normalizeVietnamese(strings.Join(parts, " ")), query) {
			filtered = append(filtered, item)
		}
	}
	return filtered, nil
}

func (r *postgresDestinationRepo) FindBySlug(ctx context.Context, slug string) (*domain.Destination, error) {
	normalized := strings.ToLower(strings.TrimSpace(slug))
	const sqlQuery = `
		SELECT
			slug, name, province, region, region_label, difficulty, difficulty_label,
			image, image_aspect, coordinates, elevation, best_season, duration_days,
			price_from_vnd, tagline, summary, editorial_note, highlights
		FROM destinations
		WHERE slug = $1`

	var d domain.Destination
	var region, difficulty string
	err := r.pool.QueryRow(ctx, sqlQuery, normalized).Scan(
		&d.Slug, &d.Name, &d.Province, &region, &d.RegionLabel,
		&difficulty, &d.DifficultyLabel, &d.Image, &d.ImageAspect,
		&d.Coordinates, &d.Elevation, &d.BestSeason, &d.DurationDays,
		&d.PriceFromVnd, &d.Tagline, &d.Summary, &d.EditorialNote, &d.Highlights,
	)
	if errors.Is(err, pgx.ErrNoRows) {
		return nil, nil
	}
	if err != nil {
		return nil, fmt.Errorf("query destination %s: %w", normalized, err)
	}
	d.Region = domain.Region(region)
	d.Difficulty = domain.Difficulty(difficulty)
	if d.Highlights == nil {
		d.Highlights = []string{}
	}

	itineraryMap, err := fetchItineraryDays(ctx, r.pool, []string{d.Slug})
	if err != nil {
		return nil, err
	}
	if days, ok := itineraryMap[d.Slug]; ok {
		d.Itinerary = days
	} else {
		d.Itinerary = []domain.ItineraryDay{}
	}

	return &d, nil
}

func fetchItineraryDays(ctx context.Context, pool *pgxpool.Pool, slugs []string) (map[string][]domain.ItineraryDay, error) {
	const sqlQuery = `
		SELECT destination_slug, day, title, summary, highlight
		FROM itinerary_days
		WHERE destination_slug = ANY($1)
		ORDER BY destination_slug ASC, day ASC`

	rows, err := pool.Query(ctx, sqlQuery, slugs)
	if err != nil {
		return nil, fmt.Errorf("query itinerary days: %w", err)
	}
	defer rows.Close()

	result := make(map[string][]domain.ItineraryDay, len(slugs))
	for rows.Next() {
		var slug string
		var day domain.ItineraryDay
		if err := rows.Scan(&slug, &day.Day, &day.Title, &day.Summary, &day.Highlight); err != nil {
			return nil, fmt.Errorf("scan itinerary day: %w", err)
		}
		result[slug] = append(result[slug], day)
	}
	if err := rows.Err(); err != nil {
		return nil, fmt.Errorf("iterate itinerary days: %w", err)
	}
	return result, nil
}

type postgresInquiryRepo struct {
	pool *pgxpool.Pool
}

func (r *postgresInquiryRepo) FindAll(ctx context.Context) ([]domain.TravelInquiry, error) {
	const sqlQuery = `
		SELECT
			id::text, reference_code, full_name, email, phone, destination_slug,
			preferred_month, travelers, note, status, created_at
		FROM travel_inquiries
		ORDER BY created_at DESC`

	rows, err := r.pool.Query(ctx, sqlQuery)
	if err != nil {
		return nil, fmt.Errorf("query inquiries: %w", err)
	}
	defer rows.Close()

	out := make([]domain.TravelInquiry, 0)
	for rows.Next() {
		item, err := scanInquiry(rows)
		if err != nil {
			return nil, err
		}
		out = append(out, item)
	}
	if err := rows.Err(); err != nil {
		return nil, fmt.Errorf("iterate inquiries: %w", err)
	}
	return out, nil
}

func (r *postgresInquiryRepo) FindByReferenceCode(ctx context.Context, referenceCode string) (*domain.TravelInquiry, error) {
	const sqlQuery = `
		SELECT
			id::text, reference_code, full_name, email, phone, destination_slug,
			preferred_month, travelers, note, status, created_at
		FROM travel_inquiries
		WHERE reference_code = $1`

	item, err := scanInquiry(r.pool.QueryRow(ctx, sqlQuery, referenceCode))
	if errors.Is(err, pgx.ErrNoRows) {
		return nil, nil
	}
	if err != nil {
		return nil, fmt.Errorf("query inquiry %s: %w", referenceCode, err)
	}
	return &item, nil
}

func (r *postgresInquiryRepo) Create(ctx context.Context, inquiry domain.TravelInquiry) (domain.TravelInquiry, error) {
	const sqlQuery = `
		INSERT INTO travel_inquiries (
			id, reference_code, full_name, email, phone, destination_slug,
			preferred_month, travelers, note, status, created_at
		) VALUES (
			$1, $2, $3, $4, $5, $6,
			$7, $8, $9, $10, $11
		)
		RETURNING
			id::text, reference_code, full_name, email, phone, destination_slug,
			preferred_month, travelers, note, status, created_at`

	createdAt, err := time.Parse(time.RFC3339, inquiry.CreatedAt)
	if err != nil {
		createdAt = time.Now().UTC()
	}

	var note *string
	if strings.TrimSpace(inquiry.Note) != "" {
		n := inquiry.Note
		note = &n
	}

	created, err := scanInquiry(r.pool.QueryRow(
		ctx,
		sqlQuery,
		inquiry.ID,
		inquiry.ReferenceCode,
		inquiry.FullName,
		inquiry.Email,
		inquiry.Phone,
		inquiry.DestinationSlug,
		inquiry.PreferredMonth,
		inquiry.Travelers,
		note,
		string(inquiry.Status),
		createdAt,
	))
	if err != nil {
		return domain.TravelInquiry{}, fmt.Errorf("insert inquiry: %w", err)
	}
	return created, nil
}

func (r *postgresInquiryRepo) UpdateStatus(ctx context.Context, id string, status domain.InquiryStatus) (*domain.TravelInquiry, error) {
	const sqlQuery = `
		UPDATE travel_inquiries
		SET status = $2
		WHERE id = $1
		RETURNING
			id::text, reference_code, full_name, email, phone, destination_slug,
			preferred_month, travelers, note, status, created_at`

	updated, err := scanInquiry(r.pool.QueryRow(ctx, sqlQuery, id, string(status)))
	if errors.Is(err, pgx.ErrNoRows) {
		return nil, ErrInquiryNotFound
	}
	var pgErr *pgconn.PgError
	if errors.As(err, &pgErr) && pgErr.Code == "22P02" {
		return nil, ErrInquiryNotFound
	}
	if err != nil {
		return nil, fmt.Errorf("update inquiry status %s: %w", id, err)
	}
	return &updated, nil
}

type inquiryScanner interface {
	Scan(dest ...any) error
}

func scanInquiry(row inquiryScanner) (domain.TravelInquiry, error) {
	var item domain.TravelInquiry
	var note *string
	var status string
	var createdAt time.Time

	if err := row.Scan(
		&item.ID,
		&item.ReferenceCode,
		&item.FullName,
		&item.Email,
		&item.Phone,
		&item.DestinationSlug,
		&item.PreferredMonth,
		&item.Travelers,
		&note,
		&status,
		&createdAt,
	); err != nil {
		return domain.TravelInquiry{}, err
	}

	if note != nil {
		item.Note = *note
	}
	item.Status = domain.InquiryStatus(status)
	item.CreatedAt = createdAt.UTC().Format(time.RFC3339)
	return item, nil
}
