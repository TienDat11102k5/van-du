import { NextResponse } from 'next/server';
import { destinationService } from '@/server/services/destination.service';
import type { ApiResponse, Destination } from '@/types/domain';

interface RouteContext {
  params: Promise<{ slug: string }>;
}

export async function GET(_request: Request, context: RouteContext) {
  try {
    const { slug } = await context.params;
    const destination = await destinationService.getBySlug(slug);

    if (!destination) {
      const notFoundPayload: ApiResponse<never> = {
        success: false,
        error: `Không tìm thấy điểm đến "${slug}".`,
      };
      return NextResponse.json(notFoundPayload, { status: 404 });
    }

    const payload: ApiResponse<Destination> = {
      success: true,
      data: destination,
    };

    return NextResponse.json(payload, { status: 200 });
  } catch (error) {
    console.error('[GET /api/destinations/[slug]]', error);
    const errorPayload: ApiResponse<never> = {
      success: false,
      error: 'Không thể tải thông tin điểm đến lúc này.',
    };
    return NextResponse.json(errorPayload, { status: 500 });
  }
}
