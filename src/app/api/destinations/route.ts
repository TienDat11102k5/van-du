import { unstable_rethrow } from 'next/navigation';
import { NextRequest, NextResponse } from 'next/server';
import { destinationService } from '@/server/services/destination.service';
import {
  DIFFICULTY_LABELS,
  REGION_LABELS,
  type ApiResponse,
  type Destination,
  type DestinationFilter,
  type Difficulty,
  type Region,
} from '@/types/domain';

function isRegion(value: string): value is Region {
  return value in REGION_LABELS;
}

function isDifficulty(value: string): value is Difficulty {
  return value in DIFFICULTY_LABELS;
}

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const regionParam = searchParams.get('region')?.trim() || undefined;
    const difficultyParam = searchParams.get('difficulty')?.trim() || undefined;
    const q = searchParams.get('q')?.trim() || undefined;

    const filter: DestinationFilter = {};

    if (regionParam) {
      if (!isRegion(regionParam)) {
        const errorPayload: ApiResponse<never> = {
          success: false,
          error: 'Tham số vùng miền không hợp lệ.',
          fieldErrors: {
            region: [
              `Giá trị hợp lệ: ${Object.keys(REGION_LABELS).join(', ')}.`,
            ],
          },
        };
        return NextResponse.json(errorPayload, { status: 400 });
      }
      filter.region = regionParam;
    }

    if (difficultyParam) {
      if (!isDifficulty(difficultyParam)) {
        const errorPayload: ApiResponse<never> = {
          success: false,
          error: 'Tham số nhịp độ hành trình không hợp lệ.',
          fieldErrors: {
            difficulty: [
              `Giá trị hợp lệ: ${Object.keys(DIFFICULTY_LABELS).join(', ')}.`,
            ],
          },
        };
        return NextResponse.json(errorPayload, { status: 400 });
      }
      filter.difficulty = difficultyParam;
    }

    if (q) {
      filter.q = q;
    }

    const destinations = await destinationService.list(filter);

    const payload: ApiResponse<Destination[]> = {
      success: true,
      data: destinations,
      meta: {
        total: destinations.length,
        filters: filter,
      },
    };

    return NextResponse.json(payload, { status: 200 });
  } catch (error) {
    unstable_rethrow(error);
    console.error('[GET /api/destinations]', error);
    const errorPayload: ApiResponse<never> = {
      success: false,
      error: 'Không thể tải danh sách điểm đến lúc này.',
    };
    return NextResponse.json(errorPayload, { status: 500 });
  }
}
