import {
  destinationRepository,
  type DestinationRepository,
} from '@/server/repositories/destination.repository';
import type { Destination, DestinationFilter } from '@/types/domain';

export class DestinationService {
  constructor(private readonly repository: DestinationRepository) {}

  async list(filter?: DestinationFilter): Promise<Destination[]> {
    return this.repository.findAll(filter);
  }

  async getBySlug(slug: string): Promise<Destination | null> {
    if (!slug.trim()) return null;
    return this.repository.findBySlug(slug);
  }
}

export const destinationService = new DestinationService(destinationRepository);
