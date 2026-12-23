import { HttpInquiryRepository } from '@/server/repositories/http-inquiry.repository';
import type { TravelInquiry } from '@/types/domain';

/**
 * Contract for travel inquiry persistence.
 *
 * Swap implementation in `createInquiryRepository()` below to connect
 * Prisma/PostgreSQL or an external Go REST service without changing services
 * or API route handlers.
 */
export interface InquiryRepository {
  findAll(): Promise<TravelInquiry[]>;
  findByReferenceCode(referenceCode: string): Promise<TravelInquiry | null>;
  create(inquiry: TravelInquiry): Promise<TravelInquiry>;
  updateStatus(
    id: string,
    status: TravelInquiry['status']
  ): Promise<TravelInquiry | null>;
}

const globalForInquiries = globalThis as typeof globalThis & {
  __vanDuInquiryStore?: TravelInquiry[];
};

function getInquiryStore(): TravelInquiry[] {
  if (!globalForInquiries.__vanDuInquiryStore) {
    globalForInquiries.__vanDuInquiryStore = [];
  }
  return globalForInquiries.__vanDuInquiryStore;
}

export class InMemoryInquiryRepository implements InquiryRepository {
  async findAll(): Promise<TravelInquiry[]> {
    return getInquiryStore()
      .map((item) => ({ ...item }))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async findByReferenceCode(referenceCode: string): Promise<TravelInquiry | null> {
    const match = getInquiryStore().find(
      (item) => item.referenceCode === referenceCode
    );
    return match ? { ...match } : null;
  }

  async create(inquiry: TravelInquiry): Promise<TravelInquiry> {
    const record: TravelInquiry = { ...inquiry };
    getInquiryStore().push(record);
    return { ...record };
  }

  async updateStatus(
    id: string,
    status: TravelInquiry['status']
  ): Promise<TravelInquiry | null> {
    const target = getInquiryStore().find((item) => item.id === id);
    if (!target) return null;
    target.status = status;
    return { ...target };
  }
}

export function createInquiryRepository(): InquiryRepository {
  const goApiBaseUrl = process.env.GO_API_BASE_URL?.trim();
  if (goApiBaseUrl) {
    return new HttpInquiryRepository(goApiBaseUrl);
  }
  return new InMemoryInquiryRepository();
}

export const inquiryRepository: InquiryRepository = createInquiryRepository();
