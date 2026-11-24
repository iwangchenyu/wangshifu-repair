'use client';

import { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import SeoHead from '@/components/SeoHead';

function FailContent() {
  const searchParams = useSearchParams();
  const orderId = searchParams.get('order_id');
  const reason = searchParams.get('reason') || '支付未完成';

  return (
    <>
      <SeoHead title="支付失败" noIndex />
      <div className="min-h-screen bg-bg flex items-center justify-center px-4 py-8 md:py-12">
        <div className="max-w-xl w-full text-center">
          {/* 失败图标 */}
          <div className="w-24 h-24 md:w-32 md:h-32 rounded-full bg-danger-light flex items-center justify-center text-5xl md:text-6xl mx-auto mb-6">
            ❌
          </div>
          <h1 className="text-2xl md:text-3xl font-bold text-danger mb-2">支付失败</h1>
          <p className="text-sm md:text-base text-text-muted mb-8">{reason}</p>

          {/* 解决建议 */}
          <div className="card p-5 md:p-6 text-left mb-8 max-w-md mx-auto">
            <h3 className="text-base md:text-lg font-bold text-text-primary mb-4">您可以尝试以下方法</h3>
            <div className="space-y-3">
              <div className="flex items-start gap-3">
                <div className="w-6 h-6 rounded-full bg-primary-light flex items-center justify-center text-xs text-primary font-bold flex-shrink-0 mt-0.5">1</div>
                <p className="text-sm text-text-muted">检查网络连接是否正常</p>
              </div>
              <div className="flex items-start gap-3">
                <div className="w-6 h-6 rounded-full bg-primary-light flex items-center justify-center text-xs text-primary font-bold flex-shrink-0 mt-0.5">2</div>
                <p className="text-sm text-text-muted">确认微信账户余额或银行卡余额充足</p>
              </div>
              <div className="flex items-start gap-3">
                <div className="w-6 h-6 rounded-full bg-primary-light flex items-center justify-center text-xs text-primary font-bold flex-shrink-0 mt-0.5">3</div>
                <p className="text-sm text-text-muted">更换支付方式后重试</p>
              </div>
              <div className="flex items-start gap-3">
                <div className="w-6 h-6 rounded-full bg-primary-light flex items-center justify-center text-xs text-primary font-bold flex-shrink-0 mt-0.5">4</div>
                <p className="text-sm text-text-muted">如仍无法支付，请联系客服协助</p>
              </div>
            </div>
          </div>

          {/* 操作按钮 */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-md mx-auto">
            {orderId && (
              <Link href={`/pay/${orderId}/`} className="btn-primary py-3.5 text-center text-base">
                重新支付
              </Link>
            )}
            <Link href="/orders/" className="btn-secondary py-3.5 text-center">
              返回订单列表
            </Link>
          </div>
          <Link href="/" className="block text-center text-sm text-text-muted hover:text-primary transition-colors mt-4">
            返回首页
          </Link>

          {/* 联系客服 */}
          <div className="mt-8 md:mt-10 p-4 md:p-5 bg-white rounded-[16px] shadow-card max-w-md mx-auto">
            <h3 className="text-sm font-bold text-text-primary mb-2">需要帮助？</h3>
            <p className="text-xs text-text-muted mb-3">如有问题请联系客服</p>
            <a
              href="tel:029-8888-8888"
              className="flex items-center justify-center gap-2 w-full py-3 rounded-[12px] bg-primary-light text-primary font-medium hover:bg-primary hover:text-white transition-colors"
            >
              📞 联系客服
            </a>
          </div>
        </div>
      </div>
    </>
  );
}

export default function PayFailPage() {
  return (
    <Suspense fallback={<div className="text-center py-12">加载中...</div>}>
      <FailContent />
    </Suspense>
  );
}
