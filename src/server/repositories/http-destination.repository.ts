import type { DestinationRepository } from '@/server/repositories/destination.repository';
import type { ApiResponse, Destination, DestinationFilter } from '@/types/domain';

const DEFAULT_TIMEOUT_MS = 5_000;

/**
 * HTTP adapter forwarding destination queries to the Go REST service (`backend-go/`).
 * Activated automatically when `GO_API_BASE_URL` is configured.
 */
export class HttpDestinationRepository implements DestinationRepository {
  private readonly baseUrl: string;

  constructor(baseUrl: string, private readonly timeoutMs = DEFAULT_TIMEOUT_MS) {
    this.baseUrl = baseUrl.replace(/\/+$/, '');
  }

  async findAll(filter?: DestinationFilter): Promise<Destination[]> {
    const params = new URLSearchParams();
    if (filter?.region) params.set('region', filter.region);
    if (filter?.difficulty) params.set('difficulty', filter.difficulty);
    if (filter?.q) params.set('q', filter.q);

    const queryString = params.toString();
    const url = `${this.baseUrl}/api/destinations${queryString ? `?${queryString}` : ''}`;

    const response = await fetch(url, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      cache: 'no-store',
      signal: AbortSignal.timeout(this.timeoutMs),
    });

    const payload = (await response.json()) as ApiResponse<Destination[]>;
    if (!response.ok || !payload.success || !Array.isArray(payload.data)) {
      throw new Error(
        payload.error ?? `Go API /api/destinations returned HTTP ${response.status}.`
      );
    }

    return payload.data;
  }

  async findBySlug(slug: string): Promise<Destination | null> {
    const encodedSlug = encodeURIComponent(slug.trim());
    const url = `${this.baseUrl}/api/destinations/${encodedSlug}`;

    const response = await fetch(url, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      cache: 'no-store',
      signal: AbortSignal.timeout(this.timeoutMs),
    });

    if (response.status === 404) {
      return null;
    }

    const payload = (await response.json()) as ApiResponse<Destination>;
    if (!response.ok || !payload.success || !payload.data) {
      throw new Error(
        payload.error ?? `Go API /api/destinations/${slug} returned HTTP ${response.status}.`
      );
    }

    return payload.data;
  }
}
