"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Menu, X } from "lucide-react";
import { BrandLogo } from "@/components/ui/BrandLogo";

interface NavbarProps {
  variant?: "overlay" | "solid";
}

const NAV_LINKS = [
  { label: "Hành trình", href: "/#hanh-trinh" },
  { label: "Mùa đẹp", href: "/#mua-dep" },
  { label: "Triết lý", href: "/#triet-ly" },
] as const;

const SCROLL_THRESHOLD = 60;

export function Navbar({ variant = "overlay" }: NavbarProps) {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const shouldReduceMotion = useReducedMotion();
  const drawerRef = useRef<HTMLDivElement>(null);
  const toggleButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const updateScroll = () => {
      setIsScrolled(window.scrollY > SCROLL_THRESHOLD);
    };
    updateScroll();
    window.addEventListener("scroll", updateScroll, { passive: true });
    return () => window.removeEventListener("scroll", updateScroll);
  }, []);

  useEffect(() => {
    if (!isMenuOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsMenuOpen(false);
        toggleButtonRef.current?.focus();
      }
    };

    const handlePointerDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (
        drawerRef.current &&
        !drawerRef.current.contains(target) &&
        toggleButtonRef.current &&
        !toggleButtonRef.current.contains(target)
      ) {
        setIsMenuOpen(false);
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("mousedown", handlePointerDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("mousedown", handlePointerDown);
    };
  }, [isMenuOpen]);

  const useLightSurface = variant === "solid" || isScrolled;

  const headerPositionClass =
    variant === "overlay" ? "fixed inset-x-0 top-0" : "sticky top-0";

  const headerSurfaceClass = useLightSurface
    ? isScrolled
      ? "bg-[#F2F1EC]/92 backdrop-blur-md border-b border-[#141918]/10 text-[#141918]"
      : "bg-[var(--canvas)] border-b border-[#141918]/8 text-[#141918]"
    : "bg-transparent border-b border-transparent text-[#F6F7F5]";

  const navLinkClass = useLightSurface
    ? "text-[#141918]/80 hover:text-[var(--accent)]"
    : "text-[#F6F7F5]/88 hover:text-white";

  const ctaClass = useLightSurface
    ? "bg-[var(--accent)] text-[#F6F7F5] hover:bg-[#235448] border border-transparent"
    : "bg-[#F6F7F5]/12 text-[#F6F7F5] hover:bg-[#F6F7F5] hover:text-[var(--surface-deep)] border border-[#F6F7F5]/35 backdrop-blur-xs";

  const mobileButtonClass = useLightSurface
    ? "text-[#141918] hover:bg-[#141918]/6"
    : "text-[#F6F7F5] hover:bg-white/10";

  return (
    <>
      <header
        className={`${headerPositionClass} z-50 w-full transition-colors duration-300 ease-out ${headerSurfaceClass}`}
      >
        <div className="mx-auto flex h-20 max-w-[1440px] items-center justify-between px-6 md:px-12 lg:px-16">
          <Link
            href="/"
            aria-label="Vân Du — Về trang chủ"
            className="transition-opacity duration-200 hover:opacity-80"
          >
            <BrandLogo size="md" tone={useLightSurface ? "dark" : "light"} />
          </Link>

          <nav
            aria-label="Điều hướng chính"
            className="hidden items-center gap-9 md:flex lg:gap-11"
          >
            {NAV_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={`text-[0.9rem] font-normal tracking-[0.005em] transition-colors duration-200 ${navLinkClass}`}
              >
                {item.label}
              </Link>
            ))}

            <Link
              href="/#len-lich-trinh"
              className={`inline-flex items-center justify-center rounded-[2px] px-5 py-2.5 text-[0.875rem] font-medium transition-colors duration-300 ${ctaClass}`}
            >
              Lên lịch trình
            </Link>
          </nav>

          <button
            ref={toggleButtonRef}
            type="button"
            onClick={() => setIsMenuOpen((prev) => !prev)}
            aria-expanded={isMenuOpen}
            aria-controls="mobile-nav-drawer"
            aria-label={isMenuOpen ? "Đóng menu điều hướng" : "Mở menu điều hướng"}
            className={`inline-flex h-10 w-10 items-center justify-center rounded-[2px] transition-colors duration-200 md:hidden ${mobileButtonClass}`}
          >
            {isMenuOpen ? (
              <X className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
            )}
          </button>
        </div>
      </header>

      <AnimatePresence>
        {isMenuOpen ? (
          <div className="fixed inset-0 z-[60] md:hidden">
            <motion.div
              initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0 }}
              transition={{ duration: shouldReduceMotion ? 0 : 0.25 }}
              className="absolute inset-0 bg-[#0F1C1A]/55 backdrop-blur-[2px]"
              aria-hidden="true"
            />

            <motion.div
              ref={drawerRef}
              id="mobile-nav-drawer"
              role="dialog"
              aria-modal="true"
              aria-label="Menu điều hướng"
              initial={
                shouldReduceMotion
                  ? { opacity: 1, x: 0 }
                  : { opacity: 0.9, x: "100%" }
              }
              animate={{ opacity: 1, x: 0 }}
              exit={
                shouldReduceMotion
                  ? { opacity: 0, x: 0 }
                  : { opacity: 0.9, x: "100%" }
              }
              transition={
                shouldReduceMotion
                  ? { duration: 0 }
                  : { duration: 0.34, ease: [0.22, 1, 0.36, 1] }
              }
              className="relative ml-auto flex h-full w-full max-w-[340px] flex-col justify-between bg-[var(--canvas)] px-7 py-6 text-[var(--ink)] shadow-2xl"
            >
              <div>
                <div className="flex h-14 items-center justify-between border-b border-[#141918]/12 pb-4">
                  <Link
                    href="/"
                    aria-label="Vân Du — Về trang chủ"
                    onClick={() => setIsMenuOpen(false)}
                    className="transition-opacity duration-200 hover:opacity-80"
                  >
                    <BrandLogo size="md" tone="dark" showSubtitle />
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      setIsMenuOpen(false);
                      toggleButtonRef.current?.focus();
                    }}
                    aria-label="Đóng menu điều hướng"
                    className="inline-flex h-10 w-10 items-center justify-center rounded-[2px] text-[var(--ink)] transition-colors hover:bg-[#141918]/6"
                  >
                    <X className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
                  </button>
                </div>

                <nav aria-label="Điều hướng di động" className="mt-10 flex flex-col">
                  {NAV_LINKS.map((item) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setIsMenuOpen(false)}
                      className="border-b border-[#141918]/10 py-4 font-display text-[1.9rem] leading-[1.2] font-normal text-[var(--ink)] transition-colors hover:text-[var(--accent)]"
                    >
                      {item.label}
                    </Link>
                  ))}

                  <Link
                    href="/#len-lich-trinh"
                    onClick={() => setIsMenuOpen(false)}
                    className="mt-8 inline-flex w-full items-center justify-center rounded-[2px] bg-[var(--accent)] px-6 py-3.5 text-[0.95rem] font-medium text-[#F6F7F5] transition-colors hover:bg-[#235448]"
                  >
                    Lên lịch trình
                  </Link>
                </nav>
              </div>

              <p className="border-t border-[#141918]/10 pt-5 text-[0.875rem] leading-[1.6] text-[var(--ink-muted)]">
                Những miền đất chậm nhịp qua non cao, vịnh đá, rừng thông và biển đảo Việt Nam.
              </p>
            </motion.div>
          </div>
        ) : null}
      </AnimatePresence>
    </>
  );
}
