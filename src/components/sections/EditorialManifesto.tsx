"use client";

import { useRef } from "react";
import Image from "next/image";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";

const PRINCIPLES = [
  {
    title: "Ít hơn để thấy sâu hơn",
    description:
      "Mỗi hành trình chỉ mở hai đến ba điểm dừng chính, dành trọn ánh sáng đầu ngày và cuối chiều cho từng thung lũng.",
  },
  {
    title: "Đi cùng nhịp mùa địa phương",
    description:
      "Lịch khởi hành nương theo mùa sương, mùa nước đổ và những ngày biển lặng thay vì chạy theo kỳ nghỉ đông đúc.",
  },
  {
    title: "Tôn trọng tĩnh lặng nguyên bản",
    description:
      "Nhóm nhỏ dưới mười hai người, chọn chốn nghỉ nương vào địa hình và giữ nguyên vẹn nhịp sống nơi mình đi qua.",
  },
] as const;

const JOURNAL_METRICS = [
  { value: "5", label: "miền di sản" },
  { value: "Tối đa 12", label: "khách mỗi nhóm" },
  { value: "4 mùa", label: "khảo sát ánh sáng" },
] as const;

const EASE_EXPO = [0.16, 1, 0.3, 1] as const;
const VIEWPORT = { once: true, amount: "some" } as const;

const HEADING_MASK_VARIANTS = {
  hidden: { y: "105%" },
  visible: { y: "0%" },
};

export function EditorialManifesto() {
  const photoFrameRef = useRef<HTMLDivElement>(null);
  const shouldReduceMotion = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: photoFrameRef,
    offset: ["start end", "end start"],
  });

  const photoY = useTransform(scrollYProgress, [0, 1], ["-8%", "8%"]);

  return (
    <section
      id="triet-ly"
      aria-labelledby="manifesto-heading"
      className="relative scroll-mt-20 overflow-hidden border-y border-[#141918]/10 bg-[#E9E6DE]/65 py-20 text-[var(--ink)] lg:py-28"
    >
      {/* Soft top mist glow echoing the Hero valley transition */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-72"
        style={{
          backgroundImage:
            "radial-gradient(ellipse 75% 60% at 50% 0%, rgba(246, 245, 240, 0.85) 0%, rgba(167, 206, 194, 0.16) 46%, rgba(233, 230, 222, 0) 80%)",
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-28 bottom-4 h-[420px] w-[420px] rounded-full"
        style={{
          background:
            "radial-gradient(circle, rgba(167, 206, 194, 0.24) 0%, rgba(167, 206, 194, 0.08) 42%, rgba(233, 230, 222, 0) 72%)",
        }}
      />

      <div className="relative z-10 mx-auto max-w-[1440px] px-6 md:px-12 lg:px-16">
        <div className="grid grid-cols-1 items-start gap-y-12 lg:grid-cols-12 lg:gap-x-12 xl:gap-x-14">
          <div className="lg:col-span-6">
            <motion.div
              initial={shouldReduceMotion ? "visible" : "hidden"}
              whileInView="visible"
              viewport={VIEWPORT}
              className="-mb-[0.12em] overflow-hidden pb-[0.12em]"
            >
              <motion.h2
                id="manifesto-heading"
                variants={HEADING_MASK_VARIANTS}
                transition={
                  shouldReduceMotion
                    ? { duration: 0 }
                    : { duration: 0.85, ease: EASE_EXPO }
                }
                className="max-w-[20ch] font-display text-[clamp(2rem,3.4vw,3.1rem)] leading-[1.15] font-normal tracking-[-0.02em] text-[var(--ink)]"
              >
                Chúng tôi không đếm những điểm đến. Chúng tôi giữ lại nhịp thở của từng buổi sớm.
              </motion.h2>
            </motion.div>

            <figure className="relative mt-8">
              {!shouldReduceMotion ? (
                <div
                  aria-hidden="true"
                  className="animate-mist-drift pointer-events-none absolute -inset-8 -z-10"
                  style={{
                    background:
                      "radial-gradient(ellipse 68% 60% at 48% 48%, rgba(167, 206, 194, 0.28) 0%, rgba(242, 241, 236, 0.22) 44%, rgba(233, 230, 222, 0) 74%)",
                  }}
                />
              ) : null}

              <div
                ref={photoFrameRef}
                className="relative aspect-[16/10] w-full overflow-hidden rounded-[3px] border border-[#141918]/10 bg-[#D8D5CC] shadow-[0_24px_60px_-32px_rgba(15,28,26,0.34)]"
              >
                <motion.div
                  initial={
                    shouldReduceMotion ? false : { opacity: 0, scale: 1.04 }
                  }
                  whileInView={{ opacity: 1, scale: 1 }}
                  viewport={VIEWPORT}
                  transition={
                    shouldReduceMotion
                      ? { duration: 0 }
                      : { duration: 0.85, ease: EASE_EXPO }
                  }
                  className="relative h-full w-full will-change-transform"
                >
                  <motion.div
                    style={
                      shouldReduceMotion
                        ? undefined
                        : { y: photoY, scale: 1.15 }
                    }
                    className="relative h-full w-full will-change-transform"
                  >
                    <Image
                      src="/images/dest-dalat.jpg"
                      alt="Những tầng rừng thông Đà Lạt mờ sương trong ánh sáng sớm"
                      fill
                      sizes="(max-width: 1024px) 100vw, 46vw"
                      className="object-cover object-[50%_58%]"
                    />
                  </motion.div>
                </motion.div>
              </div>

              <motion.figcaption
                initial={shouldReduceMotion ? false : { opacity: 0, y: 10 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={VIEWPORT}
                transition={
                  shouldReduceMotion
                    ? { duration: 0 }
                    : { duration: 0.6, delay: 0.2, ease: EASE_EXPO }
                }
                className="mt-3 text-[0.84rem] leading-[1.5] text-[var(--ink-muted)]"
              >
                Rừng thông Đà Lạt trong sương sớm
              </motion.figcaption>
            </figure>

            <div className="relative mt-8 py-5">
              <motion.span
                aria-hidden="true"
                initial={shouldReduceMotion ? false : { scaleX: 0 }}
                whileInView={{ scaleX: 1 }}
                viewport={VIEWPORT}
                transition={
                  shouldReduceMotion
                    ? { duration: 0 }
                    : { duration: 0.85, ease: EASE_EXPO }
                }
                className="absolute inset-x-0 top-0 h-px origin-left bg-[#141918]/14"
              />

              <dl className="grid grid-cols-3">
                {JOURNAL_METRICS.map((metric, index) => (
                  <motion.div
                    key={metric.label}
                    initial={shouldReduceMotion ? false : { opacity: 0, y: 16 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={VIEWPORT}
                    transition={
                      shouldReduceMotion
                        ? { duration: 0 }
                        : {
                            duration: 0.65,
                            delay: 0.1 + index * 0.09,
                            ease: EASE_EXPO,
                          }
                    }
                    className={`flex flex-col-reverse ${
                      index > 0
                        ? "border-l border-[#141918]/12 pl-4 sm:pl-6"
                        : "pr-3"
                    }`}
                  >
                    <dt className="mt-1 text-[0.78rem] leading-[1.4] text-[var(--ink-muted)] sm:text-[0.84rem]">
                      {metric.label}
                    </dt>
                    <dd className="font-display text-[1.45rem] leading-[1.1] font-medium text-[var(--ink)] lining-nums tabular-nums sm:text-[1.75rem]">
                      {metric.value}
                    </dd>
                  </motion.div>
                ))}
              </dl>

              <motion.span
                aria-hidden="true"
                initial={shouldReduceMotion ? false : { scaleX: 0 }}
                whileInView={{ scaleX: 1 }}
                viewport={VIEWPORT}
                transition={
                  shouldReduceMotion
                    ? { duration: 0 }
                    : { duration: 0.85, delay: 0.12, ease: EASE_EXPO }
                }
                className="absolute inset-x-0 bottom-0 h-px origin-left bg-[#141918]/14"
              />
            </div>
          </div>

          <div className="lg:col-span-6 lg:pt-2">
            <div className="space-y-5 text-[1rem] leading-[1.78] text-[var(--ink-muted)] md:text-[1.03rem]">
              <motion.p
                initial={shouldReduceMotion ? false : { opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={VIEWPORT}
                transition={
                  shouldReduceMotion
                    ? { duration: 0 }
                    : { duration: 0.7, delay: 0.06, ease: EASE_EXPO }
                }
                className="max-w-[58ch]"
              >
                Đi nhanh giúp ta đi qua nhiều nơi, nhưng hiếm khi để lại cảm giác đã thật sự ở đó. Vân Du bắt đầu từ mong muốn giản dị: lùi lại một nhịp để đôi mắt kịp quen với ánh sáng trên đá vôi, mùi nhựa thông sau cơn mưa, hay tiếng mái chèo khẽ rẽ mặt nước sáng sớm.
              </motion.p>
              <motion.p
                initial={shouldReduceMotion ? false : { opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={VIEWPORT}
                transition={
                  shouldReduceMotion
                    ? { duration: 0 }
                    : { duration: 0.7, delay: 0.16, ease: EASE_EXPO }
                }
                className="max-w-[58ch]"
              >
                Mỗi tuyến đường đều được đi thử qua nhiều mùa trước khi mở lại thành một hành trình chậm, đủ linh hoạt để nương theo sức khỏe, sở thích và khoảng lặng riêng của từng người đồng hành.
              </motion.p>
            </div>

            <div className="relative mt-10">
              <motion.span
                aria-hidden="true"
                initial={shouldReduceMotion ? false : { scaleX: 0 }}
                whileInView={{ scaleX: 1 }}
                viewport={VIEWPORT}
                transition={
                  shouldReduceMotion
                    ? { duration: 0 }
                    : { duration: 0.85, ease: EASE_EXPO }
                }
                className="absolute inset-x-0 top-0 h-px origin-left bg-[#141918]/14"
              />

              {PRINCIPLES.map((principle, index) => (
                <motion.div
                  key={principle.title}
                  initial={shouldReduceMotion ? false : { opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={VIEWPORT}
                  transition={
                    shouldReduceMotion
                      ? { duration: 0 }
                      : {
                          duration: 0.7,
                          delay: 0.08 + index * 0.1,
                          ease: EASE_EXPO,
                        }
                  }
                  className="relative py-6"
                >
                  <h3 className="font-display text-[1.45rem] leading-[1.25] font-medium tracking-[-0.01em] text-[var(--ink)]">
                    {principle.title}
                  </h3>
                  <p className="mt-2 max-w-[56ch] text-[0.94rem] leading-[1.68] text-[var(--ink-muted)]">
                    {principle.description}
                  </p>
                  <motion.span
                    aria-hidden="true"
                    initial={shouldReduceMotion ? false : { scaleX: 0 }}
                    whileInView={{ scaleX: 1 }}
                    viewport={VIEWPORT}
                    transition={
                      shouldReduceMotion
                        ? { duration: 0 }
                        : {
                            duration: 0.8,
                            delay: 0.14 + index * 0.1,
                            ease: EASE_EXPO,
                          }
                    }
                    className="absolute inset-x-0 bottom-0 h-px origin-left bg-[#141918]/14"
                  />
                </motion.div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
