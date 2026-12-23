import type { Metadata } from 'next';
import { InquiryDashboard } from '@/components/admin/InquiryDashboard';
import { Footer } from '@/components/layout/Footer';
import { Navbar } from '@/components/layout/Navbar';

export const metadata: Metadata = {
  title: 'Quản lý yêu cầu — Vân Du',
  description:
    'Theo dõi và cập nhật trạng thái các yêu cầu thiết kế hành trình riêng của Vân Du.',
};

export default function AdminInquiriesPage() {
  return (
    <div className="flex min-h-svh flex-col bg-canvas text-ink">
      <Navbar variant="solid" />
      <main className="flex-1">
        <InquiryDashboard />
      </main>
      <Footer />
    </div>
  );
}
