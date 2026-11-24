import type { Metadata } from 'next';
import type { ReactNode } from 'react';

export const metadata: Metadata = {
  title: '我的订单 | 王师傅维修',
  robots: { index: false, follow: false },
};

export default function OrdersLayout({ children }: { children: ReactNode }) {
  return children;
}
