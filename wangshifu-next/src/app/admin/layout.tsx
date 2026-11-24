'use client';

import { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import Sidebar from '@/components/admin/Sidebar';
import Header from '@/components/admin/Header';
import { isAdminLoggedIn } from '@/lib/auth';
import SeoHead from '@/components/SeoHead';

export default function AdminLayout({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [checked, setChecked] = useState(false);

  const isLoginPage = pathname?.startsWith('/admin/login');

  useEffect(() => {
    if (isLoginPage) {
      setChecked(true);
      return;
    }
    if (!isAdminLoggedIn()) {
      router.replace('/admin/login/');
    } else {
      setChecked(true);
    }
  }, [router, isLoginPage]);

  if (isLoginPage) {
    return (
      <>
        <SeoHead title="管理后台登录" noIndex />
        {children}
      </>
    );
  }

  if (!checked) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: '#0a0a0a' }}>
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-2 border-[#F05A28] border-t-transparent rounded-full animate-spin" />
          <p className="text-xs" style={{ color: 'rgba(255,255,255,0.4)' }}>登录验证中...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex" style={{ background: '#0a0a0a' }}>
      <SeoHead title="管理后台" noIndex />
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0">
        <Header />
        <main className="flex-1 overflow-auto p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
