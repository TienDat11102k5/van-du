# Kiến trúc Backend — Vân Du

Tài liệu này mô tả **kiến trúc Backend plug-and-play** của **Vân Du**, hỗ trợ linh hoạt từ **In-Memory** (dev nhanh) đến **Go REST API (`backend-go/`) + PostgreSQL 16 (`pgx/v5`)** trên cùng một bộ JSON contract (`ApiResponse<T>`).

---

## 1. Sơ đồ kiến trúc

```mermaid
flowchart LR
    UI["Client & Admin UI\n(/, /destinations/[slug], /admin/inquiries)"]
    ROUTE["Next.js Route Handlers\nsrc/app/api/**"]
    VAL["Validation Layer\nZod v4"]
    SVC["Service Layer\nsrc/server/services/*"]
    REPO["Repository Interface\nsrc/server/repositories/*"]
    MEM["In-Memory Store\n(seed + globalThis)"]
    HTTP["HTTP Adapter\nhttp-*.repository.ts"]
    GO["Go REST API\nbackend-go/ (net/http)"]
    PG["PostgreSQL 16\n(pgx/v5 pgxpool)"]

    UI -->|"JSON (ApiResponse<T>)"| ROUTE
    ROUTE --> VAL
    VAL --> SVC
    SVC --> REPO
    REPO -.->|"Mặc định"| MEM
    REPO -.->|"GO_API_BASE_URL"| HTTP
    HTTP -->|"REST JSON"| GO
    GO -.->|"DATABASE_URL"| PG
    GO -.->|"Không có DATABASE_URL"| MEM
```

---

## 2. Phân tách trách nhiệm (Clean Layer Separation)

| Tầng | Next.js (`src/`) | Go (`backend-go/`) | Trách nhiệm chính |
| --- | --- | --- | --- |
| **Domain Contract** | `src/types/domain.ts` | `internal/domain/models.go` | Định nghĩa type dùng chung (`Destination`, `TravelInquiry`, `ApiResponse<T>`, `HealthData`). |
| **Validation** | `src/lib/validations/inquiry.ts`, `src/app/api/inquiries/[id]/route.ts` | `internal/service/service.go` | Kiểm tra dữ liệu đầu vào với lỗi tiếng Việt tự nhiên và `fieldErrors`. |
| **HTTP Handler** | `src/app/api/**/route.ts` | `internal/handler/handler.go` | Xử lý HTTP request/response (`200`, `201`, `400`, `404`, `500`). |
| **Middleware** | Next.js runtime | `internal/handler/middleware.go` | CORS (`GET`, `POST`, `PATCH`, `OPTIONS`), `slog` logger, panic recovery. |
| **Service** | `src/server/services/*.service.ts` | `internal/service/service.go` | Kiểm tra điểm đến tồn tại, sinh mã `VD-YYYY-XXXX`, kiểm soát cập nhật trạng thái inquiry. |
| **Repository** | `src/server/repositories/*.repository.ts` + `http-*.repository.ts` | `internal/repository/{repository,memory,postgres}.go` | Trừu tượng hóa lưu trữ (`InMemory`, `Http` adapter, PostgreSQL `pgx/v5`). |

---

## 3. Đặc tả API Contracts

Mọi endpoint (Next.js lẫn `backend-go/`) trả về khung JSON thống nhất:

```ts
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  fieldErrors?: Record<string, string[]>;
  meta?: Record<string, unknown>;
}
```

| Endpoint | Method | Query / Request Body | Response thành công | Lỗi phổ biến |
| --- | --- | --- | --- | --- |
| `/api/health` | `GET` | Không có | `200` — `{ status, service, timestamp, storage? }` + `meta: { version, backend, storage, runtime }` | — |
| `/api/destinations` | `GET` | `?region=&difficulty=&q=` | `200` — `Destination[]` + `meta: { total, filters }` | `400` nếu enum sai |
| `/api/destinations/[slug]` | `GET` | Path param `slug` | `200` — `Destination` | `404` nếu không tồn tại |
| `/api/inquiries` | `GET` | Không có | `200` — `TravelInquiry[]` (mới nhất trước) + `meta: { total }` | `500` lỗi hệ thống |
| `/api/inquiries` | `POST` | JSON `CreateInquiryInput` | `201` — `TravelInquiry` (`status: 'new'`) | `400` (`fieldErrors`), `404` unknown slug |
| `/api/inquiries/[id]` | `PATCH` | `{ "status": "new" \| "reviewing" \| "confirmed" }` | `200` — `TravelInquiry` đã cập nhật | `400` (`fieldErrors.status`), `404` unknown `id` |

### Trang quản trị `/admin/inquiries`
- Đọc trực tiếp `GET /api/inquiries` và `GET /api/health` (hiển thị nhãn runtime `Go API` hoặc `Next.js In-Memory` từ `meta.backend`).
- Cho phép lọc theo trạng thái và cập nhật trực tuyến qua `PATCH /api/inquiries/[id]` (optimistic UI + rollback khi lỗi).

---

## 4. Chuyển sang Go Backend + PostgreSQL (`pgx/v5`)

1. **Chế độ Go + In-Memory (không cần Docker):**
   ```powershell
   cd backend-go
   go run ./cmd/api
   ```
2. **Chế độ Go + PostgreSQL 16 (`pgxpool` + auto-seed):**
   ```powershell
   cd backend-go
   docker compose up --build
   ```
   Schema khởi tạo tại [`backend-go/migrations/001_init.sql`](../backend-go/migrations/001_init.sql) gồm `destinations`, `itinerary_days`, và `travel_inquiries`. Khi `DATABASE_URL` được thiết lập, `cmd/api/main.go` tự động `Ping`, chạy `SeedDestinationsIfEmpty`, và chuyển `storage` sang `"postgres"`.
3. **Nối Next.js vào Go Backend:** mở `.env.local` và bỏ dấu `#` ở dòng:
   ```env
   GO_API_BASE_URL=http://localhost:8080
   ```
   Sau khi restart Next.js, hai factory `createDestinationRepository()` và `createInquiryRepository()` sẽ tự động dùng `HttpDestinationRepository` và `HttpInquiryRepository`.

---

## 5. Ghi chú bảo mật khi đưa lên Production

- Thêm xác thực (session/JWT/role admin) trước khi mở `/admin/inquiries`, `GET /api/inquiries` và `PATCH /api/inquiries/[id]` công khai trên Internet.
- Giới hạn tần suất gửi (rate-limit) cho `POST /api/inquiries`.
- Khóa `CORS_ORIGIN` về đúng tên miền production.
