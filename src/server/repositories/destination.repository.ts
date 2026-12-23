import { DESTINATIONS_SEED } from '@/server/data/destinations.seed';
import { HttpDestinationRepository } from '@/server/repositories/http-destination.repository';
import type { Destination, DestinationFilter } from '@/types/domain';

/**
 * Contract for destination data access.
 *
 * Swap implementation in `createDestinationRepository()` below to connect
 * Prisma/PostgreSQL or an external Go REST service without touching services
 * or Next.js route handlers.
 */
export interface DestinationRepository {
  findAll(filter?: DestinationFilter): Promise<Destination[]>;
  findBySlug(slug: string): Promise<Destination | null>;
}

function normalizeVietnamese(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();
}

export class InMemoryDestinationRepository implements DestinationRepository {
  constructor(private readonly items: readonly Destination[] = DESTINATIONS_SEED) {}

  async findAll(filter?: DestinationFilter): Promise<Destination[]> {
    const region = filter?.region;
    const difficulty = filter?.difficulty;
    const query = filter?.q ? normalizeVietnamese(filter.q) : '';

    return this.items
      .filter((item) => {
        if (region && item.region !== region) return false;
        if (difficulty && item.difficulty !== difficulty) return false;
        if (query) {
          const searchable = normalizeVietnamese(
            [
              item.name,
              item.province,
              item.regionLabel,
              item.difficultyLabel,
              item.tagline,
              item.summary,
              ...item.highlights,
            ].join(' ')
          );
          if (!searchable.includes(query)) return false;
        }
        return true;
      })
      .map((item) => ({
        ...item,
        highlights: [...item.highlights],
        itinerary: item.itinerary.map((day) => ({ ...day })),
      }));
  }

  async findBySlug(slug: string): Promise<Destination | null> {
    const normalized = slug.trim().toLowerCase();
    const match = this.items.find((item) => item.slug === normalized);
    if (!match) return null;

    return {
      ...match,
      highlights: [...match.highlights],
      itinerary: match.itinerary.map((day) => ({ ...day })),
    };
  }
}

export function createDestinationRepository(): DestinationRepository {
  const goApiBaseUrl = process.env.GO_API_BASE_URL?.trim();
  if (goApiBaseUrl) {
    return new HttpDestinationRepository(goApiBaseUrl);
  }
  return new InMemoryDestinationRepository();
}

export const destinationRepository: DestinationRepository =
  createDestinationRepository();
