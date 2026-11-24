'use client';

import { ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

interface LayoutProps {
  children: ReactNode;
  hideHeader?: boolean;
  hideFooter?: boolean;
}

const navItems = [
  { href: '/', label: '首页', icon: '🏠' },
  { href: '/services/', label: '服务', icon: '🔧' },
  { href: '/orders/', label: '订单', icon: '📋' },
  { href: '/profile/', label: '我的', icon: '👤' },
];

export default function Layout({ children, hideHeader = false, hideFooter = false }: LayoutProps) {
  const pathname = usePathname();
  const isAdminPath = pathname?.startsWith('/admin');

  return (
    <div className="min-h-screen flex flex-col bg-bg">
      {/* Header - 专业明亮风 */}
      {!hideHeader && !isAdminPath && (
        <header className="sticky top-0 z-50 bg-white shadow-sm">
          <div className="max-w-7xl mx-auto px-4 h-14 flex items-center justify-between">
            <Link href="/" className="flex items-center gap-2">
              <span className="text-2xl">🔧</span>
              <h1 className="text-lg font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
                王师傅维修
              </h1>
            </Link>
            <div className="flex items-center gap-3">
              <span className="text-xs text-text-tertiary hidden sm:inline">西安上门维修</span>
              <Link
                href="/login/"
                className="inline-flex items-center justify-center min-h-[44px] px-3 text-sm text-primary font-medium"
              >
                登录
              </Link>
            </div>
          </div>
        </header>
      )}

      {/* Main Content */}
      <main className="flex-1 w-full pb-16 md:pb-0">
        {children}
      </main>

      {/* Footer */}
      {!hideFooter && !isAdminPath && (
        <footer className="bg-white border-t border-border mt-auto">
          <div className="max-w-7xl mx-auto px-4 py-8 text-center text-sm text-text-tertiary">
            <p>© 2026 西安王师傅装修工程有限公司 | 西安上门维修平台</p>
            <p className="mt-1">服务时间：08:00-22:00 | 客服电话：13259955338</p>
          </div>
        </footer>
      )}

      {/* Mobile Bottom Nav */}
      {!isAdminPath && (
        <nav className="fixed bottom-0 left-0 right-0 z-50 bg-white border-t border-border md:hidden">
          <div className="flex items-center justify-around h-14 max-w-7xl mx-auto">
            {navItems.map((item) => {
              const isActive = pathname === item.href || pathname.startsWith(item.href.slice(0, -1));
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={isActive ? 'page' : undefined}
                  className={`flex flex-col items-center justify-center gap-0.5 min-h-[44px] min-w-[56px] px-2 text-xs ${
                    isActive ? 'text-primary' : 'text-text-tertiary'
                  }`}
                >
                  <span className="text-lg">{item.icon}</span>
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </div>
        </nav>
      )}
    </div>
  );
}
