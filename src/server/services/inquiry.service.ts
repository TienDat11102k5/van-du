import { randomBytes, randomUUID } from 'node:crypto';
import type { CreateInquiryInput } from '@/lib/validations/inquiry';
import {
  destinationRepository,
  type DestinationRepository,
} from '@/server/repositories/destination.repository';
import {
  inquiryRepository,
  type InquiryRepository,
} from '@/server/repositories/inquiry.repository';
import type { TravelInquiry } from '@/types/domain';

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export class DestinationNotFoundError extends Error {
  readonly statusCode = 404;

  constructor(slug: string) {
    super(`Không tìm thấy điểm đến với mã "${slug}".`);
    this.name = 'DestinationNotFoundError';
  }
}

export class InquiryNotFoundError extends Error {
  readonly statusCode = 404;

  constructor(id: string) {
    super(`Không tìm thấy yêu cầu với mã định danh "${id}".`);
    this.name = 'InquiryNotFoundError';
  }
}

function generateReferenceCode(year: number): string {
  const bytes = randomBytes(4);
  let suffix = '';
  for (let i = 0; i < 4; i += 1) {
    suffix += CODE_ALPHABET[bytes[i] % CODE_ALPHABET.length];
  }
  return `VD-${year}-${suffix}`;
}

export class InquiryService {
  constructor(
    private readonly inquiries: InquiryRepository,
    private readonly destinations: DestinationRepository
  ) {}

  async list(): Promise<TravelInquiry[]> {
    return this.inquiries.findAll();
  }

  async create(input: CreateInquiryInput): Promise<TravelInquiry> {
    const destination = await this.destinations.findBySlug(input.destinationSlug);
    if (!destination) {
      throw new DestinationNotFoundError(input.destinationSlug);
    }

    const year = new Date().getFullYear();
    let referenceCode = generateReferenceCode(year);
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const existing = await this.inquiries.findByReferenceCode(referenceCode);
      if (!existing) break;
      referenceCode = generateReferenceCode(year);
    }

    const inquiry: TravelInquiry = {
      id: randomUUID(),
      referenceCode,
      fullName: input.fullName,
      email: input.email,
      phone: input.phone,
      destinationSlug: destination.slug,
      preferredMonth: input.preferredMonth,
      travelers: input.travelers,
      ...(input.note ? { note: input.note } : {}),
      status: 'new',
      createdAt: new Date().toISOString(),
    };

    return this.inquiries.create(inquiry);
  }

  async updateStatus(
    id: string,
    status: TravelInquiry['status']
  ): Promise<TravelInquiry> {
    const trimmedId = id.trim();
    if (!trimmedId) {
      throw new InquiryNotFoundError(id);
    }
    const updated = await this.inquiries.updateStatus(trimmedId, status);
    if (!updated) {
      throw new InquiryNotFoundError(trimmedId);
    }
    return updated;
  }
}

export const inquiryService = new InquiryService(
  inquiryRepository,
  destinationRepository
);
