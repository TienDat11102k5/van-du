import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createInquirySchema } from '@/lib/validations/inquiry';
import {
  DestinationNotFoundError,
  inquiryService,
} from '@/server/services/inquiry.service';
import type { ApiResponse, TravelInquiry } from '@/types/domain';

function toFieldErrors(
  rawErrors: Partial<Record<string, string[] | undefined>>
): Record<string, string[]> {
  const result: Record<string, string[]> = {};
  for (const [key, messages] of Object.entries(rawErrors)) {
    if (messages && messages.length > 0) {
      result[key] = messages;
    }
  }
  return result;
}

export async function GET() {
  try {
    const inquiries = await inquiryService.list();
    const payload: ApiResponse<TravelInquiry[]> = {
      success: true,
      data: inquiries,
      meta: {
        total: inquiries.length,
      },
    };
    return NextResponse.json(payload, { status: 200 });
  } catch (error) {
    console.error('[GET /api/inquiries]', error);
    const errorPayload: ApiResponse<never> = {
      success: false,
      error: 'Không thể tải danh sách yêu cầu lúc này.',
    };
    return NextResponse.json(errorPayload, { status: 500 });
  }
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    const invalidJsonPayload: ApiResponse<never> = {
      success: false,
      error: 'Dữ liệu gửi lên không đúng định dạng JSON.',
    };
    return NextResponse.json(invalidJsonPayload, { status: 400 });
  }

  const parsed = createInquirySchema.safeParse(body);
  if (!parsed.success) {
    const flattened = z.flattenError(parsed.error);
    const validationPayload: ApiResponse<never> = {
      success: false,
      error: 'Một số thông tin chưa hợp lệ. Vui lòng kiểm tra lại.',
      fieldErrors: toFieldErrors(flattened.fieldErrors),
    };
    return NextResponse.json(validationPayload, { status: 400 });
  }

  try {
    const inquiry = await inquiryService.create(parsed.data);
    const payload: ApiResponse<TravelInquiry> = {
      success: true,
      data: inquiry,
    };
    return NextResponse.json(payload, { status: 201 });
  } catch (error) {
    if (error instanceof DestinationNotFoundError) {
      const notFoundPayload: ApiResponse<never> = {
        success: false,
        error: error.message,
        fieldErrors: {
          destinationSlug: [error.message],
        },
      };
      return NextResponse.json(notFoundPayload, { status: error.statusCode });
    }

    console.error('[POST /api/inquiries]', error);
    const errorPayload: ApiResponse<never> = {
      success: false,
      error: 'Không thể ghi nhận yêu cầu lúc này. Vui lòng thử lại sau.',
    };
    return NextResponse.json(errorPayload, { status: 500 });
  }
}
