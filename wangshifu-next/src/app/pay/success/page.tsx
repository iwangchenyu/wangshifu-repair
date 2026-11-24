'use client';

import { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import SeoHead from '@/components/SeoHead';
import { getOrderDetail } from '@/lib/api';

function SuccessContent() {
  const searchParams = useSearchParams();
  const orderId = searchParams.get('order_id');
  const isMock = searchParams.get('mock') === '1';
  const [order, setOrder] = useState<any>(null);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    if (!orderId) return;
    getOrderDetail(parseInt(orderId))
      .then((res: any) => {
        if (res.code === 0) setOrder(res.data);
        setChecking(false);
      })
      .catch(() => setChecking(false));
  }, [orderId]);

  return (
    <>
      <SeoHead title="支付成功" noIndex />
      <div className="min-h-screen bg-bg flex items-center justify-center px-4 py-8 md:py-12">
        <div className="max-w-xl w-full text-center">
          {/* 成功图标 */}
          <div className="w-24 h-24 md:w-32 md:h-32 rounded-full bg-success-light flex items-center justify-center text-5xl md:text-6xl mx-auto mb-6 animate-slide-in">
            ✅
          </div>
          <h1 className="text-2xl md:text-3xl font-bold text-success mb-2 animate-slide-in">支付成功</h1>
          {isMock && <p className="text-sm text-warning mb-4">（演示模式，未实际扣款）</p>}
          <p className="text-sm md:text-base text-text-muted mb-8">您的订单已支付成功，师傅将尽快与您联系</p>

          {/* 订单信息卡片 */}
          {checking ? (
            <p className="text-sm text-text-muted py-8">正在确认订单状态...</p>
          ) : order ? (
            <div className="card p-5 md:p-6 text-left mb-8 hover:shadow-md transition-shadow">
              <h3 className="text-base md:text-lg font-bold text-text-primary mb-4">订单信息</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <p className="text-xs md:text-sm text-text-muted mb-1">订单号</p>
                  <p className="text-sm md:text-base font-medium">{order.order_no}</p>
                </div>
                <div>
                  <p className="text-xs md:text-sm text-text-muted mb-1">服务</p>
                  <p className="text-sm md:text-base font-medium">{order.service_name}</p>
                </div>
                <div>
                  <p className="text-xs md:text-sm text-text-muted mb-1">支付金额</p>
                  <p className="text-sm md:text-base font-bold text-primary">¥{order.actual_amount || order.deposit_amount || 30}</p>
                </div>
                <div>
                  <p className="text-xs md:text-sm text-text-muted mb-1">预约时间</p>
                  <p className="text-sm md:text-base font-medium">{order.appointment_date} {order.appointment_time}</p>
                </div>
                <div className="md:col-span-2">
                  <p className="text-xs md:text-sm text-text-muted mb-1">服务地址</p>
                  <p className="text-sm md:text-base font-medium">📍 {order.address}</p>
                </div>
              </div>
            </div>
          ) : null}

          {/* 操作按钮 */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-md mx-auto">
            {orderId && (
              <Link href={`/orders/${orderId}/`} className="btn-primary py-3.5 text-center text-base">
                查看订单详情
              </Link>
            )}
            <Link href="/orders/" className="btn-secondary py-3.5 text-center">
              返回订单列表
            </Link>
          </div>
          <Link href="/" className="block text-center text-sm text-text-muted hover:text-primary transition-colors mt-4">
            返回首页
          </Link>

          {/* 服务保障 */}
          <div className="mt-8 md:mt-10 p-4 md:p-5 bg-white rounded-[16px] shadow-card max-w-md mx-auto">
            <h3 className="text-sm font-bold text-text-primary mb-3">服务保障</h3>
            <div className="grid grid-cols-3 gap-3">
              {[
                { icon: '⏱️', label: '30分钟上门' },
                { icon: '🔧', label: '持证师傅' },
                { icon: '🔄', label: '90天质保' },
              ].map((item, i) => (
                <div key={i} className="text-center">
                  <div className="text-xl md:text-2xl mb-1">{item.icon}</div>
                  <p className="text-xs text-text-muted">{item.label}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

export default function PaySuccessPage() {
  return (
    <Suspense fallback={<div className="text-center py-12">加载中...</div>}>
      <SuccessContent />
    </Suspense>
  );
}
