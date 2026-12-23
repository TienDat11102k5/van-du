"use client";

import { useRef } from "react";
import Image from "next/image";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { EtherealAtmosphere } from "@/components/ui/EtherealAtmosphere";
import { AmbientSoundToggle } from "@/components/ui/AmbientSoundToggle";

const EASE_EXPO = [0.16, 1, 0.3, 1] as const;

export function HeroSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const shouldReduceMotion = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start start", "end start"],
  });

  const bgY = useTransform(scrollYProgress, [0, 1], ["0%", "22%"]);
  const bgScale = useTransform(scrollYProgress, [0, 1], [1.0, 1.12]);
  const fgY = useTransform(scrollYProgress, [0, 0.85], [0, -44]);
  const fgOpacity = useTransform(scrollYProgress, [0, 0.85], [1, 0.15]);

  return (
    <section
      ref={sectionRef}
      aria-label="Giới thiệu Vân Du"
      className="relative min-h-[100svh] w-full overflow-hidden bg-[var(--surface-deep)] text-[#F6F7F5]"
    >
      {/* Scroll-linked parallax layer (separate from CSS Ken Burns transform) */}
      <motion.div
        style={shouldReduceMotion ? undefined : { y: bgY, scale: bgScale }}
        className="pointer-events-none absolute inset-0 will-change-transform"
      >
        <div
          className={
            shouldReduceMotion
              ? "relative h-full w-full"
              : "animate-ken-burns relative h-full w-full"
          }
        >
          <Image
            src="/images/hero-hagiang.jpg"
            alt="Bình minh trên những dãy núi đá vôi mờ sương ở Đồng Văn, Hà Giang"
            fill
            priority
            sizes="100vw"
            className="object-cover object-[50%_38%]"
          />
        </div>
      </motion.div>

      {/* Ambient drifting dawn & valley mist */}
      {!shouldReduceMotion ? (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-[2]">
          <div
            className="animate-mist-drift pointer-events-none absolute -inset-[10%]"
            style={{
              backgroundImage:
                "radial-gradient(ellipse 58% 46% at 72% 24%, rgba(244, 234, 208, 0.34) 0%, rgba(244, 234, 208, 0.12) 42%, rgba(244, 234, 208, 0) 74%)",
            }}
          />
          <div
            className="animate-mist-drift pointer-events-none absolute -inset-[10%]"
            style={{
              animationDelay: "-9s",
              animationDirection: "alternate-reverse",
              backgroundImage:
                "radial-gradient(ellipse 68% 42% at 38% 66%, rgba(212, 228, 223, 0.30) 0%, rgba(212, 228, 223, 0.10) 46%, rgba(212, 228, 223, 0) 76%)",
            }}
          />
        </div>
      ) : null}

      {/* Volumetric sunbeams, billowing cloud-sea ribbons & interactive luminous motes */}
      <div className="pointer-events-none absolute inset-0 z-[4]">
        <EtherealAtmosphere variant="hero" />
      </div>

      {/* Calibrated slate-cedar readability scrim preserving luminous sky & cloud-sea */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[4]"
        style={{
          backgroundImage: [
            "linear-gradient(to bottom, rgba(15, 28, 26, 0.54) 0%, rgba(15, 28, 26, 0.18) 18%, rgba(15, 28, 26, 0) 36%)",
            "radial-gradient(ellipse 76% 62% at 18% 82%, rgba(15, 28, 26, 0.72) 0%, rgba(15, 28, 26, 0.34) 44%, rgba(15, 28, 26, 0) 76%)",
            "radial-gradient(ellipse 46% 36% at 88% 78%, rgba(15, 28, 26, 0.50) 0%, rgba(15, 28, 26, 0) 76%)",
          ].join(", "),
        }}
      />

      {/* Soft feathered mist-bridge blending Hero into Manifesto's warm limestone tint */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 z-[5] h-28 bg-gradient-to-t from-[#E9E6DE]/90 via-[#E9E6DE]/28 to-transparent"
      />

      <motion.div
        style={
          shouldReduceMotion ? undefined : { y: fgY, opacity: fgOpacity }
        }
        className="relative z-10 mx-auto flex min-h-[100svh] max-w-[1440px] flex-col justify-end px-6 pt-24 pb-20 will-change-transform md:px-12 md:pb-24 lg:px-16 lg:pb-24"
      >
        <div className="grid grid-cols-1 items-end gap-8 lg:grid-cols-12">
          <div className="lg:col-span-9">
            <h1 className="font-display text-[clamp(2.75rem,6.4vw,5.6rem)] leading-[1.06] font-normal tracking-[-0.025em] text-[#F6F7F5]">
              <span className="-mb-[0.06em] block overflow-hidden pb-[0.06em]">
                <motion.span
                  className="block"
                  initial={shouldReduceMotion ? false : { y: "110%" }}
                  animate={{ y: "0%" }}
                  transition={
                    shouldReduceMotion
                      ? { duration: 0 }
                      : { duration: 0.95, ease: EASE_EXPO }
                  }
                >
                  Những miền đất
                </motion.span>
              </span>
              <span className="-mb-[0.14em] block overflow-hidden pb-[0.14em]">
                <motion.span
                  className="block"
                  initial={shouldReduceMotion ? false : { y: "110%" }}
                  animate={{ y: "0%" }}
                  transition={
                    shouldReduceMotion
                      ? { duration: 0 }
                      : { duration: 0.95, delay: 0.12, ease: EASE_EXPO }
                  }
                >
                  chậm nhịp
                </motion.span>
              </span>
            </h1>

            <motion.p
              initial={shouldReduceMotion ? false : { opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={
                shouldReduceMotion
                  ? { duration: 0 }
                  : { duration: 0.7, delay: 0.24, ease: EASE_EXPO }
              }
              className="mt-4 max-w-[46ch] text-[1rem] leading-[1.62] font-normal text-[#F6F7F5]/95 md:text-[1.08rem]"
            >
              Dừng lại giữa sương sớm, đủ lâu để nghe núi rừng thở.
            </motion.p>

            <motion.div
              initial={shouldReduceMotion ? false : { opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={
                shouldReduceMotion
                  ? { duration: 0 }
                  : { duration: 0.7, delay: 0.36, ease: EASE_EXPO }
              }
              className="mt-7 flex flex-wrap items-center gap-x-8 gap-y-4"
            >
              <motion.a
                href="#hanh-trinh"
                whileHover={
                  shouldReduceMotion ? undefined : { y: -2, scale: 1.02 }
                }
                whileTap={shouldReduceMotion ? undefined : { scale: 0.98 }}
                transition={{ duration: 0.25, ease: EASE_EXPO }}
                className="inline-flex items-center justify-center rounded-[2px] bg-[#F6F7F5] px-6 py-3 text-[0.92rem] font-medium text-[#0F1C1A] transition-colors duration-300 hover:bg-[var(--accent-soft)]"
              >
                Khám phá miền đất
              </motion.a>
              <motion.a
                href="#len-lich-trinh"
                whileHover={shouldReduceMotion ? undefined : { y: -2 }}
                whileTap={shouldReduceMotion ? undefined : { scale: 0.98 }}
                transition={{ duration: 0.25, ease: EASE_EXPO }}
                className="inline-block border-b border-[#F6F7F5]/80 pb-1 text-[0.94rem] font-medium text-[#F6F7F5] transition-colors duration-300 hover:border-white hover:text-white"
              >
                Thiết kế chuyến đi
              </motion.a>
            </motion.div>
          </div>

          <motion.div
            initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={
              shouldReduceMotion
                ? { duration: 0 }
                : { duration: 0.75, delay: 0.42, ease: EASE_EXPO }
            }
            className="flex flex-wrap items-end justify-between gap-5 lg:col-span-3 lg:flex-col lg:items-end lg:gap-5"
          >
            <AmbientSoundToggle />

            <div className="flex items-end gap-5 lg:flex-col lg:items-end lg:gap-4">
              <div className="text-left lg:text-right">
                <p className="text-[0.875rem] leading-[1.45] font-normal text-[#F6F7F5]">
                  Đồng Văn, Hà Giang
                </p>
                <p className="mt-0.5 text-[0.8125rem] leading-[1.45] text-[#F6F7F5]/85 tabular-nums">
                  Độ cao 1.450 m
                </p>
              </div>

              <a
                href="#triet-ly"
                aria-label="Cuộn xuống phần triết lý hành trình"
                className="group inline-flex flex-col items-center p-1"
              >
                <span className="relative block h-10 w-px overflow-hidden bg-[#F6F7F5]/35">
                  {shouldReduceMotion ? (
                    <span className="absolute inset-x-0 top-0 h-1/2 bg-[#F6F7F5]/85" />
                  ) : (
                    <motion.span
                      aria-hidden="true"
                      className="absolute inset-x-0 top-0 h-1/2 bg-[#F6F7F5]"
                      animate={{ y: ["-100%", "200%"] }}
                      transition={{
                        duration: 2.6,
                        repeat: Infinity,
                        ease: [0.45, 0, 0.55, 1],
                      }}
                    />
                  )}
                </span>
              </a>
            </div>
          </motion.div>
        </div>
      </motion.div>
    </section>
  );
}
