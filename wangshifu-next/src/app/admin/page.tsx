'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import Loading from '@/components/Loading';
import { getDashboard, DashboardData } from '@/lib/admin-api';

const statCards = [
  { key: 'new_orders' as const, label: '今日新订单', icon: 'orders', color: '#F05A28' },
  { key: 'completed_orders' as const, label: '今日完成', icon: 'completed', color: '#00B578' },
  { key: 'revenue' as const, label: '今日收入', icon: 'revenue', color: '#FF8C00', format: (v: number) => `¥${(v || 0).toFixed(2)}` },
  { key: 'new_users' as const, label: '新增用户', icon: 'users', color: '#1677FF' },
  { key: 'active_masters' as const, label: '活跃师傅', icon: 'masters', color: '#00B578' },
  { key: 'complaints' as const, label: '待处理投诉', icon: 'complaints', color: '#FF4D4F' },
];

const iconMap: Record<string, JSX.Element> = {
  orders: (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" /></svg>
  ),
  completed: (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M5 13l4 4L19 7" /></svg>
  ),
  revenue: (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
  ),
  users: (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
  ),
  masters: (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>
  ),
  complaints: (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
  ),
};

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    getDashboard()
      .then((res: any) => {
        if (res.code === 0) {
          setData(res.data);
        } else {
          setError(res.message || '获取数据失败');
        }
        setLoading(false);
      })
      .catch((err: any) => {
        setError(err.message || '获取数据失败');
        setLoading(false);
      });
  }, []);

  if (loading) return <Loading />;

  if (error) {
    return (
      <div className="p-8 text-center">
        <div className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4" style={{ background: 'rgba(255,77,79,0.1)', border: '1px solid rgba(255,77,79,0.2)' }}>
          <svg className="w-8 h-8" fill="none" stroke="#FF4D4F" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
        </div>
        <p className="text-sm mb-4" style={{ color: '#FF6B6B' }}>{error}</p>
        <button onClick={() => window.location.reload()} className="btn-primary text-sm">重新加载</button>
      </div>
    );
  }

  const today = data?.today;
  const week = data?.week;
  const month = data?.month;
  const trend = data?.charts?.orders_trend || [];
  const catDist = data?.charts?.category_distribution || [];
  const maxTrend = Math.max(...trend.map((t) => t.count || 0), 1);

  const categoryColors = ['#F05A28', '#00B578', '#FF8C00', '#FF4D4F', '#1677FF', '#722ED1', '#13C2C2'];

  return (
    <div className="p-6 max-w-7xl mx-auto">
      {/* 页面标题 */}
      <div className="mb-6">
        <h1 className="text-xl font-bold" style={{ color: '#ffffff' }}>数据看板</h1>
        <p className="text-sm mt-1" style={{ color: 'rgba(255,255,255,0.4)' }}>实时监控平台运营数据与关键指标</p>
      </div>

      {/* 统计卡片 */}
      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4 mb-6">
        {statCards.map((card) => {
          const value = today?.[card.key] ?? 0;
          return (
            <div key={card.key} className="admin-stat-card">
              <div className="admin-stat-icon flex items-center justify-center" style={{ background: `${card.color}15`, color: card.color, borderRadius: 10, boxShadow: `0 0 12px ${card.color}20` }}>
                {iconMap[card.icon]}
              </div>
              <p className="admin-stat-value mt-3">{card.format ? card.format(value) : value}</p>
              <p className="admin-stat-label">{card.label}</p>
            </div>
          );
        })}
      </div>

      {/* 本周/本月汇总 */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        <div className="admin-card p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold" style={{ color: '#ffffff' }}>本周数据</h3>
            <span className="text-xs" style={{ color: 'rgba(255,255,255,0.3)' }}>{new Date().toLocaleDateString('zh-CN')} 截止</span>
          </div>
          <div className="flex gap-8">
            <div>
              <p className="admin-stat-value">{week?.total_orders || 0}</p>
              <p className="admin-stat-label">订单数</p>
            </div>
            <div className="pl-8" style={{ borderLeft: '1px solid rgba(255,255,255,0.06)' }}>
              <p className="admin-stat-value">¥{(week?.revenue || 0).toFixed(2)}</p>
              <p className="admin-stat-label">总收入</p>
            </div>
          </div>
        </div>
        <div className="admin-card p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold" style={{ color: '#ffffff' }}>本月数据</h3>
            <span className="text-xs" style={{ color: 'rgba(255,255,255,0.3)' }}>{new Date().toLocaleDateString('zh-CN')} 截止</span>
          </div>
          <div className="flex gap-8">
            <div>
              <p className="admin-stat-value">{month?.total_orders || 0}</p>
              <p className="admin-stat-label">订单数</p>
            </div>
            <div className="pl-8" style={{ borderLeft: '1px solid rgba(255,255,255,0.06)' }}>
              <p className="admin-stat-value">¥{(month?.revenue || 0).toFixed(2)}</p>
              <p className="admin-stat-label">总收入</p>
            </div>
          </div>
        </div>
      </div>

      {/* 趋势图 + 品类分布 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-6">
        {/* 订单趋势 */}
        <div className="admin-card p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold" style={{ color: '#ffffff' }}>近7天订单趋势</h3>
            <span className="text-xs" style={{ color: 'rgba(255,255,255,0.3)' }}>单位：单</span>
          </div>
          {trend.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12">
              <svg className="w-12 h-12 mb-3" fill="none" stroke="rgba(255,255,255,0.15)" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
              </svg>
              <span className="text-sm" style={{ color: 'rgba(255,255,255,0.3)' }}>暂无数据</span>
              <span className="text-xs mt-1" style={{ color: 'rgba(255,255,255,0.2)' }}>数据加载后将自动显示</span>
            </div>
          ) : (
            <div className="flex items-end gap-2 h-52 px-2">
              {trend.map((item, idx) => {
                const height = Math.max((item.count / maxTrend) * 100, 5);
                const date = new Date(item.date);
                const dayLabel = `${date.getMonth() + 1}/${date.getDate()}`;
                const isToday = idx === trend.length - 1;
                return (
                  <div key={idx} className="flex-1 flex flex-col items-center gap-1.5 min-w-0">
                    <div className="text-xs font-semibold" style={{ color: isToday ? '#F05A28' : 'rgba(255,255,255,0.4)' }}>{item.count}</div>
                    <div
                      className="w-full max-w-10 rounded-t transition-all duration-500 hover:opacity-80"
                      style={{
                        height: `${height}%`,
                        background: isToday ? 'linear-gradient(to top, #F05A28, #FF7A4D)' : 'rgba(255,255,255,0.08)',
                      }}
                    />
                    <div className="text-[10px]" style={{ color: isToday ? '#F05A28' : 'rgba(255,255,255,0.25)' }}>{dayLabel}</div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* 品类分布 */}
        <div className="admin-card p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold" style={{ color: '#ffffff' }}>本月品类占比</h3>
            <span className="text-xs" style={{ color: 'rgba(255,255,255,0.3)' }}>Top 品类分布</span>
          </div>
          {catDist.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12">
              <svg className="w-12 h-12 mb-3" fill="none" stroke="rgba(255,255,255,0.15)" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M11 3.055A9.001 9.001 0 1020.945 13H11V3.055z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M20.488 9H15V3.512A9.025 9.025 0 0120.488 9z" />
              </svg>
              <span className="text-sm" style={{ color: 'rgba(255,255,255,0.3)' }}>暂无数据</span>
              <span className="text-xs mt-1" style={{ color: 'rgba(255,255,255,0.2)' }}>数据加载后将自动显示</span>
            </div>
          ) : (
            <div className="space-y-3">
              {catDist.map((cat, idx) => (
                <div key={idx} className="flex items-center gap-3">
                  <div className="w-3 h-3 rounded-full flex-shrink-0" style={{ backgroundColor: categoryColors[idx % categoryColors.length] }} />
                  <span className="w-20 text-xs truncate" style={{ color: 'rgba(255,255,255,0.5)' }}>{cat.category}</span>
                  <div className="flex-1 rounded-full h-2 overflow-hidden" style={{ background: 'rgba(255,255,255,0.05)' }}>
                    <div className="h-full rounded-full transition-all duration-700" style={{ width: `${cat.percentage}%`, backgroundColor: categoryColors[idx % categoryColors.length] }} />
                  </div>
                  <span className="w-10 text-xs font-semibold text-right" style={{ color: '#ffffff' }}>{cat.percentage}%</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* 快捷操作 */}
      <div className="admin-card p-5">
        <h3 className="text-sm font-semibold mb-4" style={{ color: '#ffffff' }}>快捷入口</h3>
        <div className="flex flex-wrap gap-3">
          {[
            { href: '/admin/orders/', label: '订单管理', color: '#F05A28' },
            { href: '/admin/masters/', label: '师傅审核', color: '#00B578' },
            { href: '/admin/finance/', label: '财务管理', color: '#FF8C00' },
            { href: '/admin/coupons/', label: '优惠券', color: '#1677FF' },
            { href: '/admin/complaints/', label: '投诉处理', color: '#FF4D4F' },
            { href: '/admin/quote-monitor/', label: '报价监控', color: '#F05A28' },
          ].map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition-all duration-200"
              style={{
                background: `${link.color}15`,
                color: link.color,
                border: `1px solid ${link.color}30`,
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = link.color;
                e.currentTarget.style.color = '#ffffff';
                e.currentTarget.style.boxShadow = `0 0 20px ${link.color}40`;
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = `${link.color}15`;
                e.currentTarget.style.color = link.color;
                e.currentTarget.style.boxShadow = 'none';
              }}
            >
              <span>{link.label}</span>
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
