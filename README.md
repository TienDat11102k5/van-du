# Vân Du — Những miền đất chậm nhịp

Nền tảng giới thiệu hành trình du lịch chậm & phong cảnh Việt Nam theo phong cách editorial 2026–2027, được xây dựng theo kiến trúc **Fullstack tách lớp**: Frontend **Next.js 16 (App Router) + TypeScript + Tailwind CSS v4**, kèm sườn Backend kép (mặc định In-Memory để chạy độc lập và dịch vụ **Go + PostgreSQL (`pgx/v5`)** có thể bật chỉ bằng một biến môi trường).

## Điểm nổi bật

### Frontend & Trải nghiệm thị giác
- **Thẩm mỹ editorial tối giản:** Bảng màu khoáng ấm (`#F2F1EC`, `#E9E6DE`, `#0F1C1A`, `#2D6A5B`), cặp font tiếng Việt **Cormorant Garamond** & **Plus Jakarta Sans**, logo SVG và favicon thiết kế riêng (`src/components/ui/BrandLogo.tsx`, `src/app/icon.svg`).
- **Khí quyển núi rừng tối ưu cho màn tần số quét cao (120Hz/144Hz/165Hz+):**
  - Native compositor scrolling (không chiếm quyền cuộn của trình duyệt) + thanh tiến trình cuộn mảnh trên GPU.
  - Biển mây 3 tầng SVG cuộn liền mạch, tia nắng xuyên sương, canvas hạt sương tương tác theo chuột (viewport-sized `sticky`, `dpr = 1`, pre-rendered glow sprites, tự tạm dừng khi khuất tầm nhìn).
  - Nút bật/tắt **Âm thanh núi rừng** (mặc định tắt) tổng hợp trực tiếp bằng **Web Audio API** (tiếng gió đèo + chuông ngũ cung thoảng xa).
- **Trình bày full-bleed & chuyển động mượt:** Parallax `transform`/`opacity` thuần GPU trên ảnh Hà Giang, Tràng An – Ninh Bình, Đà Lạt, Côn Đảo và Phong Nha – Sơn Đoòng; bộ lọc vùng miền mượt (`layoutId`); GSAP `ScrollTrigger` cho 4 chương mùa; trang chi tiết động `/destinations/[slug]` bọc `<Suspense>` chuẩn Next.js 16.
- **Tương tác nghiệp vụ đầy đủ:** Form gửi yêu cầu thiết kế lịch trình validate cả client & server bằng **Zod v4**, tự chọn sẵn điểm đến qua `?destination=...`, và trang **Quản lý yêu cầu** (`/admin/inquiries`) cho phép lọc, xem thống kê và đổi trạng thái trực tiếp qua `PATCH /api/inquiries/[id]`.

### Backend tách lớp & Go (`backend-go/`)
- **Next.js Route Handlers** (`Route → Service → Repository → Storage`) mặc định chạy `InMemory` để khởi động không cần cấu hình DB.
- **Go API Service** (`backend-go/`): `net/http` `ServeMux`, `sync.RWMutex` thread-safe in-memory fallback, tìm kiếm tiếng Việt không phân biệt dấu (`đ/Đ`), validate tiếng Việt trả `fieldErrors`, mã tham chiếu `VD-YYYY-XXXX` chống trùng bằng `crypto/rand`, CORS, `slog` structured logging, panic recovery, graceful shutdown, và adapter **PostgreSQL 16 thật qua `github.com/jackc/pgx/v5`**.
- **Đổi backend không chạm UI:** đặt `GO_API_BASE_URL=http://localhost:8080` trong `.env.local` để Next.js chuyển thẳng sang Go API.

## Cấu trúc thư mục

```text
van-du/
├── public/images/                # 5 ảnh phong cảnh Việt Nam đồng bộ màu phim
├── src/
│   ├── app/
│   │   ├── page.tsx              # Trang chủ editorial
│   │   ├── destinations/[slug]/  # Trang chi tiết điểm đến động
│   │   ├── admin/inquiries/      # Trang quản lý yêu cầu tư vấn
│   │   └── api/                  # Route Handlers (/health, /destinations, /inquiries)
│   ├── components/               # Layout, sections, UI, atmosphere & admin dashboard
│   ├── lib/validations/          # Schema Zod v4
│   ├── server/                   # Seed, repositories (In-Memory + Go HTTP) & services
│   └── types/                    # Domain contracts TypeScript
├── backend-go/                   # Dịch vụ Go API (net/http, pgx/v5, migrations, Docker)
├── docs/BACKEND_ARCHITECTURE.md  # Sơ đồ kiến trúc, hợp đồng API & hướng dẫn mở rộng
└── .env.example                  # Mẫu biến môi trường
```

## Khởi chạy nhanh

### 1. Frontend & Next.js API (chạy độc lập)
```bash
npm install
npm run dev
```
Mở `http://localhost:3000` (trang quản trị: `http://localhost:3000/admin/inquiries`).

### 2. Chạy Go Backend (tùy chọn)
```bash
cd backend-go
go test -v ./...
go run ./cmd/api
```
Sau đó tạo `.env.local` từ `.env.example` và bỏ dấu `#` ở dòng:
```env
GO_API_BASE_URL=http://localhost:8080
```
Khởi động lại `npm run dev` — nhãn runtime tại `/admin/inquiries` sẽ tự chuyển từ `Next.js In-Memory` sang **`Go API`**.

### 3. Chạy Go + PostgreSQL 16 bằng Docker Compose
```bash
cd backend-go
docker compose up --build
```

## Tài liệu chi tiết
- [Kiến trúc Backend & hợp đồng API](docs/BACKEND_ARCHITECTURE.md)
- [Hướng dẫn chi tiết Go Backend](backend-go/README.md)
