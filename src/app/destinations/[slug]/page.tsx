import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Footer } from "@/components/layout/Footer";
import { Navbar } from "@/components/layout/Navbar";
import { destinationService } from "@/server/services/destination.service";

interface DestinationPageProps {
  params: Promise<{ slug: string }>;
}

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

export async function generateStaticParams() {
  const destinations = await destinationService.list();
  return destinations.map((destination) => ({
    slug: destination.slug,
  }));
}

export async function generateMetadata({
  params,
}: DestinationPageProps): Promise<Metadata> {
  const { slug } = await params;
  const destination = await destinationService.getBySlug(slug);

  if (!destination) {
    return {
      title: "Không tìm thấy hành trình — Vân Du",
      description: "Hành trình bạn đang tìm không tồn tại hoặc đã khép mùa.",
    };
  }

  return {
    title: `${destination.name} — Vân Du`,
    description: destination.summary,
    openGraph: {
      title: `${destination.name} — Vân Du`,
      description: destination.tagline,
      images: [
        {
          url: destination.image,
          alt: `${destination.name}, ${destination.province}`,
        },
      ],
      locale: "vi_VN",
      type: "article",
    },
  };
}

function DestinationDetailSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-live="polite"
      className="min-h-[75svh] bg-canvas"
    >
      <span className="sr-only">Đang tải thông tin hành trình</span>
      <div className="mx-auto max-w-[1440px] px-6 pt-12 pb-10 sm:px-10 md:px-12 lg:px-16 lg:pt-16 lg:pb-14">
        <div className="h-4 w-48 rounded-[2px] bg-[#E9E6DE]" />
        <div className="mt-10 grid items-end gap-8 lg:grid-cols-12 lg:gap-12">
          <div className="space-y-4 lg:col-span-7">
            <div className="h-4 w-32 rounded-[2px] bg-[#E9E6DE]" />
            <div className="h-14 w-3/4 rounded-[2px] bg-[#E9E6DE] sm:h-16" />
          </div>
          <div className="space-y-3 lg:col-span-5 lg:pb-2">
            <div className="h-5 w-full rounded-[2px] bg-[#E9E6DE]" />
            <div className="h-5 w-2/3 rounded-[2px] bg-[#E9E6DE]" />
          </div>
        </div>
      </div>
      <div className="aspect-[16/9] max-h-[60svh] w-full bg-[#E9E6DE]" />
    </div>
  );
}

export default function DestinationDetailPage({
  params,
}: DestinationPageProps) {
  return (
    <div className="min-h-svh bg-canvas text-ink">
      <Navbar variant="solid" />

      <main>
        <Suspense fallback={<DestinationDetailSkeleton />}>
          <DestinationDetailContent params={params} />
        </Suspense>
      </main>

      <Footer />
    </div>
  );
}

async function DestinationDetailContent({ params }: DestinationPageProps) {
  const { slug } = await params;
  const [destination, allDestinations] = await Promise.all([
    destinationService.getBySlug(slug),
    destinationService.list(),
  ]);

  if (!destination) {
    notFound();
  }

  const currentIndex = allDestinations.findIndex(
    (item) => item.slug === destination.slug,
  );
  const previousDestination =
    currentIndex >= 0
      ? allDestinations[
          (currentIndex - 1 + allDestinations.length) % allDestinations.length
        ]
      : null;
  const nextDestination =
    currentIndex >= 0
      ? allDestinations[(currentIndex + 1) % allDestinations.length]
      : null;

  const isPortrait = destination.imageAspect === "portrait";
  const inquiryHref = `/?destination=${encodeURIComponent(destination.slug)}#len-lich-trinh`;

  const coordinateParts = destination.coordinates
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);

  const ledgerItems = [
    { label: "Tỉnh thành", value: destination.province },
    {
      label: "Tọa độ",
      value: destination.coordinates,
      parts: coordinateParts,
    },
    { label: "Độ cao", value: destination.elevation },
    { label: "Mùa đẹp nhất", value: destination.bestSeason },
    { label: "Thời lượng", value: formatDuration(destination.durationDays) },
    {
      label: "Mức giá khởi điểm",
      value: `Từ ${formatVnd(destination.priceFromVnd)}`,
    },
  ];

  return (
    <>
        {isPortrait ? (
          <section className="grid bg-canvas lg:min-h-[calc(100svh-5rem)] lg:grid-cols-12">
            <div className="flex flex-col justify-between px-6 pt-12 pb-12 sm:px-10 md:px-12 lg:col-span-6 lg:px-16 lg:py-16">
              <div>
                <Link
                  href="/#hanh-trinh"
                  className="inline-block border-b border-ink/30 pb-0.5 text-sm text-ink-muted transition-colors duration-200 hover:border-accent hover:text-accent"
                >
                  Quay lại danh sách hành trình
                </Link>
              </div>

              <div className="mt-14 max-w-xl space-y-5 lg:mt-0">
                <p className="text-sm text-ink-muted">
                  {destination.regionLabel}
                </p>
                <h1 className="font-display text-5xl font-normal leading-[1.06] tracking-[-0.02em] text-ink sm:text-6xl lg:text-[4.5rem]">
                  {destination.name}
                </h1>
                <p className="max-w-[44ch] text-lg leading-[1.6] text-ink-muted sm:text-[1.15rem]">
                  {destination.tagline}
                </p>
                <div className="flex flex-wrap items-center gap-6 pt-4 text-sm">
                  <Link
                    href={inquiryHref}
                    className="inline-flex items-center justify-center rounded-[2px] bg-accent px-6 py-3 font-medium text-[#F6F7F5] transition-colors duration-200 hover:bg-[#235448]"
                  >
                    Thiết kế chuyến đi này
                  </Link>
                  <span className="text-ink-muted">
                    Mức độ{" "}
                    <span className="font-medium text-ink">
                      {destination.difficultyLabel.toLowerCase()}
                    </span>
                  </span>
                </div>
              </div>

              <div className="hidden lg:block">
                <p className="text-sm text-ink-muted">{destination.province}</p>
              </div>
            </div>

            <div className="relative aspect-[3/4] w-full overflow-hidden bg-sand/40 lg:col-span-6 lg:aspect-auto lg:min-h-[calc(100svh-5rem)]">
              <Image
                src={destination.image}
                alt={`${destination.name}, ${destination.province}`}
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="object-cover"
              />
            </div>
          </section>
        ) : (
          <section className="bg-canvas">
            <div className="mx-auto max-w-[1440px] px-6 pt-12 pb-10 sm:px-10 md:px-12 lg:px-16 lg:pt-16 lg:pb-14">
              <Link
                href="/#hanh-trinh"
                className="inline-block border-b border-ink/30 pb-0.5 text-sm text-ink-muted transition-colors duration-200 hover:border-accent hover:text-accent"
              >
                Quay lại danh sách hành trình
              </Link>

              <div className="mt-10 grid items-end gap-8 lg:grid-cols-12 lg:gap-12">
                <div className="space-y-4 lg:col-span-7">
                  <p className="text-sm text-ink-muted">
                    {destination.regionLabel}
                  </p>
                  <h1 className="font-display text-5xl font-normal leading-[1.06] tracking-[-0.02em] text-ink sm:text-6xl lg:text-[4.75rem]">
                    {destination.name}
                  </h1>
                </div>

                <div className="space-y-5 lg:col-span-5 lg:pb-2">
                  <p className="max-w-[44ch] text-base leading-[1.68] text-ink-muted sm:text-[1.05rem]">
                    {destination.tagline}
                  </p>
                  <div className="flex flex-wrap items-center gap-6 text-sm">
                    <Link
                      href={inquiryHref}
                      className="inline-flex items-center justify-center rounded-[2px] bg-accent px-6 py-3 font-medium text-[#F6F7F5] transition-colors duration-200 hover:bg-[#235448]"
                    >
                      Thiết kế chuyến đi này
                    </Link>
                    <span className="text-ink-muted">
                      Mức độ{" "}
                      <span className="font-medium text-ink">
                        {destination.difficultyLabel.toLowerCase()}
                      </span>
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="relative aspect-[16/9] max-h-[78svh] w-full overflow-hidden bg-sand/40">
              <Image
                src={destination.image}
                alt={`${destination.name}, ${destination.province}`}
                fill
                priority
                sizes="100vw"
                className="object-cover"
              />
            </div>
          </section>
        )}

        <section
          aria-label="Thông số hành trình"
          className="border-y border-sand bg-canvas"
        >
          <div className="mx-auto max-w-[1440px] px-6 sm:px-10 md:px-12 lg:px-16">
            <dl className="grid grid-cols-2 gap-x-6 gap-y-7 py-7 sm:grid-cols-3 lg:grid-cols-6 lg:gap-0 lg:py-0">
              {ledgerItems.map((item) => (
                <div
                  key={item.label}
                  className="lg:border-l lg:border-sand lg:py-8 lg:pr-5 lg:pl-6 lg:first:border-l-0 lg:first:pl-0 lg:last:pr-0"
                >
                  <dt className="text-sm text-ink-muted">{item.label}</dt>
                  <dd className="mt-1.5 font-sans text-[0.95rem] font-medium text-ink">
                    {"parts" in item && item.parts && item.parts.length > 1 ? (
                      <span className="flex flex-wrap gap-x-1.5">
                        {item.parts.map((part, idx) => (
                          <span key={part} className="whitespace-nowrap">
                            {part}
                            {idx < item.parts!.length - 1 ? "," : ""}
                          </span>
                        ))}
                      </span>
                    ) : (
                      item.value
                    )}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <section className="mx-auto max-w-[1440px] px-6 py-20 sm:px-10 md:px-12 lg:px-16 lg:py-28">
          <div className="grid gap-16 lg:grid-cols-12 lg:gap-12">
            <div className="space-y-8 lg:col-span-6">
              <h2 className="font-display text-3xl font-normal leading-[1.12] tracking-[-0.02em] text-ink sm:text-4xl lg:text-[2.75rem]">
                Ghi chép về miền đất
              </h2>

              <p className="max-w-[58ch] text-[1.02rem] leading-[1.82] text-ink">
                {destination.summary}
              </p>

              <blockquote className="max-w-[54ch] border-l-2 border-accent pl-6 font-display text-[1.45rem] leading-[1.45] font-normal italic text-ink/88 sm:text-[1.6rem]">
                {destination.editorialNote}
              </blockquote>
            </div>

            <div className="lg:col-span-5 lg:col-start-8">
              <h2 className="font-display text-3xl font-normal leading-[1.12] tracking-[-0.02em] text-ink sm:text-4xl">
                Khoảnh khắc đáng nhớ
              </h2>

              <ul className="mt-8 border-t border-sand">
                {destination.highlights.map((highlight) => (
                  <li
                    key={highlight}
                    className="border-b border-sand py-5 text-[0.975rem] leading-[1.7] text-ink-muted"
                  >
                    {highlight}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <section
          aria-labelledby="lich-trinh-heading"
          className="border-t border-sand bg-canvas"
        >
          <div className="mx-auto max-w-[1440px] px-6 py-20 sm:px-10 md:px-12 lg:px-16 lg:py-28">
            <div className="max-w-xl space-y-3">
              <h2
                id="lich-trinh-heading"
                className="font-display text-4xl font-normal leading-[1.1] tracking-[-0.02em] text-ink sm:text-5xl"
              >
                Nhịp đi theo từng ngày
              </h2>
              <p className="max-w-[48ch] text-[0.975rem] leading-[1.7] text-ink-muted">
                Lộ trình gợi ý giữ khoảng nghỉ rộng rãi để bạn có thể ở lại lâu
                hơn ở bất kỳ khúc đường nào khiến mình muốn dừng bước.
              </p>
            </div>

            <ol className="mt-14 border-t border-sand lg:mt-16">
              {destination.itinerary.map((step) => (
                <li
                  key={step.day}
                  className="grid gap-6 border-b border-sand py-10 lg:grid-cols-12 lg:gap-10 lg:py-12"
                >
                  <div className="lg:col-span-3">
                    <span className="font-display text-3xl font-normal tracking-[-0.02em] text-accent lining-nums tabular-nums sm:text-4xl">
                      Ngày {step.day}
                    </span>
                  </div>

                  <div className="space-y-4 border-l border-sand pl-6 lg:col-span-9 lg:pl-10">
                    <h3 className="font-display text-2xl font-normal leading-[1.2] tracking-[-0.02em] text-ink sm:text-3xl">
                      {step.title}
                    </h3>
                    <p className="max-w-[62ch] text-[0.975rem] leading-[1.78] text-ink-muted">
                      {step.summary}
                    </p>
                    <p className="max-w-[60ch] pt-1 text-sm leading-[1.65] text-ink">
                      <span className="text-ink-muted">Điểm dừng nổi bật: </span>
                      {step.highlight}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="border-t border-sand bg-[#EFECE4]/55">
          <div className="mx-auto max-w-[1440px] px-6 py-20 sm:px-10 md:px-12 lg:px-16 lg:py-24">
            <div className="grid items-end gap-10 lg:grid-cols-12">
              <div className="space-y-4 lg:col-span-7">
                <h2 className="font-display text-4xl font-normal leading-[1.1] tracking-[-0.02em] text-ink sm:text-5xl">
                  Giữ một lịch trình riêng cho {destination.name}
                </h2>
                <p className="max-w-[54ch] text-[0.975rem] leading-[1.75] text-ink-muted">
                  Mọi chuyến đi đều có thể điều chỉnh số ngày, nơi nghỉ và nhịp
                  di chuyển theo mùa bạn chọn. Gửi mong muốn của bạn để Vân Du
                  phác thảo bản đồ sơ bộ trong vòng 24 giờ.
                </p>
              </div>

              <div className="flex flex-col items-start gap-5 lg:col-span-4 lg:col-start-9">
                <p className="text-sm text-ink-muted">
                  Chi phí dự kiến từ{" "}
                  <span className="font-medium text-ink">
                    {formatVnd(destination.priceFromVnd)}
                  </span>{" "}
                  mỗi khách
                </p>
                <div className="flex flex-wrap items-center gap-6">
                  <Link
                    href={inquiryHref}
                    className="inline-flex items-center justify-center rounded-[2px] bg-accent px-7 py-3.5 text-sm font-medium text-[#F6F7F5] transition-colors duration-200 hover:bg-[#235448]"
                  >
                    Gửi yêu cầu thiết kế
                  </Link>
                  <Link
                    href="/#hanh-trinh"
                    className="border-b border-ink/35 pb-0.5 text-sm font-medium text-ink transition-colors duration-200 hover:border-accent hover:text-accent"
                  >
                    Xem các miền đất khác
                  </Link>
                </div>
              </div>
            </div>

            {previousDestination &&
              nextDestination &&
              previousDestination.slug !== nextDestination.slug && (
                <nav
                  aria-label="Hành trình liền kề"
                  className="mt-16 grid gap-6 border-t border-sand pt-8 sm:grid-cols-2"
                >
                  <div>
                    <p className="text-sm text-ink-muted">Hành trình trước</p>
                    <Link
                      href={`/destinations/${previousDestination.slug}`}
                      className="mt-1 inline-block font-display text-2xl font-normal text-ink transition-colors duration-200 hover:text-accent sm:text-3xl"
                    >
                      {previousDestination.name}
                    </Link>
                  </div>

                  <div className="sm:text-right">
                    <p className="text-sm text-ink-muted">Hành trình tiếp theo</p>
                    <Link
                      href={`/destinations/${nextDestination.slug}`}
                      className="mt-1 inline-block font-display text-2xl font-normal text-ink transition-colors duration-200 hover:text-accent sm:text-3xl"
                    >
                      {nextDestination.name}
                    </Link>
                  </div>
                </nav>
              )}
          </div>
        </section>
    </>
  );
}
