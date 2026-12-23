"use client";

import {
  AnimatePresence,
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from "framer-motion";
import Image from "next/image";
import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import { REGION_LABELS, type Destination, type Region } from "@/types/domain";

type RegionFilter = "all" | Region;

const REGION_OPTIONS: ReadonlyArray<{ value: RegionFilter; label: string }> = [
  { value: "all", label: "Tất cả" },
  { value: "tay-bac", label: REGION_LABELS["tay-bac"] },
  { value: "mien-trung", label: REGION_LABELS["mien-trung"] },
  { value: "cao-nguyen", label: REGION_LABELS["cao-nguyen"] },
  { value: "bien-dao", label: REGION_LABELS["bien-dao"] },
];

const vndFormatter = new Intl.NumberFormat("vi-VN", {
  style: "currency",
  currency: "VND",
  maximumFractionDigits: 0,
});

function formatVnd(amount: number): string {
  return vndFormatter.format(amount);
}

function formatDuration(days: number): string {
  if (days <= 1) return "1 ngày";
  return `${days} ngày ${days - 1} đêm`;
}

interface ParallaxPhotoProps {
  src: string;
  alt: string;
  sizes: string;
  priority?: boolean;
}

function ParallaxPhoto({
  src,
  alt,
  sizes,
  priority = false,
}: ParallaxPhotoProps) {
  const frameRef = useRef<HTMLDivElement>(null);
  const prefersReducedMotion = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: frameRef,
    offset: ["start end", "end start"],
  });

  const y = useTransform(scrollYProgress, [0, 1], ["-6%", "6%"]);

  return (
    <div ref={frameRef} className="absolute inset-0 overflow-hidden">
      <motion.div
        style={prefersReducedMotion ? undefined : { y, scale: 1.14 }}
        className="absolute inset-0 will-change-transform"
      >
        <div className="relative h-full w-full transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] motion-safe:group-hover:scale-[1.04]">
          <Image
            src={src}
            alt={alt}
            fill
            priority={priority}
            sizes={sizes}
            className="object-cover"
          />
        </div>
      </motion.div>
    </div>
  );
}

interface PlateProps {
  destination: Destination;
  priority?: boolean;
  sizes: string;
  sizeClassName?: string;
  entranceDelay?: number;
}

function EditorialPlate({
  destination,
  priority = false,
  sizes,
  sizeClassName = "aspect-[4/5]",
  entranceDelay = 0,
}: PlateProps) {
  const prefersReducedMotion = useReducedMotion();
  const href = `/destinations/${destination.slug}`;
  const secondaryMeta =
    destination.province !== destination.name
      ? destination.province
      : destination.elevation;

  return (
    <motion.div
      initial={prefersReducedMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: "some" }}
      transition={
        prefersReducedMotion
          ? { duration: 0 }
          : { duration: 0.7, delay: entranceDelay, ease: [0.22, 1, 0.36, 1] }
      }
      className="h-full"
    >
      <Link
        href={href}
        className={`group relative block w-full overflow-hidden rounded-[2px] bg-[#0F1C1A] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent ${sizeClassName}`}
        aria-label={`Khám phá hành trình ${destination.name}`}
      >
        <ParallaxPhoto
          src={destination.image}
          alt={`${destination.name}, ${destination.province}`}
          priority={priority}
          sizes={sizes}
        />

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B1513]/88 via-[#0B1513]/34 to-transparent"
        />

        <span className="pointer-events-none absolute top-4 left-4 rounded-[2px] bg-[#0F1C1A]/65 px-3 py-1 text-xs font-normal text-[#F6F7F5]/92 sm:top-5 sm:left-5">
          {destination.regionLabel}
        </span>

        <div className="absolute inset-x-0 bottom-0 flex flex-col justify-end gap-3 p-6 text-[#F6F7F5] sm:p-7 lg:p-8">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
              <h3 className="font-display text-3xl font-normal leading-[1.08] tracking-[-0.02em] text-[#F6F7F5] sm:text-4xl">
                {destination.name}
              </h3>
              <span className="text-xs text-[#F6F7F5]/75 sm:text-sm">
                {secondaryMeta}
              </span>
            </div>

            <p className="max-w-[46ch] text-sm leading-relaxed text-[#F6F7F5]/82 sm:text-[0.95rem]">
              {destination.tagline}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-t border-white/20 pt-3 text-sm">
            <span className="relative inline-block pb-0.5 font-medium text-[#F6F7F5] after:pointer-events-none after:absolute after:inset-x-0 after:bottom-0 after:h-px after:origin-left after:scale-x-50 after:bg-[#F6F7F5]/75 after:transition-transform after:duration-300 after:ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:after:scale-x-100 group-hover:after:bg-[#A7CEC2]">
              Xem hành trình
            </span>
            <span className="text-[#F6F7F5]/80 lining-nums tabular-nums">
              Từ{" "}
              <span className="font-medium text-[#F6F7F5]">
                {formatVnd(destination.priceFromVnd)}
              </span>
            </span>
          </div>
        </div>
      </Link>
    </motion.div>
  );
}

function FeaturedCinemaPlate({
  destination,
  entranceDelay = 0,
}: {
  destination: Destination;
  entranceDelay?: number;
}) {
  const prefersReducedMotion = useReducedMotion();
  const href = `/destinations/${destination.slug}`;
  const secondaryMeta =
    destination.province !== destination.name
      ? destination.province
      : formatDuration(destination.durationDays);

  return (
    <motion.div
      initial={prefersReducedMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: "some" }}
      transition={
        prefersReducedMotion
          ? { duration: 0 }
          : { duration: 0.76, delay: entranceDelay, ease: [0.22, 1, 0.36, 1] }
      }
    >
      <Link
        href={href}
        className="group relative block min-h-[380px] w-full overflow-hidden rounded-[2px] bg-[#0F1C1A] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent sm:aspect-[16/9] sm:min-h-0 md:aspect-[21/9]"
        aria-label={`Khám phá hành trình ${destination.name}`}
      >
        <ParallaxPhoto
          src={destination.image}
          alt={`${destination.name}, ${destination.province}`}
          sizes="(max-width: 1400px) 100vw, 1400px"
        />

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B1513]/90 via-[#0B1513]/40 to-transparent"
        />

        <span className="pointer-events-none absolute top-4 left-4 rounded-[2px] bg-[#0F1C1A]/65 px-3 py-1 text-xs font-normal text-[#F6F7F5]/92 sm:top-6 sm:left-6">
          {destination.regionLabel}
        </span>

        <div className="absolute inset-x-0 bottom-0 flex flex-col justify-end gap-5 p-6 text-[#F6F7F5] sm:p-8 md:flex-row md:items-end md:justify-between lg:p-12">
          <div className="max-w-xl space-y-2.5">
            <p className="text-xs text-[#F6F7F5]/78 sm:text-sm">
              {secondaryMeta}
            </p>
            <h3 className="font-display text-4xl font-normal leading-[1.06] tracking-[-0.02em] text-[#F6F7F5] sm:text-5xl lg:text-[3.5rem]">
              {destination.name}
            </h3>
            <p className="max-w-[52ch] text-sm leading-[1.68] text-[#F6F7F5]/84 sm:text-[0.975rem]">
              {destination.tagline}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-x-8 gap-y-3 border-t border-white/20 pt-4 text-sm md:border-t-0 md:pt-0 md:pb-1">
            <div className="text-[#F6F7F5]/80 lining-nums tabular-nums">
              <span className="block text-xs text-[#F6F7F5]/65">
                Chi phí khởi điểm
              </span>
              <span className="font-medium text-[#F6F7F5]">
                Từ {formatVnd(destination.priceFromVnd)}
              </span>
            </div>

            <span className="relative inline-block pb-0.5 font-medium text-[#F6F7F5] after:pointer-events-none after:absolute after:inset-x-0 after:bottom-0 after:h-px after:origin-left after:scale-x-50 after:bg-[#F6F7F5]/75 after:transition-transform after:duration-300 after:ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:after:scale-x-100 group-hover:after:bg-[#A7CEC2]">
              Xem hành trình
            </span>
          </div>
        </div>
      </Link>
    </motion.div>
  );
}

export function DestinationExplorer({
  destinations,
}: {
  destinations: Destination[];
}) {
  const [activeRegion, setActiveRegion] = useState<RegionFilter>("all");
  const prefersReducedMotion = useReducedMotion();

  const filtered = useMemo(() => {
    if (activeRegion === "all") return destinations;
    return destinations.filter((item) => item.region === activeRegion);
  }, [activeRegion, destinations]);

  const isEditorialFive = activeRegion === "all" && filtered.length === 5;

  const filteredSizeClass = useMemo(() => {
    if (filtered.length <= 1) return "aspect-[16/9]";
    const allPortrait = filtered.every((d) => d.imageAspect === "portrait");
    const allLandscape = filtered.every((d) => d.imageAspect === "landscape");
    if (allPortrait) return "aspect-[4/5]";
    if (allLandscape) return "aspect-[16/10]";
    return "h-[400px] sm:h-[440px] lg:h-[500px]";
  }, [filtered]);

  return (
    <section
      id="hanh-trinh"
      className="scroll-mt-20 bg-canvas py-20 text-ink sm:py-24 lg:py-28"
      aria-labelledby="hanh-trinh-heading"
    >
      <div className="mx-auto max-w-[1400px] px-6 sm:px-10 lg:px-14">
        <header className="flex flex-col gap-8 border-b border-[#141918]/12 pb-8 lg:flex-row lg:items-end lg:justify-between lg:pb-10">
          <motion.div
            initial={
              prefersReducedMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }
            }
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: "some" }}
            transition={
              prefersReducedMotion
                ? { duration: 0 }
                : { duration: 0.65, ease: [0.22, 1, 0.36, 1] }
            }
            className="max-w-xl space-y-3"
          >
            <h2
              id="hanh-trinh-heading"
              className="font-display text-4xl font-normal leading-[1.08] tracking-[-0.02em] text-ink sm:text-5xl lg:text-[3.5rem]"
            >
              Những miền đất đang mở lối
            </h2>
            <p className="max-w-[50ch] text-[0.975rem] leading-[1.68] text-ink-muted">
              Mỗi hành trình được chọn vì ánh sáng riêng, khoảng lặng vừa đủ và
              nhịp đi không vội giữa núi đá, rừng thông hay mặt vịnh.
            </p>
          </motion.div>

          <nav
            aria-label="Lọc điểm đến theo vùng miền"
            className="flex flex-wrap items-center gap-1.5 sm:gap-2"
          >
            {REGION_OPTIONS.map((option) => {
              const isActive = activeRegion === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setActiveRegion(option.value)}
                  aria-pressed={isActive}
                  className={`relative cursor-pointer px-4 py-2 text-sm transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                    isActive
                      ? "text-[#F6F7F5]"
                      : "text-ink-muted hover:text-ink"
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="activeRegionPill"
                      className="absolute inset-0 rounded-full bg-surface-deep"
                      transition={
                        prefersReducedMotion
                          ? { duration: 0 }
                          : { type: "spring", stiffness: 360, damping: 34 }
                      }
                    />
                  )}
                  <span className="relative z-10 whitespace-nowrap">
                    {option.label}
                  </span>
                </button>
              );
            })}
          </nav>
        </header>

        <div className="pt-8 lg:pt-10">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeRegion}
              initial={
                prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 12 }
              }
              animate={{ opacity: 1, y: 0 }}
              exit={
                prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: -8 }
              }
              transition={
                prefersReducedMotion
                  ? { duration: 0 }
                  : { duration: 0.3, ease: [0.22, 1, 0.36, 1] }
              }
            >
              {filtered.length === 0 ? (
                <div className="flex flex-col items-start gap-5 border-b border-[#141918]/12 py-16">
                  <p className="font-display text-3xl font-normal text-ink">
                    Chưa có hành trình mở lịch tại vùng này.
                  </p>
                  <p className="max-w-[52ch] text-[0.95rem] leading-relaxed text-ink-muted">
                    Các chuyến đi mới đang được khảo sát theo mùa. Bạn có thể
                    quay lại toàn bộ danh sách để xem năm miền đất hiện có.
                  </p>
                  <button
                    type="button"
                    onClick={() => setActiveRegion("all")}
                    className="cursor-pointer border-b border-ink/40 pb-1 text-sm font-medium text-ink transition-colors duration-300 hover:border-accent hover:text-accent"
                  >
                    Xem tất cả hành trình
                  </button>
                </div>
              ) : isEditorialFive ? (
                <div className="space-y-4 lg:space-y-5">
                  <FeaturedCinemaPlate destination={filtered[0]} />

                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:gap-5">
                    <EditorialPlate
                      destination={filtered[1]}
                      sizes="(max-width: 768px) 100vw, 50vw"
                      sizeClassName="aspect-[4/5]"
                      entranceDelay={0}
                    />
                    <EditorialPlate
                      destination={filtered[2]}
                      sizes="(max-width: 768px) 100vw, 50vw"
                      sizeClassName="aspect-[4/5]"
                      entranceDelay={0.08}
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-4 md:grid-cols-12 lg:gap-5">
                    <div className="md:col-span-7">
                      <EditorialPlate
                        destination={filtered[3]}
                        sizes="(max-width: 768px) 100vw, 58vw"
                        sizeClassName="h-[400px] sm:h-[440px] lg:h-[500px]"
                        entranceDelay={0}
                      />
                    </div>
                    <div className="md:col-span-5">
                      <EditorialPlate
                        destination={filtered[4]}
                        sizes="(max-width: 768px) 100vw, 42vw"
                        sizeClassName="h-[400px] sm:h-[440px] lg:h-[500px]"
                        entranceDelay={0.08}
                      />
                    </div>
                  </div>
                </div>
              ) : filtered.length === 1 ? (
                <FeaturedCinemaPlate destination={filtered[0]} />
              ) : (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:gap-5">
                  {filtered.map((destination, index) => (
                    <EditorialPlate
                      key={destination.slug}
                      destination={destination}
                      sizes="(max-width: 768px) 100vw, 50vw"
                      sizeClassName={filteredSizeClass}
                      entranceDelay={index * 0.08}
                    />
                  ))}
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
