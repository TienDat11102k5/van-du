"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { EtherealAtmosphere } from "@/components/ui/EtherealAtmosphere";

interface SeasonChapter {
  id: string;
  season: string;
  months: string;
  title: string;
  description: string;
  place: string;
  atmosphere: string;
  image: string;
  aspect: "portrait" | "landscape";
  slug: string;
}

const SEASON_CHAPTERS: ReadonlyArray<SeasonChapter> = [
  {
    id: "xuan",
    season: "Mùa xuân",
    months: "Tháng 1 đến tháng 3",
    title: "Sương mỏng trên rừng thông Đà Lạt",
    description:
      "Khi phố thị còn ngủ yên dưới lớp mây thấp, ánh nắng đầu ngày len qua từng tán thông cao nguyên, để lại mùi nhựa gỗ ẩm và những con dốc không tiếng còi xe.",
    place: "Cao nguyên Lâm Viên",
    atmosphere: "Gió sớm 14°C, trời trong sau sương",
    image: "/images/dest-dalat.jpg",
    aspect: "portrait",
    slug: "da-lat",
  },
  {
    id: "ha",
    season: "Mùa hạ",
    months: "Tháng 4 đến tháng 7",
    title: "Vịnh ngọc lặng sóng nơi Côn Đảo",
    description:
      "Mặt biển êm như tấm gương ngọc bích nằm tựa lưng vào triền đá hoa cương. Buổi chiều xuống chậm, chỉ còn tiếng sóng vỗ khẽ và ánh hoàng hôn dịu phủ qua mũi đảo xa.",
    place: "Quần đảo Côn Đảo",
    atmosphere: "Biển lặng, nắng muộn nghiêng qua ghềnh đá",
    image: "/images/dest-condao.jpg",
    aspect: "landscape",
    slug: "con-dao",
  },
  {
    id: "thu",
    season: "Mùa thu",
    months: "Tháng 9 đến tháng 10",
    title: "Dòng nước xanh thẫm qua Tràng An",
    description:
      "Một chiếc thuyền nan trôi rất khẽ giữa những vách đá vôi đứng thẳng trong màn sương xanh. Khoảnh khắc mặt nước phẳng lặng in bóng mây là lúc thời gian dường như chậm lại.",
    place: "Tràng An, Ninh Bình",
    atmosphere: "Sương thu là là mặt sông lúc rạng sáng",
    image: "/images/dest-ninhbinh.jpg",
    aspect: "portrait",
    slug: "trang-an-ninh-binh",
  },
  {
    id: "dong",
    season: "Mùa đông",
    months: "Tháng 11 đến tháng 12",
    title: "Biển mây cuộn giữa non đá Hà Giang",
    description:
      "Đứng trên sườn núi đá tai mèo lúc mặt trời vừa nhô khỏi tầng mây bạc, từng thung lũng sâu hiện ra như bức thủy mặc sống động đổi sắc theo từng cơn gió lạnh.",
    place: "Cao nguyên đá Đồng Văn",
    atmosphere: "Không khí se lạnh, mây thấp ngập thung lũng",
    image: "/images/hero-hagiang.jpg",
    aspect: "landscape",
    slug: "ha-giang",
  },
];

export function SeasonalShowcase() {
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (motionQuery.matches) return;

    gsap.registerPlugin(ScrollTrigger);

    let ctx: gsap.Context | null = null;
    let rafId = 0;

    const initAnimations = () => {
      ctx = gsap.context(() => {
        const header = section.querySelector<HTMLElement>("[data-season-header]");
        const headerLine = section.querySelector<HTMLElement>(
          "[data-season-header-line]",
        );

        if (header) {
          const rect = header.getBoundingClientRect();
          if (rect.top >= window.innerHeight * 0.94) {
            gsap.fromTo(
              header.querySelectorAll("[data-season-header-item]"),
              { y: 24, opacity: 0 },
              {
                y: 0,
                opacity: 1,
                duration: 0.85,
                stagger: 0.1,
                ease: "power3.out",
                clearProps: "transform,opacity",
                scrollTrigger: {
                  trigger: header,
                  start: "top 90%",
                  once: true,
                },
              },
            );
          }
        }

        if (headerLine) {
          const rect = headerLine.getBoundingClientRect();
          if (rect.top >= window.innerHeight * 0.94) {
            gsap.fromTo(
              headerLine,
              { scaleX: 0 },
              {
                scaleX: 1,
                duration: 1.0,
                ease: "power2.out",
                transformOrigin: "left center",
                clearProps: "transform",
                scrollTrigger: {
                  trigger: headerLine,
                  start: "top 92%",
                  once: true,
                },
              },
            );
          }
        }

        const chapters = gsap.utils.toArray<HTMLElement>(
          "[data-season-chapter]",
        );

        chapters.forEach((chapter) => {
          const mediaFrame = chapter.querySelector<HTMLElement>(
            "[data-season-frame]",
          );
          const parallaxLayer = chapter.querySelector<HTMLElement>(
            "[data-season-parallax]",
          );
          const divider = chapter.querySelector<HTMLElement>(
            "[data-season-divider]",
          );
          const staggerItems = chapter.querySelectorAll<HTMLElement>(
            "[data-season-stagger]",
          );

          const rect = chapter.getBoundingClientRect();
          const alreadyVisible = rect.top < window.innerHeight * 0.94;

          if (!alreadyVisible) {
            if (mediaFrame) {
              gsap.fromTo(
                mediaFrame,
                { opacity: 0, y: 28 },
                {
                  opacity: 1,
                  y: 0,
                  duration: 0.9,
                  ease: "power3.out",
                  clearProps: "transform,opacity",
                  scrollTrigger: {
                    trigger: chapter,
                    start: "top 88%",
                    once: true,
                  },
                },
              );
            }

            if (divider) {
              gsap.fromTo(
                divider,
                { scaleX: 0 },
                {
                  scaleX: 1,
                  duration: 0.9,
                  ease: "power2.out",
                  transformOrigin: "left center",
                  clearProps: "transform",
                  scrollTrigger: {
                    trigger: chapter,
                    start: "top 88%",
                    once: true,
                  },
                },
              );
            }

            if (staggerItems.length > 0) {
              gsap.fromTo(
                staggerItems,
                { y: 28, opacity: 0 },
                {
                  y: 0,
                  opacity: 1,
                  duration: 0.85,
                  stagger: 0.08,
                  ease: "power3.out",
                  clearProps: "transform,opacity",
                  scrollTrigger: {
                    trigger: chapter,
                    start: "top 88%",
                    once: true,
                  },
                },
              );
            }
          }

          if (mediaFrame && parallaxLayer) {
            gsap.fromTo(
              parallaxLayer,
              { yPercent: -10, scale: 1.18 },
              {
                yPercent: 10,
                scale: 1.18,
                ease: "none",
                scrollTrigger: {
                  trigger: mediaFrame,
                  start: "top bottom",
                  end: "bottom top",
                  scrub: true,
                },
              },
            );
          }
        });
      }, section);

      rafId = window.requestAnimationFrame(() => {
        ScrollTrigger.refresh();
      });
    };

    initAnimations();

    const handleLoad = () => ScrollTrigger.refresh();
    window.addEventListener("load", handleLoad);

    const handleMotionChange = (event: MediaQueryListEvent) => {
      if (event.matches && ctx) {
        ctx.revert();
        ctx = null;
      }
    };

    motionQuery.addEventListener("change", handleMotionChange);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("load", handleLoad);
      motionQuery.removeEventListener("change", handleMotionChange);
      if (ctx) ctx.revert();
    };
  }, []);

  return (
    <section
      id="mua-dep"
      ref={sectionRef}
      aria-labelledby="mua-dep-heading"
      className="relative scroll-mt-20 overflow-clip bg-surface-deep py-28 text-[#F6F7F5] sm:py-36 lg:py-44"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 overflow-clip"
      >
        <div
          className="absolute inset-x-0 top-0 h-[42%]"
          style={{
            background:
              "radial-gradient(ellipse 75% 65% at 50% 0%, rgba(167, 206, 194, 0.09) 0%, rgba(45, 106, 91, 0.06) 45%, transparent 100%)",
          }}
        />
        <div
          className="absolute inset-x-0 bottom-0 h-[46%]"
          style={{
            background:
              "radial-gradient(ellipse 80% 70% at 50% 100%, rgba(45, 106, 91, 0.16) 0%, rgba(167, 206, 194, 0.06) 50%, transparent 100%)",
          }}
        />
        <EtherealAtmosphere variant="forest" />
      </div>

      <div className="relative z-10 mx-auto max-w-[1400px] px-6 sm:px-10 lg:px-14">
        <header data-season-header className="relative pb-14">
          <div className="grid gap-8 lg:grid-cols-12 lg:items-end">
            <div data-season-header-item className="lg:col-span-7">
              <h2
                id="mua-dep-heading"
                className="font-display text-4xl font-normal leading-[1.08] tracking-[-0.02em] text-[#F6F7F5] sm:text-5xl lg:text-[3.75rem]"
              >
                Bốn mùa đi theo ánh sáng
              </h2>
            </div>
            <p
              data-season-header-item
              className="max-w-[44ch] text-[0.975rem] leading-[1.75] text-[#F6F7F5]/72 lg:col-span-4 lg:col-start-9"
            >
              Vân Du không lên lịch theo mùa cao điểm. Chúng tôi dõi theo thời
              điểm sương xuống dịu nhất, nước trong nhất và triền núi yên ắng
              nhất trong năm.
            </p>
          </div>
          <div
            data-season-header-line
            aria-hidden="true"
            className="absolute inset-x-0 bottom-0 h-px bg-white/14"
          />
        </header>

        <div className="flex flex-col divide-y divide-white/10">
          {SEASON_CHAPTERS.map((chapter, index) => {
            const isReversed = index % 2 === 1;
            const isPortrait = chapter.aspect === "portrait";

            const mediaColClass = isPortrait
              ? isReversed
                ? "lg:col-span-5 lg:col-start-8 lg:order-2"
                : "lg:col-span-5 lg:order-1"
              : isReversed
                ? "lg:col-span-7 lg:col-start-6 lg:order-2"
                : "lg:col-span-7 lg:order-1";

            const textColClass = isPortrait
              ? isReversed
                ? "lg:col-span-5 lg:col-start-2 lg:order-1"
                : "lg:col-span-5 lg:col-start-7 lg:order-2"
              : isReversed
                ? "lg:col-span-4 lg:order-1"
                : "lg:col-span-4 lg:col-start-9 lg:order-2";

            const aspectClass = isPortrait ? "aspect-[3/4]" : "aspect-[16/10]";

            return (
              <article
                key={chapter.id}
                data-season-chapter
                className="grid items-center gap-10 py-20 lg:grid-cols-12 lg:gap-8 lg:py-28"
              >
                <div className={mediaColClass}>
                  <Link
                    href={`/destinations/${chapter.slug}`}
                    data-season-frame
                    className="group block overflow-hidden rounded-[2px] bg-[#162724] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent-soft"
                    aria-label={`${chapter.season}: ${chapter.title}`}
                  >
                    <div
                      className={`relative w-full ${aspectClass} overflow-hidden`}
                    >
                      <div
                        data-season-parallax
                        className="absolute inset-[-4%] will-change-transform"
                      >
                        <div className="relative h-full w-full transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] motion-safe:group-hover:scale-[1.04]">
                          <Image
                            src={chapter.image}
                            alt={`${chapter.title} — ${chapter.place}`}
                            fill
                            sizes={
                              isPortrait
                                ? "(max-width: 1024px) 100vw, 42vw"
                                : "(max-width: 1024px) 100vw, 58vw"
                            }
                            className="object-cover"
                          />
                        </div>
                      </div>
                    </div>
                  </Link>
                </div>

                <div className={`${textColClass} space-y-6`}>
                  <div data-season-stagger className="relative pb-3">
                    <div className="flex items-baseline justify-between gap-4 text-sm text-[#F6F7F5]/68">
                      <span>{chapter.season}</span>
                      <span>{chapter.months}</span>
                    </div>
                    <div
                      data-season-divider
                      aria-hidden="true"
                      className="absolute inset-x-0 bottom-0 h-px bg-white/18"
                    />
                  </div>

                  <h3
                    data-season-stagger
                    className="font-display text-3xl font-normal leading-[1.12] tracking-[-0.02em] text-[#F6F7F5] sm:text-4xl lg:text-[2.65rem]"
                  >
                    {chapter.title}
                  </h3>

                  <p
                    data-season-stagger
                    className="max-w-[44ch] text-[0.975rem] leading-[1.78] text-[#F6F7F5]/74"
                  >
                    {chapter.description}
                  </p>

                  <div
                    data-season-stagger
                    className="space-y-1 text-sm text-[#F6F7F5]/60"
                  >
                    <p>{chapter.place}</p>
                    <p>{chapter.atmosphere}</p>
                  </div>

                  <div data-season-stagger className="pt-2">
                    <Link
                      href={`/destinations/${chapter.slug}`}
                      className="relative inline-block border-b border-[#F6F7F5]/35 pb-1 text-sm font-medium text-[#F6F7F5] transition-colors duration-300 after:pointer-events-none after:absolute after:inset-x-0 after:-bottom-px after:h-px after:origin-left after:scale-x-0 after:bg-accent-soft after:transition-transform after:duration-300 after:ease-[cubic-bezier(0.22,1,0.36,1)] hover:text-accent-soft hover:after:scale-x-100 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent-soft"
                    >
                      Đọc về hành trình
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
