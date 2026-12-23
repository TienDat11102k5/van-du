'use client';

import { motion, useReducedMotion } from 'framer-motion';
import { Clock, Compass, MapPin } from 'lucide-react';
import {
  InquiryForm,
  type InquiryDestinationOption,
} from '@/components/ui/InquiryForm';

export interface JourneyPlannerSectionProps {
  destinations: InquiryDestinationOption[];
  defaultDestinationSlug?: string;
}

const plannerNotes = [
  {
    icon: Clock,
    title: 'Phản hồi trong 24 giờ',
    detail:
      'Bản phác thảo lộ trình và dự trù chi phí được gửi riêng sau một cuộc trò chuyện ngắn.',
  },
  {
    icon: Compass,
    title: 'Theo mùa và nhịp nghỉ riêng',
    detail:
      'Mỗi chặng đi được căn theo ánh sáng đẹp nhất, mật độ vắng người và thể lực từng nhóm.',
  },
  {
    icon: MapPin,
    title: 'Khởi hành linh hoạt từ 1 đến 12 khách',
    detail:
      'Không ghép đoàn cố định, có thể điều chỉnh số đêm hoặc nơi lưu trú bất kỳ lúc nào.',
  },
] as const;

const revealEase = [0.22, 1, 0.36, 1] as const;
const viewportConfig = { once: true, amount: 0.12 } as const;

export function JourneyPlannerSection({
  destinations,
  defaultDestinationSlug,
}: JourneyPlannerSectionProps) {
  const shouldReduceMotion = useReducedMotion();

  const revealInitial = shouldReduceMotion ? false : { opacity: 0, y: 26 };
  const revealAnimate = { opacity: 1, y: 0 };

  return (
    <section
      id="len-lich-trinh"
      aria-labelledby="journey-planner-heading"
      className="relative bg-[#EFECE4]/55 border-t border-[var(--sand)] text-[var(--ink)]"
    >
      <div className="mx-auto max-w-7xl px-6 py-24 md:px-10 md:py-32 lg:px-12">
        <div className="grid grid-cols-1 gap-16 lg:grid-cols-12 lg:gap-12 items-start">
          {/* Left editorial narrative column */}
          <div className="lg:col-span-5 lg:sticky lg:top-28">
            <motion.div
              initial={revealInitial}
              whileInView={revealAnimate}
              viewport={viewportConfig}
              transition={
                shouldReduceMotion
                  ? { duration: 0 }
                  : { duration: 0.7, ease: revealEase }
              }
            >
              <h2
                id="journey-planner-heading"
                className="font-display text-[42px] leading-[1.08] font-medium text-[var(--ink)] md:text-[52px] lg:text-[56px]"
              >
                Lên lịch trình riêng
              </h2>

              <p className="mt-6 max-w-[44ch] text-[15px] leading-[1.75] text-[var(--ink-muted)] md:text-[16px]">
                Hãy kể về vùng đất bạn muốn dừng lại lâu hơn, khoảng thời gian
                dự kiến và nhịp đi bạn mong muốn. Vân Du không bán gói rập khuôn
                mà cùng bạn dựng từng ngày từ khí hậu, cung đường và sự tĩnh
                lặng.
              </p>
            </motion.div>

            <ul className="mt-10">
              {plannerNotes.map((item, index) => {
                const Icon = item.icon;
                return (
                  <motion.li
                    key={item.title}
                    initial={revealInitial}
                    whileInView={revealAnimate}
                    viewport={viewportConfig}
                    transition={
                      shouldReduceMotion
                        ? { duration: 0 }
                        : {
                            duration: 0.6,
                            delay: 0.1 + index * 0.09,
                            ease: revealEase,
                          }
                    }
                    className="relative flex items-start gap-3.5 py-5"
                  >
                    <motion.span
                      aria-hidden="true"
                      initial={shouldReduceMotion ? false : { scaleX: 0 }}
                      whileInView={{ scaleX: 1 }}
                      viewport={viewportConfig}
                      transition={
                        shouldReduceMotion
                          ? { duration: 0 }
                          : {
                              duration: 0.7,
                              delay: 0.08 + index * 0.09,
                              ease: revealEase,
                            }
                      }
                      className="absolute inset-x-0 top-0 h-px origin-left bg-[#DDD7C9]"
                    />
                    <Icon
                      className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)]"
                      strokeWidth={1.6}
                      aria-hidden="true"
                    />
                    <div>
                      <p className="text-[14px] font-medium text-[var(--ink)]">
                        {item.title}
                      </p>
                      <p className="mt-1 text-[13.5px] leading-relaxed text-[var(--ink-muted)]">
                        {item.detail}
                      </p>
                    </div>
                  </motion.li>
                );
              })}
            </ul>
          </div>

          {/* Right calm stationery form column */}
          <motion.div
            initial={revealInitial}
            whileInView={revealAnimate}
            viewport={viewportConfig}
            transition={
              shouldReduceMotion
                ? { duration: 0 }
                : { duration: 0.75, delay: 0.12, ease: revealEase }
            }
            className="lg:col-span-6 lg:col-start-7"
          >
            <InquiryForm
              destinations={destinations}
              defaultDestinationSlug={defaultDestinationSlug}
            />
          </motion.div>
        </div>
      </div>
    </section>
  );
}
