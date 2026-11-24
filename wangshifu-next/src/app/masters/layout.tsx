import type { Metadata } from 'next';
import type { ReactNode } from 'react';

export const metadata: Metadata = {
  title: '附近维修师傅',
  description: '西安附近在岗维修师傅列表：实名认证、持证上岗、实时位置与服务半径，可直接预约上门。',
  alternates: { canonical: '/masters/' },
  robots: { index: true, follow: true },
};

export default function MastersLayout({ children }: { children: ReactNode }) {
  return children;
}
