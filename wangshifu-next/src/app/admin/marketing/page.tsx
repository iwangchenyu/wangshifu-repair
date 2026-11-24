'use client';

import { useState, useEffect } from 'react';
import Loading from '@/components/Loading';
import { getAdminCoupons } from '@/lib/admin-api';

export default function MarketingPage() {
  const [coupons, setCoupons] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');


  const loadData = () => {
    setLoading(true);
    getAdminCoupons()
      .then((res: any) => { if (res.code === 0) setCoupons(res.data?.list || []); else setError(res.message); setLoading(false); })
      .catch((err: any) => { setError(err.message); setLoading(false); });
  };

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="mb-6">
        <h1 className="text-xl font-bold" style={{ color: '#ffffff' }}>营销管理</h1>
        <p className="text-sm mt-1" style={{ color: 'rgba(255,255,255,0.4)' }}>优惠券、活动运营数据统计中心</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="admin-stat-card">
          <div className="admin-stat-icon" style={{ background: '#F05A2815', color: '#F05A28', borderRadius: 10, boxShadow: '0 0 12px #F05A2820' }}>
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 5v2m0 4v2m0 4v2M5 5a2 2 0 00-2 2v3a2 2 0 110 4v3a2 2 0 002 2h14a2 2 0 002-2v-3a2 2 0 110-4V7a2 2 0 00-2-2H5z" /></svg>
          </div>
          <p className="admin-stat-value mt-3">{coupons.filter(c => c.is_active).length}</p>
          <p className="admin-stat-label">活跃优惠券</p>
        </div>
        <div className="admin-stat-card">
          <div className="admin-stat-icon" style={{ background: '#1677FF15', color: '#1677FF', borderRadius: 10, boxShadow: '0 0 12px #1677FF20' }}>
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
          </div>
          <p className="admin-stat-value mt-3">{coupons.reduce((s, c) => s + (c.claimed_count || 0), 0)}</p>
          <p className="admin-stat-label">已领取</p>
        </div>
        <div className="admin-stat-card">
          <div className="admin-stat-icon" style={{ background: '#00B57815', color: '#00B578', borderRadius: 10, boxShadow: '0 0 12px #00B57820' }}>
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M5 13l4 4L19 7" /></svg>
          </div>
          <p className="admin-stat-value mt-3">{coupons.reduce((s, c) => s + (c.used_count || 0), 0)}</p>
          <p className="admin-stat-label">已使用</p>
        </div>
      </div>

      {loading ? <Loading /> : error ? (
        <div className="text-center py-12">
          <div className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4" style={{ background: 'rgba(255,77,79,0.1)', border: '1px solid rgba(255,77,79,0.2)' }}>
            <svg className="w-8 h-8" style={{ color: '#FF6B6B' }} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
          </div>
          <p className="text-sm mb-4" style={{ color: '#FF6B6B' }}>{error}</p>
          <button onClick={loadData} className="btn-primary text-sm">重试</button>
        </div>
      ) : (
        <div className=" p-8 text-center">
          <div className="flex flex-col items-center">
            <svg className="w-12 h-12 mb-3" style={{ color: 'rgba(255,255,255,0.25)' }} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M11 5.882V19.24a1.76 1.76 0 01-3.417.592l-2.147-6.15M18 13a3 3 0 100-6M5.436 13.683A4.001 4.001 0 017 6h1.832c4.1 0 7.625-1.234 9.168-3v14c-1.543-1.766-5.067-3-9.168-3H7a3.988 3.988 0 01-1.564-.317z" /></svg>
            <span className="text-sm" style={{ color: 'rgba(255,255,255,0.4)' }}>营销管理功能集中入口</span>
            <span className="text-xs  mt-1" style={{ color: 'rgba(255,255,255,0.25)' }}>优惠券管理请前往「优惠券」页面</span>
          </div>
        </div>
      )}
    </div>
  );
}
