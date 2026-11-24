'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import SeoHead from '@/components/SeoHead';
import Loading from '@/components/Loading';
import { isLoggedIn } from '@/lib/auth';
import { getOrderDetail, payDeposit, payBalance, Order } from '@/lib/api';

interface PayPageClientProps {
  orderId: number;
}

export default function PayPageClient({ orderId }: PayPageClientProps) {
  const router = useRouter();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [paying, setPaying] = useState(false);
  const [error, setError] = useState('');
  const [payMethod, setPayMethod] = useState<'wechat' | 'mock'>('wechat');

  useEffect(() => {
    if (!isLoggedIn()) {
      router.push('/login/');
      return;
    }
    loadOrder();
  }, [orderId, router]);

  const loadOrder = () => {
    setLoading(true);
    getOrderDetail(orderId)
      .then((res: any) => {
        if (res.code === 0) {
          setOrder(res.data || null);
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

  const handlePay = async () => {
    setError('');
    setPaying(true);

    try {
      let res: any;
      if (order?.status === 10) {
        res = await payDeposit(orderId);
      } else if (order?.status === 60) {
        res = await payBalance(orderId);
      } else {
        setError('当前订单状态不支持支付');
        setPaying(false);
        return;
      }

      if (res.code !== 0) {
        // 支付未配置时不再进入“模拟支付”，直接引导线下渠道，避免伪造支付成功
        if (res.code === 1009) {
          setError('线上支付暂未开通，请联系客服 13259955338 线下支付');
          setPaying(false);
          return;
        }
        setError(res.message || '支付下单失败');
        setPaying(false);
        return;
      }

      const payData = res.data;
      const isWechat = /MicroMessenger/i.test(navigator.userAgent);

      if (isWechat && (window as any).WeixinJSBridge) {
        (window as any).WeixinJSBridge.invoke(
          'getBrandWCPayRequest',
          {
            appId: payData.appId,
            timeStamp: payData.timeStamp,
            nonceStr: payData.nonceStr,
            package: payData.package,
            signType: payData.signType,
            paySign: payData.paySign,
          },
          (wxRes: any) => {
            if (wxRes.err_msg === 'get_brand_wcpay_request:ok') {
              router.push('/pay/success/?order_id=' + orderId);
            } else if (wxRes.err_msg === 'get_brand_wcpay_request:cancel') {
              setError('用户取消支付');
              setPaying(false);
            } else {
              setError('支付失败：' + wxRes.err_msg);
              setPaying(false);
            }
          }
        );
      } else {
        setError('请在微信中打开页面完成支付，或联系客服线下支付');
        setPaying(false);
      }
    } catch (err: any) {
      const msg = String(err?.message || '');
      if (msg.includes('未配置')) {
        setError('线上支付暂未开通，请联系客服 13259955338 线下支付');
        setPaying(false);
        return;
      }
      setError(msg || '支付请求失败');
      setPaying(false);
    }
  };

  if (loading) return <Loading />;

  if (error && !order) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-10 text-center">
        <div className="text-4xl mb-3">💳</div>
        <p className="text-text-muted mb-4">{error}</p>
        <Link href="/orders/" className="btn-primary px-6">返回订单列表</Link>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-10 text-center">
        <p className="text-text-muted">订单不存在</p>
        <Link href="/orders/" className="btn-primary mt-4 inline-block px-6">返回订单列表</Link>
      </div>
    );
  }

  const isDeposit = order.status === 10;
  const isBalance = order.status === 60;
  const payAmount = isDeposit ? (order.deposit_amount || 30) : ((order.actual_amount || 0) - (order.deposit_amount || 0));

  if (!isDeposit && !isBalance) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-10 text-center">
        <p className="text-text-muted">该订单无需支付</p>
        <Link href={`/orders/${orderId}/`} className="btn-primary mt-4 inline-block px-6">查看订单详情</Link>
      </div>
    );
  }

  return (
    <>
      <SeoHead title="订单支付" description="王师傅维修平台订单支付" noIndex />
      <div className="max-w-7xl mx-auto px-4 py-6 md:py-10 pb-24">
        {/* 头部 */}
        <div className="text-center mb-8 md:mb-12">
          <div className="text-5xl md:text-6xl mb-3">💳</div>
          <h1 className="text-xl md:text-2xl font-bold">{isDeposit ? '支付定金' : '支付尾款'}</h1>
          <p className="text-sm text-text-muted mt-2">安全支付，平台担保</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-4 md:gap-6">
          {/* 左侧 - 订单信息 */}
          <div className="lg:col-span-3 space-y-4 md:space-y-6">
            <div className="card p-4 md:p-6 hover:shadow-md transition-shadow">
              <h2 className="text-base md:text-lg font-bold text-text-primary mb-4">订单信息</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <p className="text-xs md:text-sm text-text-muted mb-1">订单号</p>
                  <p className="text-sm md:text-base font-medium">{order.order_no}</p>
                </div>
                <div>
                  <p className="text-xs md:text-sm text-text-muted mb-1">服务</p>
                  <p className="text-sm md:text-base font-medium">{order.service_name}</p>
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

            <div className="card p-4 md:p-6 hover:shadow-md transition-shadow">
              <h2 className="text-base md:text-lg font-bold text-text-primary mb-4">费用明细</h2>
              <div className="space-y-3">
                <div className="flex justify-between text-sm md:text-base">
                  <span className="text-text-muted">定金</span>
                  <span>¥{order.deposit_amount || 30}</span>
                </div>
                <div className="flex justify-between text-sm md:text-base">
                  <span className="text-text-muted">尾款</span>
                  <span>¥{order.balance_amount || order.actual_amount || 0}</span>
                </div>
                <div className="border-t border-border pt-3 flex justify-between text-base md:text-lg font-bold">
                  <span>应付总额</span>
                  <span className="text-primary">¥{order.actual_amount || order.deposit_amount || 30}</span>
                </div>
              </div>
            </div>
          </div>

          {/* 右侧 - 支付面板 */}
          <div className="lg:col-span-2 space-y-4 md:space-y-6">
            <div className="card p-4 md:p-6 sticky top-20 hover:shadow-md transition-shadow">
              <div className="text-center mb-6">
                <p className="text-sm text-text-muted mb-1">支付金额</p>
                <p className="text-4xl md:text-5xl font-bold text-primary">¥{payAmount.toFixed(2)}</p>
                {isDeposit && (
                  <p className="text-xs md:text-sm text-text-muted mt-2">定金 ¥30，完工后根据报价支付尾款</p>
                )}
              </div>

              {/* 支付方式 */}
              <div className="space-y-2 mb-6">
                <p className="text-sm font-medium text-text-primary mb-2">支付方式</p>
                <div className="flex items-center gap-3 p-3 rounded-[12px] border-2 border-primary bg-primary-light">
                  <span className="text-2xl">💬</span>
                  <div className="flex-1">
                    <p className="text-sm font-medium">微信支付</p>
                    <p className="text-xs text-text-muted">推荐</p>
                  </div>
                  <div className="w-5 h-5 rounded-full border-2 border-primary flex items-center justify-center">
                    <div className="w-3 h-3 rounded-full bg-primary" />
                  </div>
                </div>
              </div>

              {error && (
                <div className="mb-4 p-3 bg-danger-light text-danger rounded-lg text-sm text-center">
                  {error}
                </div>
              )}

              {payMethod === 'wechat' ? (
                <button
                  onClick={handlePay}
                  disabled={paying}
                  className="w-full btn-primary py-3.5 text-base disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  <span>💬</span>
                  {paying ? '正在调起支付...' : (isDeposit ? '微信支付定金' : '微信支付尾款')}
                </button>
              ) : (
                <div className="space-y-3">
                  <div className="p-3 bg-warning-light rounded-lg text-sm text-primary">
                    线上支付尚未开通。可致电 13259955338 由客服协助完成付款，平台担保、未服务全额退款。
                  </div>
                  <a
                    href="tel:13259955338"
                    className="w-full btn-primary py-3.5 text-base flex items-center justify-center gap-2"
                  >
                    电话联系客服付款
                  </a>
                </div>
              )}

              <div className="mt-4 text-center text-xs text-text-muted">
                <p>🔒 支付安全由平台担保，未服务全额退款</p>
              </div>
            </div>

            {/* 联系客服 */}
            <div className="card p-4 md:p-6 hover:shadow-md transition-shadow">
              <h3 className="text-sm md:text-base font-bold text-text-primary mb-3">遇到问题？</h3>
              <a
                href="tel:13259955338"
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
