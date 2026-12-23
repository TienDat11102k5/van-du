package main

import (
	"context"
	"errors"
	"log/slog"
	"net/http"
	"os"
	"os/signal"
	"strings"
	"syscall"
	"time"

	"github.com/vandu/api/internal/handler"
	"github.com/vandu/api/internal/repository"
	"github.com/vandu/api/internal/service"
)

func main() {
	port := envOrDefault("PORT", "8080")
	corsOrigin := envOrDefault("CORS_ORIGIN", "http://localhost:3000")
	logFormat := strings.ToLower(envOrDefault("LOG_FORMAT", "text"))
	databaseURL := strings.TrimSpace(os.Getenv("DATABASE_URL"))

	var logHandler slog.Handler
	if logFormat == "json" {
		logHandler = slog.NewJSONHandler(os.Stdout, &slog.HandlerOptions{Level: slog.LevelInfo})
	} else {
		logHandler = slog.NewTextHandler(os.Stdout, &slog.HandlerOptions{Level: slog.LevelInfo})
	}
	logger := slog.New(logHandler)

	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()

	var (
		destRepo repository.DestinationRepository
		inqRepo  repository.InquiryRepository
		storage  string
	)

	if databaseURL != "" {
		pgStore, err := repository.NewPostgresStore(ctx, databaseURL)
		if err != nil {
			logger.Error("postgres_connect_failed", "error", err)
			os.Exit(1)
		}
		defer pgStore.Close()

		if err := pgStore.SeedDestinationsIfEmpty(ctx); err != nil {
			logger.Error("postgres_seed_failed", "error", err)
			os.Exit(1)
		}

		destRepo = pgStore.Destinations()
		inqRepo = pgStore.Inquiries()
		storage = "postgres"
		logger.Info("storage_initialized", "storage", storage)
	} else {
		memStore := repository.NewMemoryStore()
		destRepo = memStore.Destinations()
		inqRepo = memStore.Inquiries()
		storage = "in-memory"
		logger.Info("storage_initialized", "storage", storage, "hint", "set DATABASE_URL to enable PostgreSQL")
	}

	destService := service.NewDestinationService(destRepo)
	inqService := service.NewInquiryService(inqRepo, destRepo)
	h := handler.New(destService, inqService, logger, storage)

	root := handler.Chain(
		h.Routes(),
		handler.Recover(logger),
		handler.RequestLogger(logger),
		handler.CORS(corsOrigin),
	)

	srv := &http.Server{
		Addr:              ":" + port,
		Handler:           root,
		ReadHeaderTimeout: 5 * time.Second,
		ReadTimeout:       15 * time.Second,
		WriteTimeout:      15 * time.Second,
		IdleTimeout:       60 * time.Second,
	}

	errCh := make(chan error, 1)
	go func() {
		logger.Info("server_starting", "addr", srv.Addr, "cors_origin", corsOrigin)
		if err := srv.ListenAndServe(); err != nil && !errors.Is(err, http.ErrServerClosed) {
			errCh <- err
		}
		close(errCh)
	}()

	select {
	case err := <-errCh:
		if err != nil {
			logger.Error("server_failed", "error", err)
			os.Exit(1)
		}
	case <-ctx.Done():
		logger.Info("server_shutting_down")
		shutdownCtx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
		defer cancel()
		if err := srv.Shutdown(shutdownCtx); err != nil {
			logger.Error("server_shutdown_error", "error", err)
			os.Exit(1)
		}
		logger.Info("server_stopped")
	}
}

func envOrDefault(key, fallback string) string {
	if val := strings.TrimSpace(os.Getenv(key)); val != "" {
		return val
	}
	return fallback
}
