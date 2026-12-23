'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Check, RefreshCw } from 'lucide-react';
import type { ApiResponse, Destination, TravelInquiry } from '@/types/domain';

type InquiryStatus = TravelInquiry['status'];
type StatusFilter = 'all' | InquiryStatus;

interface HealthMeta {
  backend?: string;
  storage?: string;
}

interface NoticeState {
  tone: 'success' | 'error';
  message: string;
}

const STATUS_OPTIONS: { value: InquiryStatus; label: string }[] = [
  { value: 'new', label: 'Mới tiếp nhận' },
  { value: 'reviewing', label: 'Đang tư vấn' },
  { value: 'confirmed', label: 'Đã xác nhận' },
];

const STATUS_LABELS: Record<InquiryStatus, string> = {
  new: 'Mới tiếp nhận',
  reviewing: 'Đang tư vấn',
  confirmed: 'Đã xác nhận',
};

const FILTER_TABS: { value: StatusFilter; label: string }[] = [
  { value: 'all', label: 'Tất cả' },
  { value: 'new', label: 'Mới tiếp nhận' },
  { value: 'reviewing', label: 'Đang tư vấn' },
  { value: 'confirmed', label: 'Đã xác nhận' },
];

const STATUS_DOT_CLASSES: Record<InquiryStatus, string> = {
  new: 'bg-[#7A8480]',
  reviewing: 'bg-[#9A7A3B]',
  confirmed: 'bg-[var(--accent)]',
};

const STATUS_SELECT_CLASSES: Record<InquiryStatus, string> = {
  new: 'border-[#CFC8B9] bg-[#EAE6DC]/75 text-[#2F3735]',
  reviewing: 'border-[#D4C3A1] bg-[#EFE6D4]/80 text-[#5C461B]',
  confirmed: 'border-[#B4CFC5] bg-[var(--accent-soft)]/80 text-[#1E4D41]',
};

const dateTimeFormatter = new Intl.DateTimeFormat('vi-VN', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

function formatCreatedAt(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }
  return dateTimeFormatter.format(date);
}

function formatPreferredMonth(value: string): string {
  const match = /^(\d{4})-(\d{2})$/.exec(value.trim());
  if (!match) {
    return value;
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  if (!Number.isFinite(year) || month < 1 || month > 12) {
    return value;
  }
  return `Tháng ${month}, ${year}`;
}

function formatSlugFallback(slug: string): string {
  return slug
    .split('-')
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

function formatBackendLabel(healthMeta: HealthMeta | null): string {
  if (!healthMeta?.backend) {
    return 'Next.js In-Memory';
  }
  const normalized = healthMeta.backend.toLowerCase();
  if (normalized.includes('go')) {
    return 'Go API';
  }
  return 'Next.js In-Memory';
}

function sortByNewest(items: TravelInquiry[]): TravelInquiry[] {
  return [...items].sort((a, b) => {
    const timeA = Date.parse(a.createdAt);
    const timeB = Date.parse(b.createdAt);
    if (Number.isNaN(timeA) || Number.isNaN(timeB)) {
      return 0;
    }
    return timeB - timeA;
  });
}

function DashboardSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-live="polite"
      className="divide-y divide-[#DBD5C7] border-y border-[#DBD5C7]"
    >
      <span className="sr-only">Đang tải danh sách yêu cầu</span>
      {[0, 1, 2].map((index) => (
        <div
          key={index}
          className="grid gap-5 py-7 md:grid-cols-12 md:items-center"
        >
          <div className="space-y-2 md:col-span-2">
            <div className="h-4 w-28 rounded-[2px] bg-[#E3DFD4]" />
            <div className="h-3.5 w-24 rounded-[2px] bg-[#E9E6DE]" />
          </div>
          <div className="space-y-2 md:col-span-3">
            <div className="h-5 w-40 rounded-[2px] bg-[#E3DFD4]" />
            <div className="h-3.5 w-48 rounded-[2px] bg-[#E9E6DE]" />
          </div>
          <div className="space-y-2 md:col-span-3">
            <div className="h-4 w-36 rounded-[2px] bg-[#E3DFD4]" />
            <div className="h-3.5 w-28 rounded-[2px] bg-[#E9E6DE]" />
          </div>
          <div className="space-y-2 md:col-span-2">
            <div className="h-4 w-20 rounded-[2px] bg-[#E9E6DE]" />
          </div>
          <div className="md:col-span-2 md:flex md:justify-end">
            <div className="h-9 w-36 rounded-[2px] bg-[#E3DFD4]" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function InquiryDashboard() {
  const shouldReduceMotion = useReducedMotion();
  const noticeTimerRef = useRef<number | null>(null);

  const [inquiries, setInquiries] = useState<TravelInquiry[]>([]);
  const [destinationMap, setDestinationMap] = useState<Record<string, string>>(
    {},
  );
  const [healthMeta, setHealthMeta] = useState<HealthMeta | null>(null);
  const [activeFilter, setActiveFilter] = useState<StatusFilter>('all');

  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [updatingIds, setUpdatingIds] = useState<Record<string, boolean>>({});
  const [notice, setNotice] = useState<NoticeState | null>(null);

  const showNotice = useCallback((nextNotice: NoticeState) => {
    setNotice(nextNotice);
    if (noticeTimerRef.current !== null) {
      window.clearTimeout(noticeTimerRef.current);
    }
    noticeTimerRef.current = window.setTimeout(() => {
      setNotice(null);
      noticeTimerRef.current = null;
    }, 4500);
  }, []);

  useEffect(() => {
    return () => {
      if (noticeTimerRef.current !== null) {
        window.clearTimeout(noticeTimerRef.current);
      }
    };
  }, []);

  const fetchSnapshot = useCallback(async () => {
    const [inquiriesRes, healthRes, destinationsRes] = await Promise.allSettled([
      fetch('/api/inquiries', { cache: 'no-store' }),
      fetch('/api/health', { cache: 'no-store' }),
      fetch('/api/destinations', { cache: 'no-store' }),
    ]);

    if (inquiriesRes.status !== 'fulfilled') {
      throw new Error(
        'Không thể kết nối tới máy chủ để tải danh sách yêu cầu.',
      );
    }

    const response = inquiriesRes.value;
    let payload: ApiResponse<TravelInquiry[]> | null = null;
    try {
      payload = (await response.json()) as ApiResponse<TravelInquiry[]>;
    } catch {
      payload = null;
    }

    if (!response.ok || !payload?.success || !Array.isArray(payload.data)) {
      throw new Error(
        payload?.error ?? 'Không thể tải danh sách yêu cầu lúc này.',
      );
    }

    let nextHealthMeta: HealthMeta | null = null;
    if (healthRes.status === 'fulfilled' && healthRes.value.ok) {
      try {
        const healthBody = (await healthRes.value.json()) as ApiResponse<
          Record<string, unknown>
        >;
        if (healthBody?.meta) {
          nextHealthMeta = {
            backend:
              typeof healthBody.meta.backend === 'string'
                ? healthBody.meta.backend
                : undefined,
            storage:
              typeof healthBody.meta.storage === 'string'
                ? healthBody.meta.storage
                : undefined,
          };
        }
      } catch {
        nextHealthMeta = null;
      }
    }

    const nextDestinationMap: Record<string, string> = {};
    if (destinationsRes.status === 'fulfilled' && destinationsRes.value.ok) {
      try {
        const destBody = (await destinationsRes.value.json()) as ApiResponse<
          Destination[]
        >;
        if (Array.isArray(destBody?.data)) {
          for (const item of destBody.data) {
            nextDestinationMap[item.slug] = item.name;
          }
        }
      } catch {
        // Fallback formatter handles missing destination names gracefully.
      }
    }

    return {
      inquiries: sortByNewest(payload.data),
      healthMeta: nextHealthMeta,
      destinationMap: nextDestinationMap,
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function loadInitial() {
      try {
        const snapshot = await fetchSnapshot();
        if (cancelled) return;
        setInquiries(snapshot.inquiries);
        setHealthMeta(snapshot.healthMeta);
        setDestinationMap(snapshot.destinationMap);
        setLoadError(null);
      } catch (error) {
        if (cancelled) return;
        setLoadError(
          error instanceof Error
            ? error.message
            : 'Đã xảy ra lỗi khi tải dữ liệu.',
        );
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    void loadInitial();

    return () => {
      cancelled = true;
    };
  }, [fetchSnapshot]);

  const handleRefresh = async () => {
    if (isRefreshing) return;
    setIsRefreshing(true);
    setLoadError(null);

    try {
      const snapshot = await fetchSnapshot();
      setInquiries(snapshot.inquiries);
      setHealthMeta(snapshot.healthMeta);
      setDestinationMap(snapshot.destinationMap);
      showNotice({ tone: 'success', message: 'Đã cập nhật dữ liệu mới nhất.' });
    } catch (error) {
      setLoadError(
        error instanceof Error
          ? error.message
          : 'Không thể làm mới danh sách yêu cầu.',
      );
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleStatusChange = async (
    inquiry: TravelInquiry,
    nextStatus: InquiryStatus,
  ) => {
    if (nextStatus === inquiry.status || updatingIds[inquiry.id]) {
      return;
    }

    const previousStatus = inquiry.status;

    // Optimistic update
    setUpdatingIds((prev) => ({ ...prev, [inquiry.id]: true }));
    setInquiries((prev) =>
      prev.map((item) =>
        item.id === inquiry.id ? { ...item, status: nextStatus } : item,
      ),
    );

    try {
      const response = await fetch(
        `/api/inquiries/${encodeURIComponent(inquiry.id)}`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status: nextStatus }),
        },
      );

      let payload: ApiResponse<TravelInquiry> | null = null;
      try {
        payload = (await response.json()) as ApiResponse<TravelInquiry>;
      } catch {
        payload = null;
      }

      if (!response.ok || !payload?.success || !payload.data) {
        throw new Error(
          payload?.error ??
            `Không thể cập nhật trạng thái cho mã ${inquiry.referenceCode}.`,
        );
      }

      const updated = payload.data;
      setInquiries((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item)),
      );
      showNotice({
        tone: 'success',
        message: `Đã chuyển mã ${inquiry.referenceCode} sang "${STATUS_LABELS[updated.status]}".`,
      });
    } catch (error) {
      // Roll back optimistic state
      setInquiries((prev) =>
        prev.map((item) =>
          item.id === inquiry.id ? { ...item, status: previousStatus } : item,
        ),
      );
      showNotice({
        tone: 'error',
        message:
          error instanceof Error
            ? error.message
            : 'Không thể lưu trạng thái mới. Vui lòng thử lại.',
      });
    } finally {
      setUpdatingIds((prev) => {
        const next = { ...prev };
        delete next[inquiry.id];
        return next;
      });
    }
  };

  const counts = useMemo(() => {
    let newCount = 0;
    let reviewingCount = 0;
    let confirmedCount = 0;
    for (const item of inquiries) {
      if (item.status === 'new') newCount += 1;
      else if (item.status === 'reviewing') reviewingCount += 1;
      else if (item.status === 'confirmed') confirmedCount += 1;
    }
    return {
      all: inquiries.length,
      new: newCount,
      reviewing: reviewingCount,
      confirmed: confirmedCount,
    };
  }, [inquiries]);

  const filteredInquiries = useMemo(() => {
    if (activeFilter === 'all') {
      return inquiries;
    }
    return inquiries.filter((item) => item.status === activeFilter);
  }, [inquiries, activeFilter]);

  const backendLabel = formatBackendLabel(healthMeta);
  const isGoBackend = backendLabel === 'Go API';

  const summaryItems = [
    { label: 'Tổng yêu cầu', value: counts.all },
    { label: 'Mới tiếp nhận', value: counts.new },
    { label: 'Đã xác nhận', value: counts.confirmed },
  ];

  const transition = shouldReduceMotion
    ? { duration: 0 }
    : { duration: 0.28, ease: [0.22, 1, 0.36, 1] as const };

  return (
    <section
      aria-labelledby="admin-inquiries-heading"
      className="bg-canvas text-ink"
    >
      <div className="mx-auto max-w-[1440px] px-6 py-14 sm:px-10 md:px-12 lg:px-16 lg:py-20">
        {/* Header */}
        <header className="flex flex-col gap-6 border-b border-[#DBD5C7] pb-10 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <h1
              id="admin-inquiries-heading"
              className="font-display text-4xl font-normal leading-[1.08] tracking-[-0.02em] text-ink sm:text-5xl lg:text-[3.5rem]"
            >
              Quản lý yêu cầu
            </h1>
            <p className="mt-3 max-w-[54ch] text-[15px] leading-[1.7] text-ink-muted">
              Theo dõi các đề nghị thiết kế hành trình riêng và cập nhật tiến độ
              tư vấn theo thời gian thực.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3.5">
            <span
              className="inline-flex items-center gap-2 rounded-[2px] border border-[#D4CEC0] bg-[var(--surface-tint)]/80 px-3.5 py-2 text-[13px] text-ink"
              title={
                healthMeta?.storage
                  ? `Lưu trữ: ${healthMeta.storage}`
                  : 'Trạng thái dịch vụ hiện tại'
              }
            >
              <span
                aria-hidden="true"
                className={`h-2 w-2 rounded-full ${
                  isGoBackend ? 'bg-[var(--accent)]' : 'bg-[#7A8480]'
                }`}
              />
              <span>{backendLabel}</span>
            </span>

            <motion.button
              type="button"
              onClick={handleRefresh}
              disabled={isRefreshing || isLoading}
              whileHover={
                shouldReduceMotion || isRefreshing || isLoading
                  ? undefined
                  : { y: -1 }
              }
              whileTap={
                shouldReduceMotion || isRefreshing || isLoading
                  ? undefined
                  : { scale: 0.97 }
              }
              transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
              className="inline-flex items-center gap-2 rounded-[2px] border border-[#CFC8B9] bg-transparent px-4 py-2 text-[13.5px] font-medium text-ink transition-colors duration-200 hover:border-accent hover:text-accent disabled:cursor-not-allowed disabled:opacity-50"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${
                  isRefreshing ? 'motion-safe:animate-spin' : ''
                }`}
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <span>{isRefreshing ? 'Đang tải...' : 'Làm mới'}</span>
            </motion.button>
          </div>
        </header>

        {/* Summary ledger */}
        <dl className="grid grid-cols-1 divide-y divide-[#DBD5C7] border-b border-[#DBD5C7] sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          {summaryItems.map((item) => (
            <div
              key={item.label}
              className="py-6 sm:px-8 sm:first:pl-0 sm:last:pr-0"
            >
              <dt className="text-[13.5px] text-ink-muted">{item.label}</dt>
              <dd className="mt-1.5 font-display text-4xl font-medium leading-none text-ink lining-nums tabular-nums sm:text-[2.75rem]">
                {isLoading ? '—' : item.value}
              </dd>
            </div>
          ))}
        </dl>

        {/* Filter tabs & feedback */}
        <div className="mt-8 flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div
            role="tablist"
            aria-label="Lọc yêu cầu theo trạng thái"
            className="flex flex-wrap items-center gap-2"
          >
            {FILTER_TABS.map((tab) => {
              const isActive = activeFilter === tab.value;
              const count = counts[tab.value];
              return (
                <button
                  key={tab.value}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveFilter(tab.value)}
                  className={`relative inline-flex items-center gap-2 rounded-full px-4 py-2 text-[13.5px] font-medium transition-colors duration-200 ${
                    isActive ? 'text-[#F6F7F5]' : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="adminStatusPill"
                      transition={
                        shouldReduceMotion
                          ? { duration: 0 }
                          : { type: 'spring', stiffness: 420, damping: 34 }
                      }
                      aria-hidden="true"
                      className="absolute inset-0 rounded-full bg-[var(--surface-deep)]"
                    />
                  )}
                  <span className="relative z-10">{tab.label}</span>
                  <span
                    className={`relative z-10 text-[12px] lining-nums tabular-nums ${
                      isActive ? 'text-[#DCE7E3]' : 'text-ink-muted/80'
                    }`}
                  >
                    {isLoading ? '0' : count}
                  </span>
                </button>
              );
            })}
          </div>

          <AnimatePresence mode="wait">
            {notice && (
              <motion.div
                key={notice.message}
                initial={shouldReduceMotion ? false : { opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
                transition={transition}
                role={notice.tone === 'error' ? 'alert' : 'status'}
                aria-live="polite"
                className={`inline-flex items-center gap-2 border-l-2 pl-3.5 py-1 text-[13.5px] ${
                  notice.tone === 'error'
                    ? 'border-[#9A3B30] text-[#7F2E25]'
                    : 'border-[var(--accent)] text-[#1E4D41]'
                }`}
              >
                {notice.tone === 'success' && (
                  <Check
                    className="h-3.5 w-3.5 shrink-0"
                    strokeWidth={2}
                    aria-hidden="true"
                  />
                )}
                <span>{notice.message}</span>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Load error */}
        {loadError && (
          <div
            role="alert"
            className="mt-6 border-l-2 border-[#9A3B30] bg-[#F5ECEA]/70 px-5 py-4 text-[14px] text-[#7F2E25]"
          >
            {loadError}
          </div>
        )}

        {/* Content */}
        <div className="mt-8">
          {isLoading ? (
            <DashboardSkeleton />
          ) : inquiries.length === 0 ? (
            <div className="border-y border-[#DBD5C7] bg-[var(--surface-tint)]/45 px-6 py-16 text-center">
              <h2 className="font-display text-3xl font-normal text-ink sm:text-4xl">
                Chưa có yêu cầu nào
              </h2>
              <p className="mx-auto mt-3 max-w-[46ch] text-[15px] leading-relaxed text-ink-muted">
                Khi khách gửi đề nghị thiết kế hành trình từ trang chủ, toàn bộ
                thông tin sẽ xuất hiện tại đây để theo dõi và cập nhật trạng
                thái.
              </p>
              <div className="mt-7">
                <Link
                  href="/#len-lich-trinh"
                  className="inline-flex items-center justify-center rounded-[2px] bg-[var(--surface-deep)] px-7 py-3 text-[14px] font-medium text-[#F6F7F5] transition-colors duration-200 hover:bg-accent"
                >
                  Tạo yêu cầu thử
                </Link>
              </div>
            </div>
          ) : filteredInquiries.length === 0 ? (
            <div className="border-y border-[#DBD5C7] bg-[var(--surface-tint)]/35 px-6 py-14 text-center">
              <p className="font-display text-2xl font-normal text-ink">
                Không có yêu cầu nào ở trạng thái này
              </p>
              <button
                type="button"
                onClick={() => setActiveFilter('all')}
                className="mt-4 border-b border-ink/40 pb-0.5 text-[14px] font-medium text-ink transition-colors hover:border-accent hover:text-accent"
              >
                Xem tất cả yêu cầu
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto border-y border-[#DBD5C7]">
              <table className="w-full min-w-[920px] border-collapse text-left">
                <thead className="border-b border-[#DBD5C7] bg-[var(--surface-tint)]/55">
                  <tr className="text-[13px] font-medium text-ink-muted">
                    <th scope="col" className="py-3.5 pl-4 pr-4">
                      Mã tham chiếu
                    </th>
                    <th scope="col" className="py-3.5 pr-5">
                      Khách hàng
                    </th>
                    <th scope="col" className="py-3.5 pr-5">
                      Hành trình dự kiến
                    </th>
                    <th scope="col" className="py-3.5 pr-5">
                      Ghi chú
                    </th>
                    <th scope="col" className="py-3.5 pr-5">
                      Thời gian gửi
                    </th>
                    <th scope="col" className="py-3.5 pl-2 pr-4 text-right">
                      Trạng thái
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DBD5C7]">
                  <AnimatePresence initial={false}>
                    {filteredInquiries.map((inquiry) => {
                      const destinationLabel =
                        destinationMap[inquiry.destinationSlug] ??
                        formatSlugFallback(inquiry.destinationSlug);
                      const isRowUpdating = Boolean(updatingIds[inquiry.id]);

                      return (
                        <motion.tr
                          key={inquiry.id}
                          layout={!shouldReduceMotion}
                          initial={shouldReduceMotion ? false : { opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0 }}
                          transition={transition}
                          className="align-top transition-colors duration-150 hover:bg-[var(--surface-tint)]/35"
                        >
                          <td className="py-5 pl-4 pr-4 whitespace-nowrap">
                            <span className="text-[13.5px] font-semibold tracking-[0.03em] text-[var(--surface-deep)] lining-nums tabular-nums">
                              {inquiry.referenceCode}
                            </span>
                            <div className="mt-2 flex items-center gap-1.5 text-[12px] text-ink-muted">
                              <span
                                aria-hidden="true"
                                className={`h-1.5 w-1.5 rounded-full ${STATUS_DOT_CLASSES[inquiry.status]}`}
                              />
                              <span>{STATUS_LABELS[inquiry.status]}</span>
                            </div>
                          </td>

                          <td className="py-5 pr-5">
                            <p className="font-display text-[20px] font-medium leading-tight text-ink">
                              {inquiry.fullName}
                            </p>
                            <p className="mt-1 text-[13px] text-ink-muted">
                              {inquiry.email}
                            </p>
                            <p className="mt-0.5 text-[13px] text-ink-muted lining-nums tabular-nums">
                              {inquiry.phone}
                            </p>
                          </td>

                          <td className="py-5 pr-5 whitespace-nowrap">
                            <p className="text-[14.5px] font-medium text-ink">
                              {destinationLabel}
                            </p>
                            <p className="mt-1 text-[13px] text-ink-muted lining-nums tabular-nums">
                              {formatPreferredMonth(inquiry.preferredMonth)}
                            </p>
                            <p className="mt-0.5 text-[13px] text-ink-muted lining-nums tabular-nums">
                              {inquiry.travelers} người đồng hành
                            </p>
                          </td>

                          <td className="max-w-[260px] py-5 pr-5">
                            {inquiry.note ? (
                              <p className="text-[13.5px] leading-relaxed text-ink/85">
                                {inquiry.note}
                              </p>
                            ) : (
                              <span className="text-[13px] text-ink-muted/70">
                                Không có ghi chú
                              </span>
                            )}
                          </td>

                          <td className="py-5 pr-5 whitespace-nowrap text-[13px] text-ink-muted lining-nums tabular-nums">
                            {formatCreatedAt(inquiry.createdAt)}
                          </td>

                          <td className="py-5 pl-2 pr-4 text-right whitespace-nowrap">
                            <label
                              htmlFor={`status-${inquiry.id}`}
                              className="sr-only"
                            >
                              Trạng thái của mã {inquiry.referenceCode}
                            </label>
                            <select
                              id={`status-${inquiry.id}`}
                              value={inquiry.status}
                              disabled={isRowUpdating}
                              onChange={(event) => {
                                const nextStatus = event.target
                                  .value as InquiryStatus;
                                void handleStatusChange(inquiry, nextStatus);
                              }}
                              aria-busy={isRowUpdating}
                              className={`cursor-pointer rounded-[2px] border px-3 py-2 text-[13px] font-medium transition-colors duration-200 disabled:cursor-wait disabled:opacity-60 ${STATUS_SELECT_CLASSES[inquiry.status]}`}
                            >
                              {STATUS_OPTIONS.map((option) => (
                                <option key={option.value} value={option.value}>
                                  {option.label}
                                </option>
                              ))}
                            </select>
                          </td>
                        </motion.tr>
                      );
                    })}
                  </AnimatePresence>
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
