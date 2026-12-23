'use client';

import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type FormEvent,
} from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Check, Loader2, Minus, Plus } from 'lucide-react';
import { createInquirySchema } from '@/lib/validations/inquiry';
import type { ApiResponse, Destination, TravelInquiry } from '@/types/domain';

export type InquiryDestinationOption = Pick<
  Destination,
  'slug' | 'name' | 'province' | 'priceFromVnd'
>;

export interface InquiryFormProps {
  destinations: InquiryDestinationOption[];
  defaultDestinationSlug?: string;
}

type FieldKey =
  | 'fullName'
  | 'email'
  | 'phone'
  | 'destinationSlug'
  | 'preferredMonth'
  | 'travelers'
  | 'note';

type FieldErrors = Partial<Record<FieldKey, string>>;

interface ReceiptState {
  inquiry: TravelInquiry;
  destinationLabel: string;
}

const DEFAULT_MONTH = '2027-03';
const MIN_TRAVELERS = 1;
const MAX_TRAVELERS = 12;

const vndFormatter = new Intl.NumberFormat('vi-VN', {
  style: 'currency',
  currency: 'VND',
  maximumFractionDigits: 0,
});

function formatDestinationLabel(destination: InquiryDestinationOption): string {
  const nameLower = destination.name.trim().toLowerCase();
  const provinceLower = destination.province.trim().toLowerCase();
  if (
    !provinceLower ||
    nameLower.includes(provinceLower) ||
    provinceLower.includes(nameLower)
  ) {
    return destination.name;
  }
  return `${destination.name}, ${destination.province}`;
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

function resolveValidSlug(
  destinations: InquiryDestinationOption[],
  candidate?: string | null,
): string {
  if (!destinations.length) {
    return '';
  }
  if (candidate && destinations.some((item) => item.slug === candidate)) {
    return candidate;
  }
  return destinations[0].slug;
}

const FIELD_KEYS = new Set<FieldKey>([
  'fullName',
  'email',
  'phone',
  'destinationSlug',
  'preferredMonth',
  'travelers',
  'note',
]);

function isFieldKey(value: unknown): value is FieldKey {
  return typeof value === 'string' && FIELD_KEYS.has(value as FieldKey);
}

function subscribeLocationSearch(callback: () => void): () => void {
  window.addEventListener('popstate', callback);
  return () => window.removeEventListener('popstate', callback);
}

function getDestinationQuerySnapshot(): string | null {
  return new URLSearchParams(window.location.search).get('destination');
}

function getDestinationQueryServerSnapshot(): string | null {
  return null;
}

const inputBaseClass =
  'w-full bg-transparent px-0 py-3 text-[15px] text-[var(--ink)] placeholder:text-[#636E6A] border-0 border-b border-[#CFC8B9] rounded-none transition-[border-color,box-shadow] duration-200 focus:outline-none focus:border-[var(--accent)] focus:shadow-[0_1px_0_0_var(--accent)] aria-[invalid=true]:border-[#9A3B30] aria-[invalid=true]:focus:shadow-[0_1px_0_0_#9A3B30]';

const labelBaseClass =
  'block text-[13px] font-medium text-[var(--ink-muted)] mb-1';

export function InquiryForm({
  destinations,
  defaultDestinationSlug,
}: InquiryFormProps) {
  const formId = useId();
  const shouldReduceMotion = useReducedMotion();
  const receiptHeadingRef = useRef<HTMLHeadingElement>(null);

  const queryDestinationSlug = useSyncExternalStore(
    subscribeLocationSearch,
    getDestinationQuerySnapshot,
    getDestinationQueryServerSnapshot,
  );

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [userDestinationSlug, setUserDestinationSlug] = useState<string | null>(
    null,
  );
  const [preferredMonth, setPreferredMonth] = useState(DEFAULT_MONTH);
  const [travelers, setTravelers] = useState<number | ''>(2);
  const [note, setNote] = useState('');

  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [receipt, setReceipt] = useState<ReceiptState | null>(null);

  const destinationSlug = useMemo(
    () =>
      resolveValidSlug(
        destinations,
        userDestinationSlug ?? queryDestinationSlug ?? defaultDestinationSlug,
      ),
    [destinations, userDestinationSlug, queryDestinationSlug, defaultDestinationSlug],
  );

  // Move keyboard focus smoothly to confirmation heading after submission
  useEffect(() => {
    if (receipt && receiptHeadingRef.current) {
      receiptHeadingRef.current.focus({ preventScroll: true });
    }
  }, [receipt]);

  const selectedDestination = useMemo(
    () => destinations.find((item) => item.slug === destinationSlug),
    [destinations, destinationSlug],
  );

  const clearFieldError = (field: FieldKey) => {
    setFieldErrors((prev) => {
      if (!prev[field]) {
        return prev;
      }
      const next = { ...prev };
      delete next[field];
      return next;
    });
    if (formError) {
      setFormError(null);
    }
  };

  const handleStepTravelers = (delta: number) => {
    clearFieldError('travelers');
    setTravelers((prev) => {
      const base = prev === '' ? MIN_TRAVELERS : prev;
      return Math.min(MAX_TRAVELERS, Math.max(MIN_TRAVELERS, base + delta));
    });
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting) {
      return;
    }

    setFormError(null);

    const payload = {
      fullName: fullName.trim(),
      email: email.trim(),
      phone: phone.trim(),
      destinationSlug,
      preferredMonth: preferredMonth.trim(),
      travelers: travelers === '' ? 0 : Number(travelers),
      note: note.trim() ? note.trim() : undefined,
    };

    const parsed = createInquirySchema.safeParse(payload);
    if (!parsed.success) {
      const nextErrors: FieldErrors = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0];
        if (isFieldKey(key) && !nextErrors[key]) {
          nextErrors[key] = issue.message;
        }
      }
      setFieldErrors(nextErrors);
      setFormError('Vui lòng kiểm tra lại các thông tin còn thiếu hoặc chưa hợp lệ.');
      const firstInvalid = parsed.error.issues.find((issue) =>
        isFieldKey(issue.path[0]),
      );
      if (firstInvalid && isFieldKey(firstInvalid.path[0])) {
        document.getElementById(`${formId}-${firstInvalid.path[0]}`)?.focus();
      }
      return;
    }

    setFieldErrors({});
    setIsSubmitting(true);

    try {
      const response = await fetch('/api/inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(parsed.data),
      });

      let body: ApiResponse<TravelInquiry> | null = null;
      try {
        body = (await response.json()) as ApiResponse<TravelInquiry>;
      } catch {
        body = null;
      }

      if (!response.ok || !body?.success || !body.data) {
        if (body?.fieldErrors) {
          const serverErrors: FieldErrors = {};
          for (const [key, messages] of Object.entries(body.fieldErrors)) {
            if (isFieldKey(key) && Array.isArray(messages) && messages[0]) {
              serverErrors[key] = messages[0];
            }
          }
          setFieldErrors(serverErrors);
        }

        if (response.status === 404) {
          setFieldErrors((prev) => ({
            ...prev,
            destinationSlug:
              body?.error ?? 'Điểm đến đã chọn không còn trong danh sách.',
          }));
        }

        setFormError(
          body?.error ??
            'Không thể gửi yêu cầu lúc này. Vui lòng thử lại sau ít phút.',
        );
        return;
      }

      const matchedDestination = destinations.find(
        (item) => item.slug === body.data!.destinationSlug,
      );

      setReceipt({
        inquiry: body.data,
        destinationLabel: matchedDestination
          ? formatDestinationLabel(matchedDestination)
          : body.data.destinationSlug,
      });
    } catch {
      setFormError(
        'Kết nối đang bị gián đoạn. Vui lòng kiểm tra đường truyền và thử gửi lại.',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReset = () => {
    setReceipt(null);
    setFullName('');
    setEmail('');
    setPhone('');
    setPreferredMonth(DEFAULT_MONTH);
    setTravelers(2);
    setNote('');
    setFieldErrors({});
    setFormError(null);
  };

  const transition = shouldReduceMotion
    ? { duration: 0 }
    : { duration: 0.35, ease: [0.22, 1, 0.36, 1] as const };

  const fieldId = (name: FieldKey) => `${formId}-${name}`;
  const errorId = (name: FieldKey) => `${formId}-${name}-error`;

  return (
    <AnimatePresence mode="wait" initial={false}>
      {receipt ? (
        <motion.div
          key="inquiry-receipt"
          initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
          transition={transition}
          className="border-t border-[var(--accent)] pt-8"
          aria-live="polite"
        >
          <div className="flex items-start gap-4 mb-8">
            <span
              className="mt-1 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--accent-soft)] text-[var(--accent)]"
              aria-hidden="true"
            >
              <Check className="h-4 w-4" strokeWidth={2} />
            </span>
            <div>
              <h3
                ref={receiptHeadingRef}
                tabIndex={-1}
                className="font-display text-3xl md:text-4xl font-medium leading-[1.15] text-[var(--ink)] focus:outline-none"
              >
                Đã ghi nhận yêu cầu của bạn
              </h3>
              <p className="mt-2.5 text-[15px] leading-relaxed text-[var(--ink-muted)] max-w-[52ch]">
                Chuyên viên thiết kế của Vân Du sẽ liên hệ qua email hoặc điện
                thoại trong vòng 24 giờ làm việc để cùng hoàn thiện bản thảo đầu
                tiên.
              </p>
            </div>
          </div>

          <dl className="divide-y divide-[#DDD7C9] border-y border-[#DDD7C9]">
            <div className="flex flex-wrap items-baseline justify-between gap-2 py-4">
              <dt className="text-[13px] text-[var(--ink-muted)]">
                Mã tham chiếu
              </dt>
              <dd className="text-[15px] font-semibold tracking-[0.04em] text-[var(--surface-deep)] tabular-nums">
                {receipt.inquiry.referenceCode}
              </dd>
            </div>
            <div className="flex flex-wrap items-baseline justify-between gap-2 py-4">
              <dt className="text-[13px] text-[var(--ink-muted)]">
                Điểm đến quan tâm
              </dt>
              <dd className="font-display text-xl font-medium text-[var(--ink)]">
                {receipt.destinationLabel}
              </dd>
            </div>
            <div className="flex flex-wrap items-baseline justify-between gap-2 py-4">
              <dt className="text-[13px] text-[var(--ink-muted)]">
                Tháng dự kiến
              </dt>
              <dd className="text-[15px] text-[var(--ink)] tabular-nums">
                {formatPreferredMonth(receipt.inquiry.preferredMonth)}
              </dd>
            </div>
            <div className="flex flex-wrap items-baseline justify-between gap-2 py-4">
              <dt className="text-[13px] text-[var(--ink-muted)]">
                Số người đồng hành
              </dt>
              <dd className="text-[15px] text-[var(--ink)] tabular-nums">
                {receipt.inquiry.travelers} người
              </dd>
            </div>
            <div className="flex flex-wrap items-baseline justify-between gap-2 py-4">
              <dt className="text-[13px] text-[var(--ink-muted)]">
                Email nhận đề xuất
              </dt>
              <dd className="text-[15px] text-[var(--ink)]">
                {receipt.inquiry.email}
              </dd>
            </div>
          </dl>

          <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
            <motion.button
              type="button"
              onClick={handleReset}
              whileHover={shouldReduceMotion ? undefined : { y: -1 }}
              whileTap={shouldReduceMotion ? undefined : { scale: 0.96 }}
              transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
              className="border-b border-[var(--ink)] pb-1 text-[14px] font-medium text-[var(--ink)] transition-colors duration-200 hover:border-[var(--accent)] hover:text-[var(--accent)]"
            >
              Gửi thêm yêu cầu khác
            </motion.button>
          </div>
        </motion.div>
      ) : (
        <motion.form
          key="inquiry-form"
          initial={shouldReduceMotion ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
          transition={transition}
          onSubmit={handleSubmit}
          noValidate
          className="space-y-8"
        >
          {/* Full name */}
          <div>
            <label htmlFor={fieldId('fullName')} className={labelBaseClass}>
              Họ và tên
            </label>
            <input
              id={fieldId('fullName')}
              name="fullName"
              type="text"
              autoComplete="name"
              required
              value={fullName}
              onChange={(e) => {
                setFullName(e.target.value);
                clearFieldError('fullName');
              }}
              placeholder="Nguyễn Minh Anh"
              aria-invalid={Boolean(fieldErrors.fullName)}
              aria-describedby={
                fieldErrors.fullName ? errorId('fullName') : undefined
              }
              className={inputBaseClass}
            />
            {fieldErrors.fullName && (
              <p
                id={errorId('fullName')}
                role="alert"
                className="mt-2 text-[13px] text-[#9A3B30]"
              >
                {fieldErrors.fullName}
              </p>
            )}
          </div>

          {/* Email & Phone */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-8">
            <div>
              <label htmlFor={fieldId('email')} className={labelBaseClass}>
                Email
              </label>
              <input
                id={fieldId('email')}
                name="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  clearFieldError('email');
                }}
                placeholder="minhanh@example.vn"
                aria-invalid={Boolean(fieldErrors.email)}
                aria-describedby={
                  fieldErrors.email ? errorId('email') : undefined
                }
                className={inputBaseClass}
              />
              {fieldErrors.email && (
                <p
                  id={errorId('email')}
                  role="alert"
                  className="mt-2 text-[13px] text-[#9A3B30]"
                >
                  {fieldErrors.email}
                </p>
              )}
            </div>

            <div>
              <label htmlFor={fieldId('phone')} className={labelBaseClass}>
                Số điện thoại
              </label>
              <input
                id={fieldId('phone')}
                name="phone"
                type="tel"
                autoComplete="tel"
                required
                value={phone}
                onChange={(e) => {
                  setPhone(e.target.value);
                  clearFieldError('phone');
                }}
                placeholder="0901 234 567"
                aria-invalid={Boolean(fieldErrors.phone)}
                aria-describedby={
                  fieldErrors.phone ? errorId('phone') : undefined
                }
                className={`${inputBaseClass} tabular-nums`}
              />
              {fieldErrors.phone && (
                <p
                  id={errorId('phone')}
                  role="alert"
                  className="mt-2 text-[13px] text-[#9A3B30]"
                >
                  {fieldErrors.phone}
                </p>
              )}
            </div>
          </div>

          {/* Destination */}
          <div>
            <label
              htmlFor={fieldId('destinationSlug')}
              className={labelBaseClass}
            >
              Điểm đến quan tâm
            </label>
            <select
              id={fieldId('destinationSlug')}
              name="destinationSlug"
              required
              value={destinationSlug}
              onChange={(e) => {
                setUserDestinationSlug(e.target.value);
                clearFieldError('destinationSlug');
              }}
              aria-invalid={Boolean(fieldErrors.destinationSlug)}
              aria-describedby={
                fieldErrors.destinationSlug
                  ? errorId('destinationSlug')
                  : selectedDestination
                    ? `${formId}-destination-hint`
                    : undefined
              }
              className={`${inputBaseClass} bg-transparent cursor-pointer`}
            >
              {destinations.length === 0 ? (
                <option value="">Đang cập nhật điểm đến</option>
              ) : (
                destinations.map((destination) => (
                  <option key={destination.slug} value={destination.slug}>
                    {formatDestinationLabel(destination)}
                  </option>
                ))
              )}
            </select>
            {fieldErrors.destinationSlug ? (
              <p
                id={errorId('destinationSlug')}
                role="alert"
                className="mt-2 text-[13px] text-[#9A3B30]"
              >
                {fieldErrors.destinationSlug}
              </p>
            ) : selectedDestination ? (
              <p
                id={`${formId}-destination-hint`}
                className="mt-2 text-[13px] text-[var(--ink-muted)] tabular-nums"
              >
                Mức khởi điểm tham khảo từ{' '}
                {vndFormatter.format(selectedDestination.priceFromVnd)} mỗi
                khách.
              </p>
            ) : null}
          </div>

          {/* Preferred month & Travelers */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-8">
            <div>
              <label
                htmlFor={fieldId('preferredMonth')}
                className={labelBaseClass}
              >
                Tháng dự kiến
              </label>
              <input
                id={fieldId('preferredMonth')}
                name="preferredMonth"
                type="month"
                required
                value={preferredMonth}
                onChange={(e) => {
                  setPreferredMonth(e.target.value);
                  clearFieldError('preferredMonth');
                }}
                aria-invalid={Boolean(fieldErrors.preferredMonth)}
                aria-describedby={
                  fieldErrors.preferredMonth
                    ? errorId('preferredMonth')
                    : undefined
                }
                className={`${inputBaseClass} tabular-nums`}
              />
              {fieldErrors.preferredMonth && (
                <p
                  id={errorId('preferredMonth')}
                  role="alert"
                  className="mt-2 text-[13px] text-[#9A3B30]"
                >
                  {fieldErrors.preferredMonth}
                </p>
              )}
            </div>

            <div>
              <label htmlFor={fieldId('travelers')} className={labelBaseClass}>
                Số người đồng hành
              </label>
              <div className="flex items-center justify-between border-b border-[#CFC8B9] py-[7px] transition-colors duration-200 focus-within:border-[var(--accent)] focus-within:shadow-[0_1px_0_0_var(--accent)]">
                <motion.button
                  type="button"
                  onClick={() => handleStepTravelers(-1)}
                  disabled={(travelers === '' ? MIN_TRAVELERS : travelers) <= MIN_TRAVELERS}
                  aria-label="Giảm số người"
                  whileHover={
                    shouldReduceMotion ||
                    (travelers === '' ? MIN_TRAVELERS : travelers) <= MIN_TRAVELERS
                      ? undefined
                      : { y: -1 }
                  }
                  whileTap={
                    shouldReduceMotion ||
                    (travelers === '' ? MIN_TRAVELERS : travelers) <= MIN_TRAVELERS
                      ? undefined
                      : { scale: 0.96 }
                  }
                  transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[var(--ink)] transition-colors hover:bg-[var(--accent-soft)] disabled:opacity-35 disabled:hover:bg-transparent"
                >
                  <Minus className="h-3.5 w-3.5" strokeWidth={1.75} />
                </motion.button>

                <input
                  id={fieldId('travelers')}
                  name="travelers"
                  type="number"
                  min={MIN_TRAVELERS}
                  max={MAX_TRAVELERS}
                  step={1}
                  inputMode="numeric"
                  required
                  value={travelers}
                  onChange={(e) => {
                    clearFieldError('travelers');
                    const raw = e.target.value;
                    if (raw === '') {
                      setTravelers('');
                      return;
                    }
                    const parsedNumber = Number.parseInt(raw, 10);
                    if (!Number.isNaN(parsedNumber)) {
                      setTravelers(parsedNumber);
                    }
                  }}
                  onBlur={() => {
                    if (travelers === '') {
                      setTravelers(MIN_TRAVELERS);
                      return;
                    }
                    setTravelers(
                      Math.min(MAX_TRAVELERS, Math.max(MIN_TRAVELERS, travelers)),
                    );
                  }}
                  aria-invalid={Boolean(fieldErrors.travelers)}
                  aria-describedby={
                    fieldErrors.travelers ? errorId('travelers') : undefined
                  }
                  className="w-16 bg-transparent text-center text-[15px] font-medium text-[var(--ink)] tabular-nums focus:outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                />

                <motion.button
                  type="button"
                  onClick={() => handleStepTravelers(1)}
                  disabled={(travelers === '' ? MIN_TRAVELERS : travelers) >= MAX_TRAVELERS}
                  aria-label="Tăng số người"
                  whileHover={
                    shouldReduceMotion ||
                    (travelers === '' ? MIN_TRAVELERS : travelers) >= MAX_TRAVELERS
                      ? undefined
                      : { y: -1 }
                  }
                  whileTap={
                    shouldReduceMotion ||
                    (travelers === '' ? MIN_TRAVELERS : travelers) >= MAX_TRAVELERS
                      ? undefined
                      : { scale: 0.96 }
                  }
                  transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[var(--ink)] transition-colors hover:bg-[var(--accent-soft)] disabled:opacity-35 disabled:hover:bg-transparent"
                >
                  <Plus className="h-3.5 w-3.5" strokeWidth={1.75} />
                </motion.button>
              </div>
              {fieldErrors.travelers && (
                <p
                  id={errorId('travelers')}
                  role="alert"
                  className="mt-2 text-[13px] text-[#9A3B30]"
                >
                  {fieldErrors.travelers}
                </p>
              )}
            </div>
          </div>

          {/* Optional note */}
          <div>
            <label htmlFor={fieldId('note')} className={labelBaseClass}>
              Ghi chú thêm (không bắt buộc)
            </label>
            <textarea
              id={fieldId('note')}
              name="note"
              rows={3}
              maxLength={600}
              value={note}
              onChange={(e) => {
                setNote(e.target.value);
                clearFieldError('note');
              }}
              placeholder="Nhịp đi mong muốn, sở thích lưu trú, hoặc dịp đặc biệt của chuyến đi"
              aria-invalid={Boolean(fieldErrors.note)}
              aria-describedby={fieldErrors.note ? errorId('note') : undefined}
              className={`${inputBaseClass} resize-y min-h-[84px]`}
            />
            {fieldErrors.note && (
              <p
                id={errorId('note')}
                role="alert"
                className="mt-2 text-[13px] text-[#9A3B30]"
              >
                {fieldErrors.note}
              </p>
            )}
          </div>

          {/* Form-level error feedback */}
          {formError && (
            <div
              role="alert"
              className="border-l-2 border-[#9A3B30] pl-4 py-1 text-[14px] leading-relaxed text-[#7F2E25]"
            >
              {formError}
            </div>
          )}

          {/* Submit */}
          <div className="pt-2 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <motion.button
              type="submit"
              disabled={isSubmitting || destinations.length === 0}
              whileHover={
                shouldReduceMotion || isSubmitting || destinations.length === 0
                  ? undefined
                  : { y: -1 }
              }
              whileTap={
                shouldReduceMotion || isSubmitting || destinations.length === 0
                  ? undefined
                  : { scale: 0.96 }
              }
              transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
              className="inline-flex items-center justify-center gap-2.5 bg-[var(--surface-deep)] px-8 py-3.5 text-[14px] font-medium text-[#F6F7F5] transition-colors duration-200 hover:bg-[var(--accent)] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting && (
                <Loader2
                  className="h-4 w-4 motion-safe:animate-spin"
                  strokeWidth={1.8}
                  aria-hidden="true"
                />
              )}
              <span>
                {isSubmitting ? 'Đang gửi yêu cầu...' : 'Gửi yêu cầu thiết kế'}
              </span>
            </motion.button>

            <p className="text-[13px] text-[var(--ink-muted)]">
              Chưa cần đặt cọc khi gửi yêu cầu.
            </p>
          </div>
        </motion.form>
      )}
    </AnimatePresence>
  );
}
