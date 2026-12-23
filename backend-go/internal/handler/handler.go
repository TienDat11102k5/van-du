package handler

import (
	"encoding/json"
	"errors"
	"io"
	"log/slog"
	"net/http"
	"strings"
	"time"

	"github.com/vandu/api/internal/domain"
	"github.com/vandu/api/internal/repository"
	"github.com/vandu/api/internal/service"
)

const maxInquiryBodyBytes = 1 << 20 // 1 MiB

type Handler struct {
	destinations *service.DestinationService
	inquiries    *service.InquiryService
	logger       *slog.Logger
	storage      string
}

func New(
	destinations *service.DestinationService,
	inquiries *service.InquiryService,
	logger *slog.Logger,
	storage string,
) *Handler {
	if strings.TrimSpace(storage) == "" {
		storage = "in-memory"
	}
	return &Handler{
		destinations: destinations,
		inquiries:    inquiries,
		logger:       logger,
		storage:      storage,
	}
}

func (h *Handler) Routes() http.Handler {
	mux := http.NewServeMux()
	mux.HandleFunc("GET /api/health", h.handleHealth)
	mux.HandleFunc("GET /api/destinations", h.handleListDestinations)
	mux.HandleFunc("GET /api/destinations/{slug}", h.handleGetDestination)
	mux.HandleFunc("GET /api/inquiries", h.handleListInquiries)
	mux.HandleFunc("POST /api/inquiries", h.handleCreateInquiry)
	mux.HandleFunc("PATCH /api/inquiries/{id}", h.handleUpdateInquiryStatus)
	return mux
}

func (h *Handler) handleHealth(w http.ResponseWriter, _ *http.Request) {
	data := domain.HealthData{
		Status:    "ok",
		Service:   "van-du-go-api",
		Storage:   h.storage,
		Timestamp: time.Now().UTC().Format(time.RFC3339),
	}
	writeJSON(w, http.StatusOK, domain.APIResponse[domain.HealthData]{
		Success: true,
		Data:    &data,
		Meta: map[string]any{
			"version": "1.0.0",
			"storage": h.storage,
			"runtime": "go-net-http",
		},
	})
}

func (h *Handler) handleListDestinations(w http.ResponseWriter, r *http.Request) {
	query := r.URL.Query()
	regionRaw := strings.TrimSpace(query.Get("region"))
	difficultyRaw := strings.TrimSpace(query.Get("difficulty"))
	q := strings.TrimSpace(query.Get("q"))

	var filter domain.DestinationFilter
	if regionRaw != "" {
		region, ok := domain.ParseRegion(regionRaw)
		if !ok {
			writeJSON(w, http.StatusBadRequest, domain.APIResponse[any]{
				Success: false,
				Error:   "Tham số vùng miền không hợp lệ.",
				FieldErrors: map[string][]string{
					"region": {"Giá trị hợp lệ: " + strings.Join(domain.ValidRegions(), ", ") + "."},
				},
			})
			return
		}
		filter.Region = region
	}

	if difficultyRaw != "" {
		difficulty, ok := domain.ParseDifficulty(difficultyRaw)
		if !ok {
			writeJSON(w, http.StatusBadRequest, domain.APIResponse[any]{
				Success: false,
				Error:   "Tham số nhịp độ hành trình không hợp lệ.",
				FieldErrors: map[string][]string{
					"difficulty": {"Giá trị hợp lệ: " + strings.Join(domain.ValidDifficulties(), ", ") + "."},
				},
			})
			return
		}
		filter.Difficulty = difficulty
	}

	if q != "" {
		filter.Q = q
	}

	items, err := h.destinations.List(r.Context(), filter)
	if err != nil {
		h.logger.Error("list_destinations_failed", "error", err)
		writeJSON(w, http.StatusInternalServerError, domain.APIResponse[any]{
			Success: false,
			Error:   "Không thể tải danh sách điểm đến lúc này.",
		})
		return
	}

	metaFilters := map[string]any{}
	if filter.Region != "" {
		metaFilters["region"] = filter.Region
	}
	if filter.Difficulty != "" {
		metaFilters["difficulty"] = filter.Difficulty
	}
	if filter.Q != "" {
		metaFilters["q"] = filter.Q
	}

	writeJSON(w, http.StatusOK, domain.APIResponse[[]domain.Destination]{
		Success: true,
		Data:    &items,
		Meta: map[string]any{
			"total":   len(items),
			"filters": metaFilters,
		},
	})
}

func (h *Handler) handleGetDestination(w http.ResponseWriter, r *http.Request) {
	slug := r.PathValue("slug")
	item, err := h.destinations.GetBySlug(r.Context(), slug)
	if err != nil {
		if errors.Is(err, repository.ErrDestinationNotFound) {
			writeJSON(w, http.StatusNotFound, domain.APIResponse[any]{
				Success: false,
				Error:   `Không tìm thấy điểm đến "` + slug + `".`,
			})
			return
		}
		h.logger.Error("get_destination_failed", "slug", slug, "error", err)
		writeJSON(w, http.StatusInternalServerError, domain.APIResponse[any]{
			Success: false,
			Error:   "Không thể tải thông tin điểm đến lúc này.",
		})
		return
	}

	writeJSON(w, http.StatusOK, domain.APIResponse[domain.Destination]{
		Success: true,
		Data:    item,
	})
}

func (h *Handler) handleListInquiries(w http.ResponseWriter, r *http.Request) {
	items, err := h.inquiries.List(r.Context())
	if err != nil {
		h.logger.Error("list_inquiries_failed", "error", err)
		writeJSON(w, http.StatusInternalServerError, domain.APIResponse[any]{
			Success: false,
			Error:   "Không thể tải danh sách yêu cầu lúc này.",
		})
		return
	}

	writeJSON(w, http.StatusOK, domain.APIResponse[[]domain.TravelInquiry]{
		Success: true,
		Data:    &items,
		Meta: map[string]any{
			"total": len(items),
		},
	})
}

func (h *Handler) handleCreateInquiry(w http.ResponseWriter, r *http.Request) {
	r.Body = http.MaxBytesReader(w, r.Body, maxInquiryBodyBytes)
	defer r.Body.Close()

	var input domain.CreateInquiryInput
	dec := json.NewDecoder(r.Body)
	if err := dec.Decode(&input); err != nil {
		writeJSON(w, http.StatusBadRequest, domain.APIResponse[any]{
			Success: false,
			Error:   "Dữ liệu gửi lên không đúng định dạng JSON.",
		})
		return
	}
	if err := dec.Decode(&struct{}{}); err != io.EOF {
		writeJSON(w, http.StatusBadRequest, domain.APIResponse[any]{
			Success: false,
			Error:   "Dữ liệu gửi lên chứa nội dung JSON dư thừa.",
		})
		return
	}

	created, err := h.inquiries.Create(r.Context(), input)
	if err != nil {
		var valErr *service.ValidationError
		if errors.As(err, &valErr) {
			writeJSON(w, http.StatusBadRequest, domain.APIResponse[any]{
				Success:     false,
				Error:       valErr.Message,
				FieldErrors: valErr.FieldErrors,
			})
			return
		}
		if errors.Is(err, repository.ErrDestinationNotFound) {
			msg := `Không tìm thấy điểm đến với mã "` + strings.TrimSpace(input.DestinationSlug) + `".`
			writeJSON(w, http.StatusNotFound, domain.APIResponse[any]{
				Success: false,
				Error:   msg,
				FieldErrors: map[string][]string{
					"destinationSlug": {msg},
				},
			})
			return
		}
		h.logger.Error("create_inquiry_failed", "error", err)
		writeJSON(w, http.StatusInternalServerError, domain.APIResponse[any]{
			Success: false,
			Error:   "Không thể ghi nhận yêu cầu lúc này. Vui lòng thử lại sau.",
		})
		return
	}

	writeJSON(w, http.StatusCreated, domain.APIResponse[domain.TravelInquiry]{
		Success: true,
		Data:    &created,
	})
}

func (h *Handler) handleUpdateInquiryStatus(w http.ResponseWriter, r *http.Request) {
	id := r.PathValue("id")
	r.Body = http.MaxBytesReader(w, r.Body, maxInquiryBodyBytes)
	defer r.Body.Close()

	var input domain.UpdateInquiryStatusInput
	dec := json.NewDecoder(r.Body)
	if err := dec.Decode(&input); err != nil {
		writeJSON(w, http.StatusBadRequest, domain.APIResponse[any]{
			Success: false,
			Error:   "Dữ liệu gửi lên không đúng định dạng JSON.",
		})
		return
	}
	if err := dec.Decode(&struct{}{}); err != io.EOF {
		writeJSON(w, http.StatusBadRequest, domain.APIResponse[any]{
			Success: false,
			Error:   "Dữ liệu gửi lên chứa nội dung JSON dư thừa.",
		})
		return
	}

	updated, err := h.inquiries.UpdateStatus(r.Context(), id, input.Status)
	if err != nil {
		var valErr *service.ValidationError
		if errors.As(err, &valErr) {
			writeJSON(w, http.StatusBadRequest, domain.APIResponse[any]{
				Success:     false,
				Error:       valErr.Message,
				FieldErrors: valErr.FieldErrors,
			})
			return
		}
		if errors.Is(err, repository.ErrInquiryNotFound) {
			writeJSON(w, http.StatusNotFound, domain.APIResponse[any]{
				Success: false,
				Error:   `Không tìm thấy yêu cầu với mã định danh "` + id + `".`,
			})
			return
		}
		h.logger.Error("update_inquiry_status_failed", "id", id, "error", err)
		writeJSON(w, http.StatusInternalServerError, domain.APIResponse[any]{
			Success: false,
			Error:   "Không thể cập nhật trạng thái yêu cầu lúc này.",
		})
		return
	}

	writeJSON(w, http.StatusOK, domain.APIResponse[domain.TravelInquiry]{
		Success: true,
		Data:    updated,
	})
}

func writeJSON(w http.ResponseWriter, status int, payload any) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(payload)
}
