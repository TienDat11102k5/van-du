import Link from "next/link";
import { Footer } from "@/components/layout/Footer";
import { Navbar } from "@/components/layout/Navbar";

export default function NotFound() {
  return (
    <>
      <Navbar variant="solid" />
      <main className="flex min-h-[72svh] items-center bg-canvas px-6 py-24 text-ink sm:px-10 lg:px-14">
        <div className="mx-auto w-full max-w-[1400px] border-t border-sand pt-14 lg:pt-20">
          <div className="max-w-xl space-y-6">
            <p className="font-sans text-sm text-ink-muted lining-nums tabular-nums">
              Mã trang 404
            </p>
            <h1 className="font-display text-4xl font-normal leading-[1.08] tracking-[-0.02em] text-ink sm:text-5xl lg:text-6xl">
              Con đường này chưa có dấu chân
            </h1>
            <p className="max-w-[48ch] text-[0.975rem] leading-[1.7] text-ink-muted">
              Trang bạn tìm có thể đã đổi tên hoặc không còn ở đây. Hãy quay lại
              điểm xuất phát để tiếp tục khám phá những miền đất chậm nhịp.
            </p>
            <div className="flex flex-wrap items-center gap-6 pt-4">
              <Link
                href="/"
                className="inline-flex items-center border border-ink px-6 py-3 text-sm text-ink transition-colors duration-200 hover:bg-surface-deep hover:border-surface-deep hover:text-[#F6F7F5]"
              >
                Về trang chủ
              </Link>
              <Link
                href="/#hanh-trinh"
                className="border-b border-ink/40 pb-1 text-sm text-ink transition-colors duration-200 hover:border-accent hover:text-accent"
              >
                Xem hành trình
              </Link>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
