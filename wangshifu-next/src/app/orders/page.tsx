'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import SeoHead from '@/components/SeoHead';
import Loading from '@/components/Loading';
import { isLoggedIn } from '@/lib/auth';
import { getUserOrders, Order } from '@/lib/api';

const statusTabs = [
  { value: undefined, label: '全部' },
  { value: 10, label: '待定金' },
  { value: 20, label: '待接单' },
  { value: 30, label: '进行中' },
  { value: 80, label: '待评价' },
  { value: 90, label: '已完成' },
];

const statusMap: Record<number, { label: string; className: string }> = {
  10: { label: '待支付定金', className: 'status-pending-deposit' },
  20: { label: '待接单', className: 'status-pending-accept' },
  30: { label: '进行中', className: 'status-processing' },
  40: { label: '已到场', className: 'status-processing' },
  50: { label: '待确认报价', className: 'status-pending-review' },
  60: { label: '待支付尾款', className: 'status-pending-review' },
  70: { label: '已完成', className: 'status-completed' },
  80: { label: '待评价', className: 'status-pending-review' },
  90: { label: '已完成', className: 'status-completed' },
};

export default function OrdersPage() {
  const router = useRouter();
  const [orders, setOrders] = useState<Order[]>([]);
  const [activeTab, setActiveTab] = useState<number | undefined>(undefined);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isLoggedIn()) {
      router.push('/login/');
      return;
    }
    loadOrders();
  }, [activeTab, router]);

  const loadOrders = () => {
    setLoading(true);
    setError('');
    getUserOrders(activeTab)
      .then((res: any) => {
        if (res.code === 0) {
          setOrders(res.data?.list || []);
        } else {
          setError(res.message || '获取订单失败');
        }
        setLoading(false);
      })
      .catch((err: any) => {
        setError(err.message || '获取订单失败');
        setLoading(false);
      });
  };

  return (
    <>
      <SeoHead title="我的订单" description="查看王师傅维修平台所有订单状态，跟踪维修进度。" />
      <div className="px-4 py-6 max-w-7xl mx-auto pb-24">
        <h2 className="text-lg md:text-xl font-bold mb-4 text-text-primary">我的订单</h2>

        {/* 状态筛选 - 桌面端不横滑 */}
        <div className="flex gap-2 overflow-x-auto md:overflow-visible pb-3 md:pb-0 -mx-4 px-4 md:mx-0 md:px-0 mb-4 scrollbar-none flex-wrap">
          {statusTabs.map((tab) => (
            <button
              key={tab.label}
              onClick={() => setActiveTab(tab.value)}
              className={`px-3 py-1.5 rounded-full text-sm whitespace-nowrap transition-all ${
                activeTab === tab.value
                  ? 'bg-primary text-white'
                  : 'bg-white text-text-muted border border-border'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {loading ? (
          <Loading />
        ) : error ? (
          <div className="text-center py-12">
            <div className="text-4xl mb-3">📋</div>
            <p className="text-danger text-sm mb-3">{error}</p>
            <button onClick={loadOrders} className="btn-primary text-sm px-4 py-2">重新加载</button>
          </div>
        ) : orders.length === 0 ? (
          <div className="text-center py-12">
            <div className="text-4xl mb-3">📋</div>
            <p className="text-text-muted text-sm mb-4">暂无订单</p>
            <Link href="/services/" className="btn-primary text-sm inline-block px-6 py-2">去预约服务</Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {orders.map((order) => {
              const status = statusMap[order.status] || { label: '未知', className: 'tag-gray' };
              return (
                <Link
                  key={order.id}
                  href={`/orders/${order.id}/`}
                  className="card block hover:shadow-md hover:-translate-y-0.5 transition-all p-4 md:p-5"
                >
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs md:text-sm text-text-tertiary">订单号：{order.order_no}</span>
                    <span className={`tag ${status.className} text-xs md:text-sm px-2.5 py-1`}>
                      {status.label}
                    </span>
                  </div>
                  <h3 className="font-medium text-sm md:text-base mb-2 text-text-primary">{order.service_name}</h3>
                  <p className="text-xs md:text-sm text-text-muted mb-3">📍 {order.address}</p>
                  <div className="flex items-center justify-between pt-3 border-t border-border">
                    <span className="text-xs md:text-sm text-text-tertiary">
                      {order.appointment_date} {order.appointment_time}
                    </span>
                    <span className="text-sm md:text-base font-bold text-primary">
                      ¥{order.actual_amount || order.deposit_amount}
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </>
  );
}
