package handler_test

import (
	"bytes"
	"encoding/json"
	"io"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"github.com/vandu/api/internal/domain"
	"github.com/vandu/api/internal/handler"
	"github.com/vandu/api/internal/repository"
	"github.com/vandu/api/internal/service"
)

func newTestServer() http.Handler {
	store := repository.NewMemoryStore()
	destSvc := service.NewDestinationService(store.Destinations())
	inqSvc := service.NewInquiryService(store.Inquiries(), store.Destinations())
	logger := slog.New(slog.NewTextHandler(io.Discard, nil))
	h := handler.New(destSvc, inqSvc, logger, "in-memory")
	return handler.Chain(
		h.Routes(),
		handler.Recover(logger),
		handler.CORS("http://localhost:3000"),
	)
}

func TestHealth(t *testing.T) {
	srv := newTestServer()
	req := httptest.NewRequest(http.MethodGet, "/api/health", nil)
	rec := httptest.NewRecorder()
	srv.ServeHTTP(rec, req)

	if rec.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d", rec.Code)
	}

	var resp domain.APIResponse[domain.HealthData]
	if err := json.Unmarshal(rec.Body.Bytes(), &resp); err != nil {
		t.Fatalf("decode failed: %v", err)
	}
	if !resp.Success || resp.Data == nil || resp.Data.Status != "ok" || resp.Data.Storage != "in-memory" {
		t.Fatalf("unexpected health response: %+v", resp)
	}
}

func TestListDestinationsAndFilters(t *testing.T) {
	srv := newTestServer()

	// All 5 destinations
	req := httptest.NewRequest(http.MethodGet, "/api/destinations", nil)
	rec := httptest.NewRecorder()
	srv.ServeHTTP(rec, req)
	if rec.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d", rec.Code)
	}
	var all domain.APIResponse[[]domain.Destination]
	if err := json.Unmarshal(rec.Body.Bytes(), &all); err != nil {
		t.Fatalf("decode failed: %v", err)
	}
	if !all.Success || all.Data == nil || len(*all.Data) != 5 {
		t.Fatalf("expected 5 destinations, got %+v", all)
	}

	// Region filter
	req = httptest.NewRequest(http.MethodGet, "/api/destinations?region=cao-nguyen", nil)
	rec = httptest.NewRecorder()
	srv.ServeHTTP(rec, req)
	if rec.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d", rec.Code)
	}
	var regionResp domain.APIResponse[[]domain.Destination]
	if err := json.Unmarshal(rec.Body.Bytes(), &regionResp); err != nil {
		t.Fatalf("decode failed: %v", err)
	}
	if regionResp.Data == nil || len(*regionResp.Data) != 1 || (*regionResp.Data)[0].Slug != "da-lat" {
		t.Fatalf("expected only da-lat, got %+v", regionResp.Data)
	}

	// Vietnamese diacritic-insensitive search
	req = httptest.NewRequest(http.MethodGet, "/api/destinations?q=trang+an", nil)
	rec = httptest.NewRecorder()
	srv.ServeHTTP(rec, req)
	if rec.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d", rec.Code)
	}
	var qResp domain.APIResponse[[]domain.Destination]
	if err := json.Unmarshal(rec.Body.Bytes(), &qResp); err != nil {
		t.Fatalf("decode failed: %v", err)
	}
	if qResp.Data == nil || len(*qResp.Data) != 1 || (*qResp.Data)[0].Slug != "trang-an-ninh-binh" {
		t.Fatalf("expected trang-an-ninh-binh, got %+v", qResp.Data)
	}

	// Invalid region filter
	req = httptest.NewRequest(http.MethodGet, "/api/destinations?region=invalid", nil)
	rec = httptest.NewRecorder()
	srv.ServeHTTP(rec, req)
	if rec.Code != http.StatusBadRequest {
		t.Fatalf("expected 400, got %d", rec.Code)
	}
}

func TestGetDestinationBySlug(t *testing.T) {
	srv := newTestServer()

	// Found
	req := httptest.NewRequest(http.MethodGet, "/api/destinations/ha-giang", nil)
	rec := httptest.NewRecorder()
	srv.ServeHTTP(rec, req)
	if rec.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d", rec.Code)
	}
	var okResp domain.APIResponse[domain.Destination]
	if err := json.Unmarshal(rec.Body.Bytes(), &okResp); err != nil {
		t.Fatalf("decode failed: %v", err)
	}
	if !okResp.Success || okResp.Data == nil || okResp.Data.Slug != "ha-giang" {
		t.Fatalf("unexpected destination: %+v", okResp)
	}

	// Not found
	req = httptest.NewRequest(http.MethodGet, "/api/destinations/nope", nil)
	rec = httptest.NewRecorder()
	srv.ServeHTTP(rec, req)
	if rec.Code != http.StatusNotFound {
		t.Fatalf("expected 404, got %d", rec.Code)
	}
}

func TestInquiriesLifecycle(t *testing.T) {
	srv := newTestServer()

	// Invalid input -> 400 with fieldErrors
	badBody := []byte(`{"fullName":"A","email":"bad","phone":"123","destinationSlug":"ha-giang","preferredMonth":"","travelers":20}`)
	req := httptest.NewRequest(http.MethodPost, "/api/inquiries", bytes.NewReader(badBody))
	req.Header.Set("Content-Type", "application/json")
	rec := httptest.NewRecorder()
	srv.ServeHTTP(rec, req)
	if rec.Code != http.StatusBadRequest {
		t.Fatalf("expected 400 for invalid input, got %d", rec.Code)
	}
	var badResp domain.APIResponse[any]
	if err := json.Unmarshal(rec.Body.Bytes(), &badResp); err != nil {
		t.Fatalf("decode failed: %v", err)
	}
	for _, field := range []string{"fullName", "email", "phone", "preferredMonth", "travelers"} {
		if len(badResp.FieldErrors[field]) == 0 {
			t.Errorf("expected fieldError for %q, got %+v", field, badResp.FieldErrors)
		}
	}

	// Unknown destination slug -> 404
	unknownSlugBody := []byte(`{"fullName":"Nguyễn An","email":"an@example.com","phone":"0901234567","destinationSlug":"khong-ton-tai","preferredMonth":"2027-03","travelers":2}`)
	req = httptest.NewRequest(http.MethodPost, "/api/inquiries", bytes.NewReader(unknownSlugBody))
	req.Header.Set("Content-Type", "application/json")
	rec = httptest.NewRecorder()
	srv.ServeHTTP(rec, req)
	if rec.Code != http.StatusNotFound {
		t.Fatalf("expected 404 for unknown slug, got %d", rec.Code)
	}

	// Valid creation -> 201
	validBody := []byte(`{"fullName":"Nguyễn Minh Anh","email":"minhanh@example.com","phone":"0901 234 567","destinationSlug":"ha-giang","preferredMonth":"2027-03","travelers":4,"note":"Muốn đi chậm"}`)
	req = httptest.NewRequest(http.MethodPost, "/api/inquiries", bytes.NewReader(validBody))
	req.Header.Set("Content-Type", "application/json")
	rec = httptest.NewRecorder()
	srv.ServeHTTP(rec, req)
	if rec.Code != http.StatusCreated {
		t.Fatalf("expected 201, got %d (body=%s)", rec.Code, rec.Body.String())
	}
	var createdResp domain.APIResponse[domain.TravelInquiry]
	if err := json.Unmarshal(rec.Body.Bytes(), &createdResp); err != nil {
		t.Fatalf("decode failed: %v", err)
	}
	if !createdResp.Success || createdResp.Data == nil {
		t.Fatalf("unexpected create response: %+v", createdResp)
	}
	if !strings.HasPrefix(createdResp.Data.ReferenceCode, "VD-") || len(createdResp.Data.ReferenceCode) != 12 {
		t.Errorf("unexpected referenceCode: %q", createdResp.Data.ReferenceCode)
	}
	if createdResp.Data.Status != domain.InquiryStatusNew {
		t.Errorf("expected status new, got %q", createdResp.Data.Status)
	}

	// GET list contains created inquiry
	req = httptest.NewRequest(http.MethodGet, "/api/inquiries", nil)
	rec = httptest.NewRecorder()
	srv.ServeHTTP(rec, req)
	if rec.Code != http.StatusOK {
		t.Fatalf("expected 200, got %d", rec.Code)
	}
	var listResp domain.APIResponse[[]domain.TravelInquiry]
	if err := json.Unmarshal(rec.Body.Bytes(), &listResp); err != nil {
		t.Fatalf("decode failed: %v", err)
	}
	if listResp.Data == nil || len(*listResp.Data) != 1 {
		t.Fatalf("expected 1 inquiry, got %+v", listResp.Data)
	}
	if (*listResp.Data)[0].ReferenceCode != createdResp.Data.ReferenceCode {
		t.Errorf("referenceCode mismatch: got %q, want %q", (*listResp.Data)[0].ReferenceCode, createdResp.Data.ReferenceCode)
	}

	// PATCH invalid status -> 400 with fieldErrors
	req = httptest.NewRequest(http.MethodPatch, "/api/inquiries/"+createdResp.Data.ID, bytes.NewReader([]byte(`{"status":"archived"}`)))
	req.Header.Set("Content-Type", "application/json")
	rec = httptest.NewRecorder()
	srv.ServeHTTP(rec, req)
	if rec.Code != http.StatusBadRequest {
		t.Fatalf("expected 400 for invalid status, got %d", rec.Code)
	}
	var badStatusResp domain.APIResponse[any]
	if err := json.Unmarshal(rec.Body.Bytes(), &badStatusResp); err != nil {
		t.Fatalf("decode failed: %v", err)
	}
	if len(badStatusResp.FieldErrors["status"]) == 0 {
		t.Errorf("expected fieldError for status, got %+v", badStatusResp.FieldErrors)
	}

	// PATCH unknown id -> 404
	req = httptest.NewRequest(http.MethodPatch, "/api/inquiries/unknown-id", bytes.NewReader([]byte(`{"status":"reviewing"}`)))
	req.Header.Set("Content-Type", "application/json")
	rec = httptest.NewRecorder()
	srv.ServeHTTP(rec, req)
	if rec.Code != http.StatusNotFound {
		t.Fatalf("expected 404 for unknown inquiry id, got %d", rec.Code)
	}

	// PATCH valid update -> 200
	req = httptest.NewRequest(http.MethodPatch, "/api/inquiries/"+createdResp.Data.ID, bytes.NewReader([]byte(`{"status":"confirmed"}`)))
	req.Header.Set("Content-Type", "application/json")
	rec = httptest.NewRecorder()
	srv.ServeHTTP(rec, req)
	if rec.Code != http.StatusOK {
		t.Fatalf("expected 200 for valid status update, got %d (body=%s)", rec.Code, rec.Body.String())
	}
	var updatedResp domain.APIResponse[domain.TravelInquiry]
	if err := json.Unmarshal(rec.Body.Bytes(), &updatedResp); err != nil {
		t.Fatalf("decode failed: %v", err)
	}
	if updatedResp.Data == nil || updatedResp.Data.Status != domain.InquiryStatusConfirmed {
		t.Fatalf("expected status confirmed, got %+v", updatedResp.Data)
	}
}

func TestCORSPreflight(t *testing.T) {
	srv := newTestServer()
	req := httptest.NewRequest(http.MethodOptions, "/api/inquiries", nil)
	req.Header.Set("Origin", "http://localhost:3000")
	req.Header.Set("Access-Control-Request-Method", "POST")
	rec := httptest.NewRecorder()
	srv.ServeHTTP(rec, req)

	if rec.Code != http.StatusNoContent {
		t.Fatalf("expected 204 for preflight, got %d", rec.Code)
	}
	if got := rec.Header().Get("Access-Control-Allow-Origin"); got != "http://localhost:3000" {
		t.Fatalf("expected Allow-Origin http://localhost:3000, got %q", got)
	}
	if methods := rec.Header().Get("Access-Control-Allow-Methods"); !strings.Contains(methods, "PATCH") {
		t.Fatalf("expected PATCH in Allow-Methods, got %q", methods)
	}
}
