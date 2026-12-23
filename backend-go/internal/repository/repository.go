package repository

import (
	"context"
	"errors"

	"github.com/vandu/api/internal/domain"
)

var (
	ErrDestinationNotFound = errors.New("destination not found")
	ErrInquiryNotFound     = errors.New("inquiry not found")
)

type DestinationRepository interface {
	FindAll(ctx context.Context, filter domain.DestinationFilter) ([]domain.Destination, error)
	FindBySlug(ctx context.Context, slug string) (*domain.Destination, error)
}

type InquiryRepository interface {
	FindAll(ctx context.Context) ([]domain.TravelInquiry, error)
	FindByReferenceCode(ctx context.Context, referenceCode string) (*domain.TravelInquiry, error)
	Create(ctx context.Context, inquiry domain.TravelInquiry) (domain.TravelInquiry, error)
	UpdateStatus(ctx context.Context, id string, status domain.InquiryStatus) (*domain.TravelInquiry, error)
}
