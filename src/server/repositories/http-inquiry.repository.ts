import type { InquiryRepository } from '@/server/repositories/inquiry.repository';
import type { ApiResponse, TravelInquiry } from '@/types/domain';

const DEFAULT_TIMEOUT_MS = 5_000;

/**
 * HTTP adapter forwarding inquiry persistence to the Go REST service (`backend-go/`).
 * Activated automatically when `GO_API_BASE_URL` is configured.
 */
export class HttpInquiryRepository implements InquiryRepository {
  private readonly baseUrl: string;

  constructor(baseUrl: string, private readonly timeoutMs = DEFAULT_TIMEOUT_MS) {
    this.baseUrl = baseUrl.replace(/\/+$/, '');
  }

  async findAll(): Promise<TravelInquiry[]> {
    const response = await fetch(`${this.baseUrl}/api/inquiries`, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      cache: 'no-store',
      signal: AbortSignal.timeout(this.timeoutMs),
    });

    const payload = (await response.json()) as ApiResponse<TravelInquiry[]>;
    if (!response.ok || !payload.success || !Array.isArray(payload.data)) {
      throw new Error(
        payload.error ?? `Go API /api/inquiries returned HTTP ${response.status}.`
      );
    }

    return payload.data;
  }

  async findByReferenceCode(referenceCode: string): Promise<TravelInquiry | null> {
    const all = await this.findAll();
    return all.find((item) => item.referenceCode === referenceCode) ?? null;
  }

  async create(inquiry: TravelInquiry): Promise<TravelInquiry> {
    const response = await fetch(`${this.baseUrl}/api/inquiries`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      cache: 'no-store',
      signal: AbortSignal.timeout(this.timeoutMs),
      body: JSON.stringify({
        fullName: inquiry.fullName,
        email: inquiry.email,
        phone: inquiry.phone,
        destinationSlug: inquiry.destinationSlug,
        preferredMonth: inquiry.preferredMonth,
        travelers: inquiry.travelers,
        ...(inquiry.note ? { note: inquiry.note } : {}),
      }),
    });

    const payload = (await response.json()) as ApiResponse<TravelInquiry>;
    if (!response.ok || !payload.success || !payload.data) {
      throw new Error(
        payload.error ?? `Go API POST /api/inquiries returned HTTP ${response.status}.`
      );
    }

    return payload.data;
  }

  async updateStatus(
    id: string,
    status: TravelInquiry['status']
  ): Promise<TravelInquiry | null> {
    const encodedId = encodeURIComponent(id.trim());
    const response = await fetch(`${this.baseUrl}/api/inquiries/${encodedId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      cache: 'no-store',
      signal: AbortSignal.timeout(this.timeoutMs),
      body: JSON.stringify({ status }),
    });

    if (response.status === 404) {
      return null;
    }

    const payload = (await response.json()) as ApiResponse<TravelInquiry>;
    if (!response.ok || !payload.success || !payload.data) {
      throw new Error(
        payload.error ?? `Go API PATCH /api/inquiries/${id} returned HTTP ${response.status}.`
      );
    }

    return payload.data;
  }
}
