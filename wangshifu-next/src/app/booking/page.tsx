'use client';

import { useState, useEffect, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import SeoHead from '@/components/SeoHead';
import Loading from '@/components/Loading';
import { isLoggedIn } from '@/lib/auth';
import { getServices, createOrder } from '@/lib/api';
import MapPicker from '@/components/MapPicker';

function BookingContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const serviceId = searchParams.get('service');

  const [services, setServices] = useState([]);
  const [selectedService, setSelectedService] = useState<number | null>(serviceId ? parseInt(serviceId) : null);
  const [address, setAddress] = useState('');
  const [appointmentDate, setAppointmentDate] = useState('');
  const [appointmentTime, setAppointmentTime] = useState('');
  const [problemDesc, setProblemDesc] = useState('');
  const [contactName, setContactName] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isLoggedIn()) {
      router.push('/login/');
      return;
    }
    getServices().then((res: any) => {
      if (res.code === 0) setServices(res.data || []);
      setLoading(false);
    });
  }, [router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!selectedService) {
      setError('请选择服务项目');
      return;
    }
    const svc: any = services.find((s: any) => s.id === selectedService);
    if (!svc) {
      setError('无效的服务选择');
      return;
    }

    setSubmitting(true);
    try {
      const res: any = await createOrder({
        category_id: svc.category_id,
        service_id: svc.id,
        service_name: svc.name,
        address,
        contact_name: contactName,
        contact_phone: contactPhone,
        appointment_date: appointmentDate,
        appointment_time: appointmentTime,
        problem_desc: problemDesc,
      });
      if (res.code === 0) {
        router.push(`/pay/${res.data.order_id}/`);
      } else {
        setError(res.message || '创建订单失败');
      }
    } catch (err: any) {
      setError(err.message || '创建订单失败');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <Loading />;

  return (
    <>
      <SeoHead title="预约上门维修" description="在线预约王师傅维修平台上门维修服务，选择服务品类、预约时间、填写地址。" />
      <div className="max-w-7xl mx-auto px-4 py-6 md:py-10 pb-24">
        {/* 头部 */}
        <div className="mb-6 md:mb-8">
          <Link href="/services/" className="text-sm text-text-muted hover:text-primary transition-colors">
            ← 返回服务列表
          </Link>
          <h1 className="text-xl md:text-2xl font-bold text-text-primary mt-4">
            <span className="text-primary">📅</span> 预约上门维修
          </h1>
          <p className="text-sm text-text-muted mt-1">选择服务、填写信息，30分钟极速上门</p>
        </div>

        {error && (
          <div className="mb-4 md:mb-6 p-3 md:p-4 bg-danger-light text-danger rounded-[12px] text-sm md:text-base">{error}</div>
        )}

        <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-3 gap-4 md:gap-6">
          {/* 左侧 - 表单 */}
          <div className="lg:col-span-2 space-y-4 md:space-y-6">
            {/* 服务选择 */}
            <div className="card p-4 md:p-6 hover:shadow-md transition-shadow">
              <h2 className="text-base md:text-lg font-bold text-text-primary mb-4">1. 选择服务</h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                {services.map((s: any) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setSelectedService(s.id)}
                    className={`p-3 md:p-4 rounded-[12px] text-center border-2 transition-all ${selectedService === s.id ? 'border-primary bg-primary-light text-primary shadow-sm' : 'border-border bg-white text-text-muted hover:bg-bg hover:border-primary/30'}`}
                  >
                    <div className="font-medium text-sm md:text-base truncate">{s.name}</div>
                    <div className="text-primary mt-1 md:mt-2 font-bold text-sm md:text-base">¥{s.base_price}<span className="text-xs text-text-tertiary font-normal">/{s.price_unit}</span></div>
                  </button>
                ))}
              </div>
              {selectedService && (
                <p className="mt-3 text-sm text-primary font-medium">
                  ✓ 已选择：{(services.find((s: any) => s.id === selectedService) as any)?.name}
                </p>
              )}
            </div>

            {/* 地址 */}
            <div className="card p-4 md:p-6 hover:shadow-md transition-shadow">
              <h2 className="text-base md:text-lg font-bold text-text-primary mb-4">2. 服务地址</h2>
              <MapPicker
                address={address}
                onAddressChange={(addr) => setAddress(addr)}
                placeholder="点击地图选点或手动输入详细地址"
              />
            </div>

            {/* 预约时间 */}
            <div className="card p-4 md:p-6 hover:shadow-md transition-shadow">
              <h2 className="text-base md:text-lg font-bold text-text-primary mb-4">3. 预约时间</h2>
              <div className="flex flex-col sm:flex-row gap-3">
                <input
                  type="date"
                  value={appointmentDate}
                  onChange={(e) => setAppointmentDate(e.target.value)}
                  className="input-field flex-1 h-12 text-base"
                  required
                />
                <select
                  value={appointmentTime}
                  onChange={(e) => setAppointmentTime(e.target.value)}
                  className="input-field flex-1 h-12 text-base"
                  required
                >
                  <option value="">选择时段</option>
                  <option value="08:00-12:00">上午 08:00-12:00</option>
                  <option value="12:00-14:00">中午 12:00-14:00</option>
                  <option value="14:00-18:00">下午 14:00-18:00</option>
                  <option value="18:00-22:00">晚上 18:00-22:00</option>
                </select>
              </div>
            </div>

            {/* 问题描述 */}
            <div className="card p-4 md:p-6 hover:shadow-md transition-shadow">
              <h2 className="text-base md:text-lg font-bold text-text-primary mb-4">4. 问题描述</h2>
              <textarea
                value={problemDesc}
                onChange={(e) => setProblemDesc(e.target.value)}
                placeholder="请描述您遇到的问题，方便师傅提前准备工具（选填）"
                rows={4}
                className="input-field w-full resize-none"
              />
            </div>

            {/* 联系人 */}
            <div className="card p-4 md:p-6 hover:shadow-md transition-shadow">
              <h2 className="text-base md:text-lg font-bold text-text-primary mb-4">5. 联系人信息</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  value={contactName}
                  onChange={(e) => setContactName(e.target.value)}
                  placeholder="联系人姓名"
                  className="input-field h-12 text-base"
                  required
                />
                <input
                  type="tel"
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                  placeholder="联系人手机号"
                  className="input-field h-12 text-base"
                  required
                />
              </div>
            </div>
          </div>

          {/* 右侧 - 价格 & 提交 */}
          <div className="space-y-4 md:space-y-6">
            <div className="card p-4 md:p-6 sticky top-20 hover:shadow-md transition-shadow">
              <h2 className="text-base md:text-lg font-bold text-text-primary mb-4">费用说明</h2>
              <div className="space-y-3">
                <div className="flex justify-between text-sm">
                  <span className="text-text-muted">上门定金</span>
                  <span>¥30</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-text-muted">人工费</span>
                  <span>按报价收取</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-text-muted">材料费</span>
                  <span>按实际使用</span>
                </div>
                <div className="border-t border-border pt-3 flex justify-between text-base md:text-lg font-bold">
                  <span>本次支付</span>
                  <span className="text-primary">¥30</span>
                </div>
              </div>

              <div className="mt-6 space-y-3">
                <button
                  type="submit"
                  disabled={submitting || !selectedService}
                  className="w-full btn-primary py-3.5 text-base disabled:opacity-50"
                >
                  {submitting ? '提交中...' : '提交预约（支付定金¥30）'}
                </button>
                <Link href="/services/" className="block text-center text-sm text-text-muted hover:text-primary transition-colors">
                  ← 返回服务列表
                </Link>
              </div>

              <div className="mt-4 text-center text-xs text-text-muted space-y-1">
                <p>🔒 支付安全由平台担保</p>
                <p>未服务全额退款 · 90天质保</p>
              </div>
            </div>

            {/* 服务保障 */}
            <div className="card p-4 md:p-6 hover:shadow-md transition-shadow">
              <h3 className="text-sm md:text-base font-bold text-text-primary mb-3">服务承诺</h3>
              <div className="space-y-3">
                {[
                  { icon: '⚡', title: '30分钟极速上门', desc: '师傅接单后快速到达' },
                  { icon: '🔧', title: '持证师傅', desc: '实名认证，技能考核' },
                  { icon: '💰', title: '价格透明', desc: '先报价后维修' },
                ].map((item, i) => (
                  <div key={i} className="flex items-start gap-3">
                    <div className="text-lg">{item.icon}</div>
                    <div>
                      <p className="text-sm font-medium">{item.title}</p>
                      <p className="text-xs text-text-muted">{item.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </form>
      </div>
    </>
  );
}

export default function BookingPage() {
  return (
    <Suspense fallback={<Loading />}>
      <BookingContent />
    </Suspense>
  );
}
