import { NextResponse } from 'next/server';
import { z } from 'zod';
import {
  InquiryNotFoundError,
  inquiryService,
} from '@/server/services/inquiry.service';
import type { ApiResponse, TravelInquiry } from '@/types/domain';

const updateInquiryStatusSchema = z.object({
  status: z.enum(['new', 'reviewing', 'confirmed'], {
    error: 'Trạng thái không hợp lệ. Giá trị hợp lệ: new, reviewing, confirmed.',
  }),
});

interface RouteContext {
  params: Promise<{ id: string }>;
}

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

export async function PATCH(request: Request, context: RouteContext) {
  const { id } = await context.params;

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

  const parsed = updateInquiryStatusSchema.safeParse(body);
  if (!parsed.success) {
    const flattened = z.flattenError(parsed.error);
    const validationPayload: ApiResponse<never> = {
      success: false,
      error: 'Trạng thái xử lý không hợp lệ.',
      fieldErrors: toFieldErrors(flattened.fieldErrors),
    };
    return NextResponse.json(validationPayload, { status: 400 });
  }

  try {
    const updated = await inquiryService.updateStatus(id, parsed.data.status);
    const payload: ApiResponse<TravelInquiry> = {
      success: true,
      data: updated,
    };
    return NextResponse.json(payload, { status: 200 });
  } catch (error) {
    if (error instanceof InquiryNotFoundError) {
      const notFoundPayload: ApiResponse<never> = {
        success: false,
        error: error.message,
      };
      return NextResponse.json(notFoundPayload, { status: error.statusCode });
    }

    console.error('[PATCH /api/inquiries/[id]]', error);
    const errorPayload: ApiResponse<never> = {
      success: false,
      error: 'Không thể cập nhật trạng thái yêu cầu lúc này.',
    };
    return NextResponse.json(errorPayload, { status: 500 });
  }
}
