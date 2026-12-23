import Link from "next/link";
import { BrandLogo } from "@/components/ui/BrandLogo";

const FOOTER_NAV = [
  { label: "Hành trình", href: "/#hanh-trinh" },
  { label: "Mùa đẹp", href: "/#mua-dep" },
  { label: "Triết lý", href: "/#triet-ly" },
  { label: "Lên lịch trình", href: "/#len-lich-trinh" },
] as const;

const API_LINKS = [
  { label: "Trạng thái hệ thống", path: "/api/health" },
  { label: "Danh mục điểm đến", path: "/api/destinations" },
] as const;

export function Footer() {
  return (
    <footer className="bg-[var(--surface-deep)] text-[#E6E2D8]">
      <div className="mx-auto max-w-[1440px] px-6 pt-18 pb-10 md:px-12 md:pt-22 lg:px-16 lg:pt-24">
        <div className="grid grid-cols-1 gap-y-12 md:grid-cols-12 md:gap-x-10">
          <div className="md:col-span-6 lg:col-span-5">
            <p className="max-w-[44ch] text-[0.98rem] leading-[1.72] text-[#E6E2D8]/85">
              Tuyển tập hành trình chậm qua non cao, vịnh đá, rừng thông và biển đảo Việt Nam. Mỗi chuyến đi được thiết kế riêng theo mùa và nhịp thở của từng miền đất.
            </p>
            <p className="mt-5 text-[0.875rem] leading-[1.6] text-[#E6E2D8]/58">
              Khởi nguồn từ Hà Nội, đi dọc theo những cung đường yên tĩnh nhất của Việt Nam.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:gap-12 md:col-span-6 md:justify-self-end lg:col-span-5 lg:col-start-8 lg:w-full lg:justify-self-auto">
            <div>
              <h2 className="font-sans text-[0.875rem] font-medium text-[#F2F1EC]">
                Điều hướng
              </h2>
              <ul className="mt-5 space-y-3">
                {FOOTER_NAV.map((item) => (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className="text-[0.92rem] text-[#E6E2D8]/75 transition-colors duration-200 hover:text-[#F2F1EC]"
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h2 className="font-sans text-[0.875rem] font-medium text-[#F2F1EC]">
                Dành cho nhà phát triển
              </h2>
              <p className="mt-3 max-w-[26ch] text-[0.8125rem] leading-[1.55] text-[#E6E2D8]/52">
                Điểm cuối API trực tiếp phục vụ hồ sơ kỹ thuật.
              </p>
              <ul className="mt-4 space-y-3">
                <li>
                  <Link
                    href="/admin/inquiries"
                    className="group inline-flex flex-col gap-0.5 text-[#E6E2D8]/75 transition-colors duration-200 hover:text-[#F2F1EC]"
                  >
                    <span className="text-[0.9rem]">Quản lý yêu cầu</span>
                    <span className="text-[0.78rem] text-[#E6E2D8]/48 transition-colors duration-200 group-hover:text-[#A7CEC2]">
                      /admin/inquiries
                    </span>
                  </Link>
                </li>
                {API_LINKS.map((endpoint) => (
                  <li key={endpoint.path}>
                    <a
                      href={endpoint.path}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group inline-flex flex-col gap-0.5 text-[#E6E2D8]/75 transition-colors duration-200 hover:text-[#F2F1EC]"
                    >
                      <span className="text-[0.9rem]">{endpoint.label}</span>
                      <span className="text-[0.78rem] text-[#E6E2D8]/48 transition-colors duration-200 group-hover:text-[#A7CEC2]">
                        {endpoint.path}
                      </span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-14 flex flex-col gap-6 border-t border-[#E6E2D8]/14 pt-10 md:mt-18 md:flex-row md:items-end md:justify-between">
          <Link
            href="/"
            aria-label="Vân Du — Về trang chủ"
            className="inline-flex w-fit transition-opacity duration-200 hover:opacity-85"
          >
            <BrandLogo size="lg" tone="light" showSubtitle />
          </Link>

          <div className="flex flex-col gap-1 text-[0.84rem] text-[#E6E2D8]/58 md:items-end md:text-right">
            <p>© 2026 Vân Du</p>
            <p>Những miền đất chậm nhịp</p>
          </div>
        </div>
      </div>
    </footer>
  );
}
