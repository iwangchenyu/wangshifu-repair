import type { Metadata } from 'next';
import type { ReactNode } from 'react';

export const metadata: Metadata = {
  title: '预约上门维修',
  description: '在线预约西安上门维修服务：选择品类与时间，30分钟响应，先报价后施工，平台担保。',
  alternates: { canonical: '/booking/' },
  robots: { index: true, follow: true },
};

export default function BookingLayout({ children }: { children: ReactNode }) {
  return children;
}
