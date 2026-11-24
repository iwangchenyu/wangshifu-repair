'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import SeoHead from '@/components/SeoHead';
import { isLoggedIn, getUserInfo, removeToken } from '@/lib/auth';

const menuItems = [
  { href: '/orders/', icon: '📋', title: '我的订单', desc: '查看全部订单', countKey: 'total_orders' },
  { href: '/addresses/', icon: '📍', title: '地址管理', desc: '管理服务地址' },
  { href: '/coupons/', icon: '🎫', title: '优惠券', desc: '查看可用优惠', countKey: 'coupon_count' },
  { href: '/warranty/', icon: '🛡️', title: '保修卡', desc: '90天质保服务' },
  { href: '/messages/', icon: '💬', title: '消息通知', desc: '查看系统消息' },
];

const secondaryItems = [
  { icon: '❓', title: '帮助中心', desc: '常见问题与客服' },
  { icon: 'ℹ️', title: '关于我们', desc: '平台介绍与资质' },
];

export default function ProfilePage() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    if (!isLoggedIn()) {
      router.push('/login/');
      return;
    }
    setUser(getUserInfo());
  }, [router]);

  const handleLogout = () => {
    removeToken();
    router.push('/');
  };

  if (!user) return null;

  return (
    <>
      <SeoHead title="个人中心" description="王师傅维修平台个人中心，管理地址、优惠券、保修卡等。" />
      <div className="pb-24 md:pb-0">
        {/* 品牌头部 */}
        <div className="bg-gradient-to-br from-primary to-[#FF7A4D] px-4 pt-8 pb-12 md:pt-12 md:pb-16 text-white">
          <div className="max-w-7xl mx-auto">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-full bg-white/20 backdrop-blur flex items-center justify-center text-3xl border-2 border-white/30">
                👤
              </div>
              <div>
                <h2 className="text-lg font-bold">{user?.nickname || '用户'}</h2>
                <p className="text-xs opacity-80 mt-1">{user?.phone ? user.phone.replace(/(\d{3})\d{4}(\d{4})/, '$1****$2') : ''}</p>
                <span className="inline-block mt-2 text-[10px] px-2 py-0.5 rounded-full bg-white/20 backdrop-blur font-medium">
                  信用极好
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* 数据概览 */}
        <div className="px-4 -mt-6">
          <div className="max-w-7xl mx-auto bg-white rounded-[16px] shadow-card p-4 md:p-6 grid grid-cols-3 gap-4">
            {[
              { label: '累计订单', value: user?.total_orders || 0 },
              { label: '累计消费', value: `¥${user?.total_spent || 0}` },
              { label: '优惠券', value: user?.coupon_count || 0 },
            ].map((stat, i) => (
              <div key={i} className="text-center">
                <p className="text-[22px] md:text-2xl font-bold text-primary">{stat.value}</p>
                <p className="text-xs md:text-sm text-text-muted mt-1">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>

        {/* 功能菜单 - 桌面端网格 */}
        <div className="px-4 mt-4 md:mt-6">
          <div className="max-w-7xl mx-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {menuItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="flex items-center gap-3 p-4 md:p-5 bg-white rounded-[16px] shadow-card hover:shadow-lg hover:-translate-y-0.5 transition-all"
              >
                <div className="w-10 h-10 md:w-12 md:h-12 rounded-[12px] bg-primary-light flex items-center justify-center text-xl md:text-2xl">
                  {item.icon}
                </div>
                <div className="flex-1">
                  <h3 className="text-sm md:text-base font-medium text-text-primary">{item.title}</h3>
                  <p className="text-xs md:text-sm text-text-muted mt-0.5">{item.desc}</p>
                </div>
                <span className="text-text-tertiary text-lg md:text-xl">›</span>
              </Link>
            ))}
          </div>
        </div>

        {/* 其他菜单 */}
        <div className="px-4 mt-4">
          <div className="max-w-7xl mx-auto grid grid-cols-1 sm:grid-cols-2 gap-4">
            {secondaryItems.map((item, i) => (
              <div
                key={i}
                className="flex items-center gap-3 p-4 md:p-5 bg-white rounded-[16px] shadow-card hover:shadow-md transition-all"
              >
                <div className="w-10 h-10 md:w-12 md:h-12 rounded-[12px] bg-bg flex items-center justify-center text-xl md:text-2xl">
                  {item.icon}
                </div>
                <div className="flex-1">
                  <h3 className="text-sm md:text-base font-medium text-text-primary">{item.title}</h3>
                  <p className="text-xs md:text-sm text-text-muted mt-0.5">{item.desc}</p>
                </div>
                <span className="text-text-tertiary text-lg md:text-xl">›</span>
              </div>
            ))}
          </div>
        </div>

        {/* 退出登录 */}
        <div className="px-4 mt-6 md:mt-8 pb-8">
          <div className="max-w-7xl mx-auto">
            <button
              onClick={handleLogout}
              className="w-full py-3 md:py-4 text-danger text-sm md:text-base font-medium bg-white rounded-[16px] shadow-card hover:bg-danger-light transition-colors"
            >
              退出登录
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
