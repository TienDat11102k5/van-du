import { z } from 'zod';

const PHONE_CHAR_REGEX = /^[0-9+\s().-]+$/;

export const createInquirySchema = z.object({
  fullName: z
    .string({ error: 'Vui lòng nhập họ và tên.' })
    .trim()
    .min(2, 'Họ và tên cần ít nhất 2 ký tự.')
    .max(100, 'Họ và tên không vượt quá 100 ký tự.'),
  email: z
    .string({ error: 'Vui lòng nhập địa chỉ email.' })
    .trim()
    .email('Địa chỉ email chưa hợp lệ.'),
  phone: z
    .string({ error: 'Vui lòng nhập số điện thoại liên hệ.' })
    .trim()
    .regex(PHONE_CHAR_REGEX, 'Số điện thoại chỉ nên gồm chữ số và ký tự +, khoảng trắng, dấu gạch ngang.')
    .refine((value) => {
      const digits = value.replace(/\D/g, '');
      return digits.length >= 9 && digits.length <= 15;
    }, 'Số điện thoại cần từ 9 đến 15 chữ số.'),
  destinationSlug: z
    .string({ error: 'Vui lòng chọn điểm đến bạn quan tâm.' })
    .trim()
    .min(1, 'Vui lòng chọn điểm đến bạn quan tâm.'),
  preferredMonth: z
    .string({ error: 'Vui lòng chọn thời gian dự kiến khởi hành.' })
    .trim()
    .min(1, 'Vui lòng chọn thời gian dự kiến khởi hành.')
    .max(60, 'Thông tin thời gian dự kiến chưa hợp lệ.'),
  travelers: z
    .number({ error: 'Số lượng khách cần là một con số.' })
    .int('Số lượng khách phải là số nguyên.')
    .min(1, 'Hành trình cần ít nhất 1 khách.')
    .max(12, 'Nhóm tối đa 12 khách để giữ nhịp trải nghiệm riêng tư.'),
  note: z
    .string()
    .trim()
    .max(600, 'Ghi chú tối đa 600 ký tự.')
    .optional(),
});

export type CreateInquiryInput = z.infer<typeof createInquirySchema>;
