package service

import (
	"context"
	"crypto/rand"
	"fmt"
	"math/big"
	"net/mail"
	"regexp"
	"strings"
	"time"
	"unicode"
	"unicode/utf8"

	"github.com/vandu/api/internal/domain"
	"github.com/vandu/api/internal/repository"
)

const codeAlphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"

var phoneCharRegex = regexp.MustCompile(`^[0-9+\s().-]+$`)

type ValidationError struct {
	Message     string
	FieldErrors map[string][]string
}

func (e *ValidationError) Error() string {
	return e.Message
}

type DestinationService struct {
	repo repository.DestinationRepository
}

func NewDestinationService(repo repository.DestinationRepository) *DestinationService {
	return &DestinationService{repo: repo}
}

func (s *DestinationService) List(ctx context.Context, filter domain.DestinationFilter) ([]domain.Destination, error) {
	return s.repo.FindAll(ctx, filter)
}

func (s *DestinationService) GetBySlug(ctx context.Context, slug string) (*domain.Destination, error) {
	trimmed := strings.TrimSpace(slug)
	if trimmed == "" {
		return nil, repository.ErrDestinationNotFound
	}
	dest, err := s.repo.FindBySlug(ctx, trimmed)
	if err != nil {
		return nil, err
	}
	if dest == nil {
		return nil, repository.ErrDestinationNotFound
	}
	return dest, nil
}

type InquiryService struct {
	inquiries    repository.InquiryRepository
	destinations repository.DestinationRepository
}

func NewInquiryService(
	inquiries repository.InquiryRepository,
	destinations repository.DestinationRepository,
) *InquiryService {
	return &InquiryService{
		inquiries:    inquiries,
		destinations: destinations,
	}
}

func (s *InquiryService) List(ctx context.Context) ([]domain.TravelInquiry, error) {
	return s.inquiries.FindAll(ctx)
}

func (s *InquiryService) UpdateStatus(ctx context.Context, id string, rawStatus string) (*domain.TravelInquiry, error) {
	trimmedID := strings.TrimSpace(id)
	if trimmedID == "" {
		return nil, repository.ErrInquiryNotFound
	}

	status, ok := domain.ParseInquiryStatus(strings.TrimSpace(rawStatus))
	if !ok {
		return nil, &ValidationError{
			Message: "Trạng thái xử lý không hợp lệ.",
			FieldErrors: map[string][]string{
				"status": {"Giá trị hợp lệ: " + strings.Join(domain.ValidInquiryStatuses(), ", ") + "."},
			},
		}
	}

	return s.inquiries.UpdateStatus(ctx, trimmedID, status)
}

func (s *InquiryService) Create(ctx context.Context, input domain.CreateInquiryInput) (domain.TravelInquiry, error) {
	cleaned, fieldErrors := validateInquiryInput(input)
	if len(fieldErrors) > 0 {
		return domain.TravelInquiry{}, &ValidationError{
			Message:     "Một số thông tin chưa hợp lệ. Vui lòng kiểm tra lại.",
			FieldErrors: fieldErrors,
		}
	}

	dest, err := s.destinations.FindBySlug(ctx, cleaned.DestinationSlug)
	if err != nil {
		return domain.TravelInquiry{}, err
	}
	if dest == nil {
		return domain.TravelInquiry{}, fmt.Errorf("%w: %s", repository.ErrDestinationNotFound, cleaned.DestinationSlug)
	}

	year := time.Now().UTC().Year()
	refCode, err := s.generateUniqueReferenceCode(ctx, year)
	if err != nil {
		return domain.TravelInquiry{}, err
	}

	id, err := generateUUIDv4()
	if err != nil {
		return domain.TravelInquiry{}, err
	}

	inquiry := domain.TravelInquiry{
		ID:              id,
		ReferenceCode:   refCode,
		FullName:        cleaned.FullName,
		Email:           cleaned.Email,
		Phone:           cleaned.Phone,
		DestinationSlug: dest.Slug,
		PreferredMonth:  cleaned.PreferredMonth,
		Travelers:       cleaned.Travelers,
		Note:            cleaned.Note,
		Status:          domain.InquiryStatusNew,
		CreatedAt:       time.Now().UTC().Format(time.RFC3339),
	}

	return s.inquiries.Create(ctx, inquiry)
}

func validateInquiryInput(input domain.CreateInquiryInput) (domain.CreateInquiryInput, map[string][]string) {
	cleaned := domain.CreateInquiryInput{
		FullName:        strings.TrimSpace(input.FullName),
		Email:           strings.TrimSpace(input.Email),
		Phone:           strings.TrimSpace(input.Phone),
		DestinationSlug: strings.TrimSpace(input.DestinationSlug),
		PreferredMonth:  strings.TrimSpace(input.PreferredMonth),
		Travelers:       input.Travelers,
		Note:            strings.TrimSpace(input.Note),
	}

	errs := make(map[string][]string)
	addErr := func(field, msg string) {
		errs[field] = append(errs[field], msg)
	}

	nameLen := utf8.RuneCountInString(cleaned.FullName)
	if nameLen < 2 {
		addErr("fullName", "Họ và tên cần ít nhất 2 ký tự.")
	} else if nameLen > 100 {
		addErr("fullName", "Họ và tên không vượt quá 100 ký tự.")
	}

	if cleaned.Email == "" {
		addErr("email", "Vui lòng nhập địa chỉ email.")
	} else if addr, err := mail.ParseAddress(cleaned.Email); err != nil || addr.Address != cleaned.Email || !strings.Contains(addr.Address, ".") {
		addErr("email", "Địa chỉ email chưa hợp lệ.")
	}

	if cleaned.Phone == "" {
		addErr("phone", "Vui lòng nhập số điện thoại liên hệ.")
	} else if !phoneCharRegex.MatchString(cleaned.Phone) {
		addErr("phone", "Số điện thoại chỉ nên gồm chữ số và ký tự +, khoảng trắng, dấu gạch ngang.")
	} else {
		digitCount := countDigits(cleaned.Phone)
		if digitCount < 9 || digitCount > 15 {
			addErr("phone", "Số điện thoại cần từ 9 đến 15 chữ số.")
		}
	}

	if cleaned.DestinationSlug == "" {
		addErr("destinationSlug", "Vui lòng chọn điểm đến bạn quan tâm.")
	}

	monthLen := utf8.RuneCountInString(cleaned.PreferredMonth)
	if monthLen == 0 {
		addErr("preferredMonth", "Vui lòng chọn thời gian dự kiến khởi hành.")
	} else if monthLen > 60 {
		addErr("preferredMonth", "Thông tin thời gian dự kiến chưa hợp lệ.")
	}

	if cleaned.Travelers < 1 {
		addErr("travelers", "Hành trình cần ít nhất 1 khách.")
	} else if cleaned.Travelers > 12 {
		addErr("travelers", "Nhóm tối đa 12 khách để giữ nhịp trải nghiệm riêng tư.")
	}

	if utf8.RuneCountInString(cleaned.Note) > 600 {
		addErr("note", "Ghi chú tối đa 600 ký tự.")
	}

	return cleaned, errs
}

func countDigits(s string) int {
	n := 0
	for _, r := range s {
		if unicode.IsDigit(r) {
			n++
		}
	}
	return n
}

func (s *InquiryService) generateUniqueReferenceCode(ctx context.Context, year int) (string, error) {
	for attempt := 0; attempt < 5; attempt++ {
		code, err := generateReferenceCode(year)
		if err != nil {
			return "", err
		}
		existing, err := s.inquiries.FindByReferenceCode(ctx, code)
		if err != nil {
			return "", err
		}
		if existing == nil {
			return code, nil
		}
	}
	return generateReferenceCode(year)
}

func generateReferenceCode(year int) (string, error) {
	maxIdx := big.NewInt(int64(len(codeAlphabet)))
	var b strings.Builder
	b.Grow(4)
	for i := 0; i < 4; i++ {
		idx, err := rand.Int(rand.Reader, maxIdx)
		if err != nil {
			return "", err
		}
		b.WriteByte(codeAlphabet[idx.Int64()])
	}
	return fmt.Sprintf("VD-%d-%s", year, b.String()), nil
}

func generateUUIDv4() (string, error) {
	var raw [16]byte
	if _, err := rand.Read(raw[:]); err != nil {
		return "", err
	}
	raw[6] = (raw[6] & 0x0f) | 0x40
	raw[8] = (raw[8] & 0x3f) | 0x80
	return fmt.Sprintf("%x-%x-%x-%x-%x", raw[0:4], raw[4:6], raw[6:8], raw[8:10], raw[10:16]), nil
}
