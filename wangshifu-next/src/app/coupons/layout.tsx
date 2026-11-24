import type { Metadata } from 'next';
import type { ReactNode } from 'react';

export const metadata: Metadata = {
  title: '优惠券',
  description: '王师傅维修平台优惠券领取与使用说明，下单可用，不与其他活动叠加。',
  alternates: { canonical: '/coupons/' },
  robots: { index: true, follow: true },
};

export default function CouponsLayout({ children }: { children: ReactNode }) {
  return children;
}
