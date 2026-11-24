'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import SeoHead from '@/components/SeoHead';
import Loading from '@/components/Loading';
import { isLoggedIn } from '@/lib/auth';
import { getOrderDetail, createReview, Order } from '@/lib/api';
import { toast } from '@/components/Toast';

interface ReviewClientProps {
  orderId: number;
}

export default function ReviewClient({ orderId }: ReviewClientProps) {
  const router = useRouter();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [score, setScore] = useState(5);
  const [content, setContent] = useState('');
  const [images, setImages] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (!isLoggedIn()) {
      router.push('/login/');
      return;
    }
    if (!orderId) {
      setError('订单ID无效');
      setLoading(false);
      return;
    }
    getOrderDetail(orderId)
      .then((res: any) => {
        if (res.code === 0) {
          setOrder(res.data || null);
          if (res.data?.status !== 80) {
            setError('该订单当前状态不可评价');
          }
        } else {
          setError(res.message || '获取订单信息失败');
        }
        setLoading(false);
      })
      .catch((err: any) => {
        setError(err.message || '获取订单信息失败');
        setLoading(false);
      });
  }, [orderId, router]);

  const handleStarClick = (star: number) => {
    setScore(star);
  };

  const handleImageAdd = () => {
    if (images.length >= 6) {
      toast('最多上传6张图片');
      return;
    }
    // 模拟图片上传 - 实际对接微信JS-SDK上传或OSS
    const mockUrl = `https://xiu.iwangshifu.com/uploads/review_${Date.now()}_${images.length}.jpg`;
    setImages([...images, mockUrl]);
  };

  const handleImageRemove = (index: number) => {
    setImages(images.filter((_, i) => i !== index));
  };

  const handleSubmit = () => {
    if (score === 0) {
      toast('请选择评分');
      return;
    }
    if (content.trim().length < 5) {
      toast('评价内容至少5个字');
      return;
    }
    setSubmitting(true);
    createReview(orderId, { score, content: content.trim(), images: images.length > 0 ? images : undefined })
      .then((res: any) => {
        if (res.code === 0) {
          setSubmitted(true);
        } else {
          toast(res.message || '提交评价失败');
        }
      })
      .catch((err: any) => toast(err.message || '提交评价失败'))
      .finally(() => setSubmitting(false));
  };

  if (loading) return <Loading />;

  if (submitted) {
    return (
      <>
        <SeoHead title="评价成功" />
        <div className="px-4 py-12 max-w-2xl mx-auto text-center">
          <div className="text-5xl mb-4">🎉</div>
          <h2 className="text-lg font-bold mb-2">评价提交成功</h2>
          <p className="text-sm text-text-muted mb-6">感谢您的评价，您的反馈将帮助我们提升服务质量</p>
          <div className="flex flex-col gap-2 max-w-xs mx-auto">
            <Link href="/orders/" className="btn-primary py-2.5 text-sm">查看我的订单</Link>
            <Link href="/" className="py-2.5 text-sm text-text-muted">返回首页</Link>
          </div>
        </div>
      </>
    );
  }

  if (error || !order) {
    return (
      <>
        <SeoHead title="评价" />
        <div className="px-4 py-12 max-w-2xl mx-auto text-center">
          <div className="text-4xl mb-3">⚠️</div>
          <p className="text-text-muted text-sm mb-4">{error || '订单不存在'}</p>
          <Link href="/orders/" className="btn-primary text-sm inline-block">返回订单列表</Link>
        </div>
      </>
    );
  }

  const scoreLabels = ['', '非常不满意', '不满意', '一般', '满意', '非常满意'];

  return (
    <>
      <SeoHead title="评价服务" description={`对订单 ${order.order_no} 的维修服务进行评价。`} />
      <div className="px-4 py-6 max-w-2xl mx-auto pb-24">
        {/* 订单概要 */}
        <div className="card mb-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-text-tertiary">订单号：{order.order_no}</span>
            <span className="text-xs px-2 py-0.5 rounded-full bg-success-light text-success">已完成</span>
          </div>
          <h3 className="font-medium text-sm">{order.service_name}</h3>
          <p className="text-xs text-text-muted mt-1">📍 {order.address}</p>
        </div>

        {/* 评分 */}
        <div className="card mb-4">
          <h3 className="font-medium text-sm mb-3">服务评分</h3>
          <div className="flex items-center gap-2 mb-2">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                onClick={() => handleStarClick(star)}
                className="text-3xl transition-all hover:scale-110"
              >
                <span className={star <= score ? 'text-primary' : 'text-gray-300'}>★</span>
              </button>
            ))}
          </div>
          <p className="text-sm text-text-muted">{scoreLabels[score]}</p>
        </div>

        {/* 评价内容 */}
        <div className="card mb-4">
          <h3 className="font-medium text-sm mb-3">评价内容</h3>
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="请说说师傅的服务态度、维修质量、到场速度等..."
            className="input-field min-h-[120px] resize-none"
            maxLength={500}
          />
          <p className="text-xs text-text-tertiary text-right mt-1">{content.length}/500</p>
        </div>

        {/* 上传图片 */}
        <div className="card mb-4">
          <h3 className="font-medium text-sm mb-3">上传图片（选填，最多6张）</h3>
          <div className="flex flex-wrap gap-2">
            {images.map((url, index) => (
              <div key={index} className="relative w-20 h-20 rounded-lg overflow-hidden bg-bg">
                <div className="w-full h-full flex items-center justify-center text-text-tertiary text-xs">
                  📷 图片{index + 1}
                </div>
                <button
                  onClick={() => handleImageRemove(index)}
                  className="absolute top-0 right-0 w-5 h-5 bg-danger text-white rounded-bl-lg text-xs flex items-center justify-center"
                >
                  ×
                </button>
              </div>
            ))}
            {images.length < 6 && (
              <button
                onClick={handleImageAdd}
                className="w-20 h-20 border-2 border-dashed border-border rounded-lg flex items-center justify-center text-text-tertiary hover:border-primary transition-all"
              >
                <span className="text-2xl">+</span>
              </button>
            )}
          </div>
        </div>

        {/* 提交按钮 */}
        <button
          onClick={handleSubmit}
          disabled={submitting}
          className="btn-primary w-full py-3 text-sm"
        >
          {submitting ? '提交中...' : '提交评价'}
        </button>

        <Link href={`/orders/${orderId}/`} className="block text-center text-sm text-text-muted py-2 mt-2">
          ← 返回订单详情
        </Link>
      </div>
    </>
  );
}
