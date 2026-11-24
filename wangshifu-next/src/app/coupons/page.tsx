'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import SeoHead from '@/components/SeoHead';
import Loading from '@/components/Loading';
import { isLoggedIn } from '@/lib/auth';
import { getUserCoupons, getCoupons, claimCoupon, UserCoupon, Coupon } from '@/lib/api';
import { toast } from '@/components/Toast';

const statusTabs = [
  { value: 1, label: '可使用' },
  { value: 0, label: '未领取' },
  { value: 2, label: '已使用' },
  { value: 3, label: '已过期' },
];

export default function CouponsPage() {
  const router = useRouter();
  const [userCoupons, setUserCoupons] = useState<UserCoupon[]>([]);
  const [availableCoupons, setAvailableCoupons] = useState<Coupon[]>([]);
  const [activeTab, setActiveTab] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [claiming, setClaiming] = useState<number | null>(null);

  useEffect(() => {
    if (!isLoggedIn()) {
      router.push('/login/');
      return;
    }
    loadData();
  }, [activeTab, router]);

  const loadData = () => {
    setLoading(true);
    setError('');
    Promise.all([
      getUserCoupons(activeTab === 1 ? 1 : activeTab === 2 ? 2 : activeTab === 3 ? 3 : undefined).catch(() => null),
      getCoupons().catch(() => null),
    ])
      .then(([userRes, availRes]: any[]) => {
        if (userRes?.code === 0) setUserCoupons(userRes.data || []);
        else setUserCoupons([]);
        if (availRes?.code === 0) setAvailableCoupons(availRes.data || []);
        else setAvailableCoupons([]);
        if (!userRes && !availRes) setError('获取优惠券失败');
        setLoading(false);
      })
      .catch((err: any) => { setError(err.message || '获取优惠券失败'); setLoading(false); });
  };

  const handleClaim = (couponId: number) => {
    setClaiming(couponId);
    claimCoupon(couponId)
      .then((res: any) => {
        if (res.code === 0) {
          toast('领取成功！');
          setActiveTab(1);
          loadData();
        } else {
          toast(res.message || '领取失败');
        }
      })
      .catch((err: any) => toast(err.message || '领取失败'))
      .finally(() => setClaiming(null));
  };

  const formatDate = (dateStr: string) => {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`;
  };

  return (
    <>
      <SeoHead title="优惠券" description="查看和领取王师傅维修平台优惠券，享受维修服务折扣。" />
      <div className="px-4 py-6 max-w-7xl mx-auto pb-24">
        {/* 头部 */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 mb-6 md:mb-8">
          <div>
            <h2 className="text-xl md:text-2xl font-bold text-text-primary">优惠券</h2>
            <p className="text-sm text-text-muted mt-1">领取并使用优惠券，享受维修服务折扣</p>
          </div>
          <Link href="/profile/" className="text-sm text-primary font-medium hover:underline w-fit">
            ← 返回个人中心
          </Link>
        </div>

        {/* 标签筛选 */}
        <div className="flex gap-2 mb-6 md:mb-8 overflow-x-auto md:overflow-visible scrollbar-none flex-wrap">
          {statusTabs.map((tab) => (
            <button
              key={tab.label}
              onClick={() => setActiveTab(tab.value)}
              className={`px-4 py-2 rounded-full text-sm whitespace-nowrap transition-all flex-shrink-0 ${
                activeTab === tab.value
                  ? 'bg-primary text-white shadow-md'
                  : 'bg-white text-text-muted border border-border hover:bg-bg'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {loading ? <Loading /> : error ? (
          <div className="text-center py-12 md:py-16">
            <div className="text-4xl md:text-5xl mb-3">🎫</div>
            <p className="text-danger text-sm md:text-base mb-4">{error}</p>
            <button onClick={loadData} className="btn-primary text-sm px-6 py-2.5">重新加载</button>
          </div>
        ) : activeTab === 0 ? (
          availableCoupons.length === 0 ? (
            <div className="text-center py-12 md:py-16">
              <div className="text-4xl md:text-5xl mb-3">🎫</div>
              <p className="text-text-muted text-sm md:text-base">暂无可领取的优惠券</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-5">
              {availableCoupons.map((coupon) => (
                <div key={coupon.id} className="card overflow-hidden hover:shadow-lg hover:-translate-y-0.5 transition-all p-0">
                  <div className="bg-gradient-to-r from-primary to-[#FF7A4D] p-4 md:p-5 text-white">
                    <div className="flex items-baseline gap-1">
                      <span className="text-3xl md:text-4xl font-bold">¥{coupon.discount_amount}</span>
                      <span className="text-sm opacity-90">满{coupon.min_amount}可用</span>
                    </div>
                    <p className="text-sm mt-2 opacity-90">{coupon.name}</p>
                  </div>
                  <div className="p-4 md:p-5">
                    <p className="text-xs md:text-sm text-text-muted mb-4">
                      有效期：{formatDate(coupon.start_date)} - {formatDate(coupon.end_date)}
                    </p>
                    <button
                      onClick={() => handleClaim(coupon.id)}
                      disabled={claiming === coupon.id}
                      className="w-full btn-primary py-2.5 text-sm disabled:opacity-50"
                    >
                      {claiming === coupon.id ? '领取中...' : '立即领取'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )
        ) : userCoupons.length === 0 ? (
          <div className="text-center py-12 md:py-16">
            <div className="text-4xl md:text-5xl mb-3">🎫</div>
            <p className="text-text-muted text-sm md:text-base mb-4">
              {activeTab === 1 ? '暂无可用优惠券' : activeTab === 2 ? '暂无已使用的优惠券' : '暂无已过期的优惠券'}
            </p>
            {activeTab === 1 && (
              <button onClick={() => setActiveTab(0)} className="btn-primary text-sm px-6 py-2.5">去领取优惠券</button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-5">
            {userCoupons.map((uc) => {
              const isExpired = activeTab === 3;
              const isUsed = activeTab === 2;
              return (
                <div
                  key={uc.id}
                  className={`card overflow-hidden hover:shadow-lg hover:-translate-y-0.5 transition-all p-0 ${isExpired || isUsed ? 'opacity-60 grayscale-[0.3]' : ''}`}
                >
                  <div className={`p-4 md:p-5 text-white ${isExpired || isUsed ? 'bg-gray-400' : 'bg-gradient-to-r from-primary to-[#FF7A4D]'}`}>
                    <div className="flex items-baseline gap-1">
                      <span className="text-3xl md:text-4xl font-bold">¥{uc.discount_amount}</span>
                      <span className="text-sm opacity-90">满{uc.min_amount}可用</span>
                    </div>
                    <p className="text-sm mt-2 opacity-90">{uc.name}</p>
                  </div>
                  <div className="p-4 md:p-5">
                    <div className="space-y-1 mb-4">
                      <p className="text-xs md:text-sm text-text-muted">
                        有效期至 {formatDate(uc.expire_at)}
                      </p>
                      {isUsed && <p className="text-xs text-text-tertiary">已使用</p>}
                      {isExpired && <p className="text-xs text-danger">已过期</p>}
                    </div>
                    {activeTab === 1 && (
                      <Link href="/services/" className="block w-full btn-primary py-2.5 text-center text-sm">
                        去使用
                      </Link>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </>
  );
}
