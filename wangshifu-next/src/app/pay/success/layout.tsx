import type { Metadata } from 'next';
import type { ReactNode } from 'react';

export const metadata: Metadata = {
  title: '支付结果',
  description: '支付结果页，不对外索引。',
  alternates: { canonical: '/pay/success/' },
  robots: { index: false, follow: false },
};

export default function PayResultLayout({ children }: { children: ReactNode }) {
  return children;
}
