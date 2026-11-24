import type { Metadata } from 'next';
import type { ReactNode } from 'react';

export const metadata: Metadata = {
  title: '地址管理',
  description: '该页面为个人数据页，不对外索引。',
  alternates: { canonical: '/addresses/' },
  robots: { index: false, follow: false },
};

export default function AddressesLayout({ children }: { children: ReactNode }) {
  return children;
}
