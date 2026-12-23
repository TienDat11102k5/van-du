# Vân Du — Go Backend (`backend-go`)

Dịch vụ backend RESTful viết bằng **Go** (`net/http`, `slog`, `crypto/rand`) kèm driver PostgreSQL thật (**`github.com/jackc/pgx/v5`**), khớp 1:1 với JSON contract (`ApiResponse<T>`) của ứng dụng Next.js Vân Du.

- Khi **không** đặt `DATABASE_URL`: tự động chạy `MemoryStore` (`storage: "in-memory"`), phù hợp dev/test tức thì.
- Khi **có** `DATABASE_URL`: tự động kết nối PostgreSQL qua `pgxpool`, kiểm tra `Ping`, tự động seed 5 điểm đến nếu bảng trống (`SeedDestinationsIfEmpty`), và báo `storage: "postgres"` tại `/api/health`.

## Cấu trúc thư mục

```text
backend-go/
├── cmd/api/main.go                  # Entrypoint, chọn Postgres/Memory theo DATABASE_URL, graceful shutdown
├── internal/
│   ├── domain/models.go             # Types, enum, labels, APIResponse[T], HealthData
│   ├── repository/
│   │   ├── repository.go            # Interface DestinationRepository, InquiryRepository & sentinel errors
│   │   ├── memory.go                # In-memory store (sync.RWMutex) + tìm kiếm tiếng Việt không dấu
│   │   └── postgres.go              # PostgreSQL repository (pgx/v5 pgxpool) + idempotent seed
│   ├── service/service.go           # Business logic, validation tiếng Việt, sinh mã VD-YYYY-XXXX
│   └── handler/
│       ├── middleware.go            # CORS (GET/POST/PATCH/OPTIONS), slog logger, panic recovery
│       ├── handler.go               # Route handlers Go ServeMux
│       └── handler_test.go          # Unit/HTTP tests bằng net/http/httptest
├── migrations/001_init.sql          # Schema PostgreSQL 16
├── Dockerfile                       # Multi-stage distroless (CGO_ENABLED=0)
├── docker-compose.yml               # api + postgres:16-alpine
├── go.mod / go.sum                  # module github.com/vandu/api (+ pgx/v5)
```

## 1. Cài đặt Go (Windows)

```powershell
winget install --id GoLang.Go -e
```

Kiểm tra: `go version`.

## 2. Kiểm thử và chạy cục bộ (In-Memory)

```powershell
cd backend-go
go vet ./...
go test -v ./...
go run ./cmd/api
```

## 3. Chạy kèm PostgreSQL 16 bằng Docker Compose

```powershell
cd backend-go
docker compose up --build
```

`docker-compose.yml` tự nạp `migrations/001_init.sql` khi khởi tạo PostgreSQL lần đầu và truyền `DATABASE_URL` vào container `api`.

## 4. Endpoints

- `GET   /api/health` — trả `data.storage` (`"postgres"` hoặc `"in-memory"`)
- `GET   /api/destinations?region=&difficulty=&q=`
- `GET   /api/destinations/{slug}`
- `GET   /api/inquiries`
- `POST  /api/inquiries`
- `PATCH /api/inquiries/{id}` — body `{"status": "new" | "reviewing" | "confirmed"}`

| Biến môi trường | Mặc định | Mô tả |
| --- | --- | --- |
| `PORT` | `8080` | Cổng HTTP lắng nghe |
| `CORS_ORIGIN` | `http://localhost:3000` | Danh sách origin cho phép (ngăn cách dấu phẩy) |
| `DATABASE_URL` | *(trống)* | Chuỗi kết nối PostgreSQL; nếu trống sẽ dùng `MemoryStore` |
| `LOG_FORMAT` | `text` | `text` (dev) hoặc `json` (production) |

## 5. Kết nối với Frontend Next.js

Mở file `.env.local` ở thư mục gốc `van-du/` và bỏ dấu `#`:

```env
GO_API_BASE_URL=http://localhost:8080
```

Khi khởi động lại Next.js, cả `createDestinationRepository()` và `createInquiryRepository()` sẽ tự động chuyển sang HTTP adapter trỏ đến Go backend, đồng thời trang quản trị **`/admin/inquiries`** hiển thị trạng thái kết nối tương ứng (`Go API` / `Next.js In-Memory`).
