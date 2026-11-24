'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import SeoHead from '@/components/SeoHead';
import Loading from '@/components/Loading';
import { isLoggedIn } from '@/lib/auth';
import { getOrderDetail, Order } from '@/lib/api';
import { toast } from '@/components/Toast';

const statusMap: Record<number, { label: string; color: string; bg: string }> = {
  10: { label: '待支付定金', color: '#F05A28', bg: '#FFF2ED' },
  20: { label: '待师傅接单', color: '#1677FF', bg: '#E6F4FF' },
  30: { label: '已接单', color: '#00B578', bg: '#E6FFF3' },
  40: { label: '师傅已到场', color: '#00B578', bg: '#E6FFF3' },
  50: { label: '待确认报价', color: '#FF8C00', bg: '#FFF7E6' },
  60: { label: '待支付尾款', color: '#F05A28', bg: '#FFF2ED' },
  70: { label: '已完成', color: '#00B578', bg: '#E6FFF3' },
  80: { label: '待评价', color: '#FF8C00', bg: '#FFF7E6' },
};

const statusSteps = [
  { status: 10, label: '下单', desc: '支付定金30元' },
  { status: 20, label: '接单', desc: '师傅接单' },
  { status: 30, label: '到场', desc: '师傅到达现场' },
  { status: 50, label: '报价', desc: '确认维修报价' },
  { status: 60, label: '支付', desc: '支付尾款' },
  { status: 70, label: '完工', desc: '维修完成' },
];

interface OrderDetailClientProps {
  id: number;
}

export default function OrderDetailClient({ id }: OrderDetailClientProps) {
  const router = useRouter();

  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    if (!isLoggedIn()) {
      router.push('/login/');
      return;
    }
    if (!id) {
      setError('订单ID无效');
      setLoading(false);
      return;
    }
    loadOrder();
  }, [id, router]);

  const loadOrder = () => {
    setLoading(true);
    setError('');
    getOrderDetail(id)
      .then((res: any) => {
        if (res.code === 0) {
          setOrder(res.data || null);
        } else {
          setError(res.message || '获取订单详情失败');
        }
        setLoading(false);
      })
      .catch((err: any) => {
        setError(err.message || '获取订单详情失败');
        setLoading(false);
      });
  };

  const handleCancel = () => {
    if (!confirm('确定取消这个订单吗？')) return;
    setCancelling(true);
    // cancelOrder(id) // API function not available, using mock
    setTimeout(() => {
      toast('订单已取消（演示模式）');
      setCancelling(false);
    }, 500);
  };

  if (loading) return <Loading />;

  if (error || !order) {
    return (
      <>
        <SeoHead title="订单详情" />
        <div className="max-w-7xl mx-auto px-4 py-10 text-center">
          <div className="text-4xl mb-3">📋</div>
          <p className="text-text-muted">{error || '订单不存在'}</p>
          <Link href="/orders/" className="btn-primary mt-4 inline-block px-6">返回订单列表</Link>
        </div>
      </>
    );
  }

  const status = statusMap[order.status] || { label: '未知', color: '#999', bg: '#f5f5f5' };

  // 计算当前进度
  const currentStepIndex = statusSteps.findIndex((s) => s.status >= order.status);
  const progressIndex = currentStepIndex >= 0 ? currentStepIndex : statusSteps.length;

  return (
    <>
      <SeoHead title={`订单详情 - ${order.order_no}`} description={`${order.service_name} - ${status.label}`} />
      <div className="max-w-7xl mx-auto px-4 py-6 md:py-10 pb-24">
        {/* 头部导航 */}
        <div className="flex items-center gap-2 mb-6 md:mb-8">
          <Link href="/orders/" className="text-sm text-text-muted hover:text-primary transition-colors">
            ← 返回订单列表
          </Link>
        </div>

        {/* 订单标题 */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 mb-6 md:mb-8">
          <div>
            <h1 className="text-xl md:text-2xl font-bold text-text-primary">
              订单 #{order.order_no}
            </h1>
            <p className="text-sm text-text-muted mt-1">
              创建于 {order.created_at}
            </p>
          </div>
          <span
            className="inline-flex items-center px-4 py-1.5 rounded-full text-sm font-medium w-fit"
            style={{ color: status.color, background: status.bg }}
          >
            {status.label}
          </span>
        </div>

        {/* 进度条 - 桌面端显示 */}
        <div className="hidden md:flex items-center justify-between mb-8 bg-white rounded-[16px] p-6 shadow-card">
          {statusSteps.map((step, index) => {
            const isActive = index <= progressIndex;
            const isCurrent = index === progressIndex;
            return (
              <div key={step.status} className="flex items-center flex-1">
                <div className="flex flex-col items-center">
                  <div
                    className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold transition-all ${
                      isActive ? 'text-white' : 'text-text-muted bg-border'
                    }`}
                    style={{ background: isActive ? status.color : undefined }}
                  >
                    {index < progressIndex ? '✓' : index + 1}
                  </div>
                  <span className={`text-xs mt-2 font-medium ${isCurrent ? 'text-primary' : isActive ? 'text-text-secondary' : 'text-text-muted'}`}>
                    {step.label}
                  </span>
                </div>
                {index < statusSteps.length - 1 && (
                  <div className={`flex-1 h-1 mx-3 rounded-full ${index < progressIndex ? '' : 'bg-border'}`} style={{ background: index < progressIndex ? status.color : undefined }} />
                )}
              </div>
            );
          })}
        </div>

        {/* 两栏布局 */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 md:gap-6">
          {/* 左侧 - 订单信息 */}
          <div className="lg:col-span-2 space-y-4 md:space-y-6">
            {/* 服务信息 */}
            <div className="card p-4 md:p-6 hover:shadow-md transition-shadow">
              <h2 className="text-base md:text-lg font-bold text-text-primary mb-4">服务信息</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <p className="text-xs md:text-sm text-text-muted mb-1">服务类型</p>
                  <p className="text-sm md:text-base font-medium">{order.service_name}</p>
                </div>
                <div>
                  <p className="text-xs md:text-sm text-text-muted mb-1">预约时间</p>
                  <p className="text-sm md:text-base font-medium">{order.appointment_date} {order.appointment_time}</p>
                </div>
                <div className="md:col-span-2">
                  <p className="text-xs md:text-sm text-text-muted mb-1">服务地址</p>
                  <p className="text-sm md:text-base font-medium">📍 {order.address}</p>
                </div>
                {order.problem_desc && (
                  <div className="md:col-span-2">
                    <p className="text-xs md:text-sm text-text-muted mb-1">问题描述</p>
                    <p className="text-sm md:text-base bg-bg rounded-[12px] p-3">{order.problem_desc}</p>
                  </div>
                )}
              </div>
            </div>

            {/* 师傅信息 */}
            {order.master_name && (
              <div className="card p-4 md:p-6 hover:shadow-md transition-shadow">
                <h2 className="text-base md:text-lg font-bold text-text-primary mb-4">师傅信息</h2>
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 md:w-16 md:h-16 rounded-full bg-primary-light flex items-center justify-center text-2xl md:text-3xl">
                    👨‍🔧
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <h3 className="text-base md:text-lg font-bold">{order.master_name}</h3>
                      <span className="text-xs px-2 py-0.5 rounded-full bg-success-light text-success font-medium">
                        已认证
                      </span>
                    </div>
                    <div className="flex items-center gap-3 mt-1 text-sm text-text-muted">
                      <span>⭐ {order.master_rating || '4.8'}</span>
                      <span>📞 {order.master_phone || '138****8888'}</span>
                    </div>
                  </div>
                  <a
                    href={`tel:${order.master_phone || '13888888888'}`}
                    className="hidden md:flex w-10 h-10 rounded-full bg-primary-light items-center justify-center text-primary hover:bg-primary hover:text-white transition-colors"
                  >
                    📞
                  </a>
                </div>
              </div>
            )}

            {/* 报价信息 */}
            {order.quote_amount && (
              <div className="card p-4 md:p-6 hover:shadow-md transition-shadow">
                <h2 className="text-base md:text-lg font-bold text-text-primary mb-4">报价详情</h2>
                <div className="space-y-3">
                  <div className="flex justify-between text-sm md:text-base">
                    <span className="text-text-muted">人工费</span>
                    <span>¥{order.quote_amount}</span>
                  </div>
                  <div className="flex justify-between text-sm md:text-base">
                    <span className="text-text-muted">材料费</span>
                    <span>¥{order.material_cost || 0}</span>
                  </div>
                  <div className="border-t border-border pt-3 flex justify-between text-base md:text-lg font-bold">
                    <span>合计</span>
                    <span className="text-primary">¥{(order.quote_amount + (order.material_cost || 0)).toFixed(2)}</span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* 右侧 - 价格汇总 & 操作 */}
          <div className="space-y-4 md:space-y-6">
            {/* 价格卡片 */}
            <div className="card p-4 md:p-6 sticky top-20 hover:shadow-md transition-shadow">
              <h2 className="text-base md:text-lg font-bold text-text-primary mb-4">费用明细</h2>
              <div className="space-y-3">
                <div className="flex justify-between text-sm">
                  <span className="text-text-muted">定金</span>
                  <span>¥{order.deposit_amount || 30}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-text-muted">尾款</span>
                  <span>¥{order.balance_amount || order.actual_amount || 0}</span>
                </div>
                <div className="border-t border-border pt-3 flex justify-between text-lg md:text-xl font-bold">
                  <span>实付金额</span>
                  <span className="text-primary">¥{order.actual_amount || order.deposit_amount || 30}</span>
                </div>
              </div>

              {/* 操作按钮 */}
              <div className="mt-6 space-y-3">
                {order.status === 10 && (
                  <Link
                    href={`/pay/${order.id}/`}
                    className="block w-full btn-primary py-3.5 text-center text-base"
                  >
                    支付定金
                  </Link>
                )}
                {order.status === 50 && (
                  <button
                    onClick={() => router.push(`/orders/${order.id}/quote/`)}
                    className="block w-full btn-primary py-3.5 text-center text-base"
                  >
                    确认报价
                  </button>
                )}
                {order.status === 60 && (
                  <Link
                    href={`/pay/${order.id}/`}
                    className="block w-full btn-primary py-3.5 text-center text-base"
                  >
                    支付尾款
                  </Link>
                )}
                {order.status === 80 && (
                  <Link
                    href={`/orders/${order.id}/review/`}
                    className="block w-full btn-primary py-3.5 text-center text-base"
                  >
                    去评价
                  </Link>
                )}

                {[10, 20].includes(order.status) && (
                  <button
                    onClick={handleCancel}
                    disabled={cancelling}
                    className="block w-full btn-secondary py-3 text-center text-sm"
                  >
                    {cancelling ? '取消中...' : '取消订单'}
                  </button>
                )}

                <Link
                  href={`/orders/${order.id}/warranty/`}
                  className="block w-full text-center text-sm text-primary hover:underline py-2"
                >
                  查看保修卡
                </Link>
              </div>
            </div>

            {/* 客服支持 */}
            <div className="card p-4 md:p-6 hover:shadow-md transition-shadow">
              <h3 className="text-sm md:text-base font-bold text-text-primary mb-2">需要帮助？</h3>
              <p className="text-xs md:text-sm text-text-muted mb-3">如有问题请联系客服</p>
              <a
                href="tel:029-8888-8888"
                className="flex items-center justify-center gap-2 w-full py-3 rounded-[12px] bg-primary-light text-primary font-medium hover:bg-primary hover:text-white transition-colors"
              >
                📞 联系客服
              </a>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
