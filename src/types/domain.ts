export type Region = 'tay-bac' | 'mien-trung' | 'cao-nguyen' | 'bien-dao';
export type Difficulty = 'thu-thai' | 'vua-suc' | 'kham-pha';

export const REGION_LABELS: Record<Region, string> = {
  'tay-bac': 'Bắc Bộ & Vùng Cao',
  'mien-trung': 'Miền Trung',
  'cao-nguyen': 'Cao Nguyên',
  'bien-dao': 'Biển Đảo',
};

export const DIFFICULTY_LABELS: Record<Difficulty, string> = {
  'thu-thai': 'Thư thái',
  'vua-suc': 'Vừa sức',
  'kham-pha': 'Khám phá',
};

export interface ItineraryDay {
  day: number;
  title: string;
  summary: string;
  highlight: string;
}

export interface Destination {
  slug: string;
  name: string;
  province: string;
  region: Region;
  regionLabel: string;
  difficulty: Difficulty;
  difficultyLabel: string;
  image: string; // exact /images/*.jpg path
  imageAspect: 'landscape' | 'portrait';
  coordinates: string;
  elevation: string;
  bestSeason: string;
  durationDays: number;
  priceFromVnd: number;
  tagline: string;
  summary: string;
  editorialNote: string;
  highlights: string[];
  itinerary: ItineraryDay[];
}

export interface DestinationFilter {
  region?: Region;
  difficulty?: Difficulty;
  q?: string;
}

export interface TravelInquiry {
  id: string;
  referenceCode: string; // e.g. "VD-2026-AB12"
  fullName: string;
  email: string;
  phone: string;
  destinationSlug: string;
  preferredMonth: string;
  travelers: number;
  note?: string;
  status: 'new' | 'reviewing' | 'confirmed';
  createdAt: string;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  fieldErrors?: Record<string, string[]>;
  meta?: Record<string, unknown>;
}
