import type { Metadata } from 'next';
import type { ReactNode } from 'react';

export const metadata: Metadata = {
  title: '用户登录',
  description: '该页面为个人数据页，不对外索引。',
  alternates: { canonical: '/login/' },
  robots: { index: false, follow: false },
};

export default function LoginLayout({ children }: { children: ReactNode }) {
  return children;
}
