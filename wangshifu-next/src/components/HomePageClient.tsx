'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { getCategories, getNearbyMasters, Category, Master } from '@/lib/api';
import Loading from '@/components/Loading';
import HomeMap from '@/components/HomeMap';

const CATEGORY_COLORS: Record<string, string> = {
  '水电维修': '#1677FF', '管道疏通': '#00B578', '卫浴洁具': '#13C2C2',
  '防水补漏': '#FF8C00', '门窗维修': '#722ED1', '墙面地面': '#EB2F96',
  '吊顶维修': '#FAAD14', '家具维修': '#F05A28', '安装服务': '#52C41A',
};

const EMERGENCY_SERVICES = [
  { icon: '🚿', name: '管道疏通', color: '#00B578' },
  { icon: '⚡', name: '水电急修', color: '#1677FF' },
  { icon: '🔑', name: '开锁换锁', color: '#722ED1' },
  { icon: '💧', name: '漏水检测', color: '#F05A28' },
];

const TRUST_ITEMS = [
  { icon: '🛡️', title: '平台担保', desc: '资金托管' },
  { icon: '⏱️', title: '30分钟上门', desc: '极速响应' },
  { icon: '🔧', title: '持证师傅', desc: '实名认证' },
  { icon: '🔄', title: '90天质保', desc: '免费返修' },
];

export default function HomePageClient() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [masters, setMasters] = useState<Master[]>([]);
  const [loading, setLoading] = useState(true);
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [locationError, setLocationError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    getCategories()
      .then((res: any) => {
        if (res.code === 0) setCategories(res.data || []);
      })
      .catch(() => {
        setCategories([
          { id: 1, name: '水电维修', icon: '💧', color: '#1677ff', sort_order: 1 },
          { id: 2, name: '管道疏通', icon: '🚿', color: '#4096ff', sort_order: 2 },
          { id: 3, name: '卫浴洁具', icon: '🛁', color: '#52c41a', sort_order: 3 },
          { id: 4, name: '防水补漏', icon: '🌧️', color: '#faad14', sort_order: 4 },
          { id: 5, name: '门窗维修', icon: '🚪', color: '#ff8c00', sort_order: 5 },
          { id: 6, name: '墙面地面', icon: '🏠', color: '#ff6b35', sort_order: 6 },
          { id: 7, name: '吊顶维修', icon: '🏗️', color: '#722ed1', sort_order: 7 },
          { id: 8, name: '家具维修', icon: '🪑', color: '#eb2f96', sort_order: 8 },
          { id: 9, name: '安装服务', icon: '🔧', color: '#13c2c2', sort_order: 9 },
        ]);
      });
  }, []);

  const loadMasters = useCallback(() => {
    if (!userLocation) return;
    getNearbyMasters(userLocation.lat, userLocation.lng, 5)
      .then((res: any) => {
        if (res.code === 0) setMasters(res.data || []);
      })
      .catch(() => setMasters([]));
  }, [userLocation]);

  useEffect(() => { loadMasters(); }, [loadMasters]);

  const requestLocation = () => {
    if (!navigator.geolocation) {
      setLocationError('浏览器不支持定位');
      setUserLocation({ lat: 34.3416, lng: 108.9398 });
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => { setUserLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude }); setLocationError(''); },
      () => { setLocationError('定位失败，使用默认位置（西安市中心）'); setUserLocation({ lat: 34.3416, lng: 108.9398 }); },
      { timeout: 10000 }
    );
  };

  useEffect(() => { requestLocation(); setLoading(false); }, []);

  if (loading) return <Loading />;

  const onlineCount = masters.filter(m => m.is_working).length;

  return (
    <div className="pb-24 md:pb-0">
      {/* 信任色带 */}
      <div className="trust-bar">
        <div className="max-w-7xl mx-auto flex items-center justify-center gap-6">
          <span className="inline-flex items-center gap-1">🔒 平台担保</span>
          <span className="opacity-50 hidden sm:inline" aria-hidden="true">·</span>
          <span>持证师傅</span>
          <span className="opacity-50 hidden sm:inline" aria-hidden="true">·</span>
          <span>90天质保</span>
          <span className="opacity-50 hidden sm:inline" aria-hidden="true">·</span>
          <span>不满意退款</span>
        </div>
      </div>

      {/* 首屏 Hero - 桌面端全宽 */}
      <section className="bg-white px-4 pt-8 pb-10 md:pt-12 md:pb-16">
        <div className="max-w-7xl mx-auto">
          <div className="grid md:grid-cols-2 gap-8 items-center">
            {/* 左侧文字 */}
            <div>
              <h1 className="text-[32px] md:text-[42px] leading-tight font-bold text-text-primary tracking-tight">
                西安专业上门维修
                <span className="block text-primary mt-1">30分钟极速响应</span>
              </h1>
              <p className="text-base text-text-muted mt-4 max-w-lg">
                9大品类 · 50+维修项目 · 专业持证师傅 · 价格透明 · 90天质保
              </p>
              
              {/* 搜索框 - 桌面端更大 */}
              <div className="mt-6 relative max-w-xl">
                <div className="absolute left-4 top-1/2 -translate-y-1/2 text-text-tertiary text-lg" aria-hidden="true">🔍</div>
                <input
                  type="text"
                  placeholder="搜索维修项目"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="input-field pl-12 pr-24 h-14 text-base"
                />
                <Link
                  href={searchQuery ? `/services/?q=${encodeURIComponent(searchQuery)}` : '/services/'}
                  className="absolute right-2 top-1/2 -translate-y-1/2 bg-primary text-white px-6 py-2.5 rounded-[10px] text-base font-medium hover:bg-primary-dark transition-colors"
                >
                  搜索
                </Link>
              </div>

              {/* 紧急服务 - 桌面端横向 */}
              <div className="mt-6 flex flex-wrap gap-3">
                {EMERGENCY_SERVICES.map((svc, i) => (
                  <Link
                    key={i}
                    href={`/services/?emergency=${encodeURIComponent(svc.name)}`}
                    className="flex items-center gap-2 px-5 py-3 rounded-[12px] text-white text-sm font-medium hover:shadow-lg transition-shadow"
                    style={{ background: `linear-gradient(135deg, ${svc.color} 0%, ${svc.color}dd 100%)` }}
                  >
                    <span className="text-lg" aria-hidden="true">{svc.icon}</span>
                    <span>{svc.name}</span>
                  </Link>
                ))}
              </div>
            </div>

            {/* 右侧装饰 - 桌面端显示 */}
            <div className="hidden md:flex items-center justify-center">
              <div className="relative w-full max-w-md aspect-square">
                <div className="absolute inset-0 bg-gradient-to-br from-primary/10 to-accent/10 rounded-[24px]"></div>
                <div className="absolute inset-4 bg-white rounded-[20px] shadow-xl flex items-center justify-center">
                  <div className="text-center p-8">
                    <div className="text-6xl mb-4">🔧</div>
                    <h3 className="text-xl font-bold text-text-primary">专业维修团队</h3>
                    <p className="text-sm text-text-muted mt-2">覆盖西安全城</p>
                    <div className="mt-4 flex justify-center gap-4 text-sm">
                      <div className="text-center">
                        <div className="text-2xl font-bold text-primary">9</div>
                        <div className="text-xs text-text-muted">服务品类</div>
                      </div>
                      <div className="text-center">
                        <div className="text-2xl font-bold text-success">40+</div>
                        <div className="text-xs text-text-muted">维修项目</div>
                      </div>
                      <div className="text-center">
                        <div className="text-2xl font-bold text-warning">7</div>
                        <div className="text-xs text-text-muted">主城覆盖</div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 服务品类 - 桌面端更大宫格 */}
      <section className="px-4 py-8 md:py-12 bg-bg">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl md:text-2xl font-bold text-text-primary">服务品类</h2>
            <Link href="/services/" className="text-sm text-primary font-medium hover:underline">查看全部 →</Link>
          </div>
          <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-9 gap-3 md:gap-4">
            {categories.slice(0, 10).map((cat) => (
              <Link
                key={cat.id}
                href={`/services/?category=${cat.id}`}
                className="flex flex-col items-center gap-3 p-3 rounded-[16px] hover:bg-white hover:shadow-md transition-all"
              >
                <div
                  className="w-14 h-14 md:w-16 md:h-16 rounded-[14px] flex items-center justify-center text-2xl"
                  style={{ background: `${cat.color || CATEGORY_COLORS[cat.name] || '#F05A28'}15` }}
                >
                  <span aria-hidden="true">{cat.icon}</span>
                </div>
                <span className="text-xs md:text-sm text-text-muted text-center leading-tight font-medium">{cat.name}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 信任背书 - 桌面端4列 */}
      <section className="px-4 py-10 md:py-14 bg-white">
        <div className="max-w-7xl mx-auto">
          <h2 className="text-xl md:text-2xl font-bold text-text-primary text-center mb-8">为什么选择王师傅维修</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            {TRUST_ITEMS.map((item, i) => (
              <div key={i} className="flex flex-col items-center text-center p-6 rounded-[16px] bg-bg hover:shadow-md transition-all">
                <div className="text-4xl mb-4" aria-hidden="true">{item.icon}</div>
                <h3 className="text-base font-semibold text-text-primary">{item.title}</h3>
                <p className="text-sm text-text-muted mt-1">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 师傅地图区 */}
      <section className="px-4 py-8 md:py-12 bg-bg">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl md:text-2xl font-bold text-text-primary flex items-center gap-2">
              <span className="text-primary">📍</span> 附近师傅实时位置
            </h2>
            <div className="flex items-center gap-3">
              <span className="text-sm text-text-muted">
                <span className="inline-block w-2.5 h-2.5 rounded-full bg-success mr-2 animate-pulse-dot"></span>
                {onlineCount}位师傅在线
              </span>
              <button onClick={requestLocation} className="text-sm text-primary font-medium hover:underline">刷新位置</button>
            </div>
          </div>

          {locationError && (
            <div className="mb-4 p-3 bg-warning-light text-warning text-sm rounded-[12px]">
              {locationError}
            </div>
          )}

          {masters.length > 0 && userLocation ? (
            <div className="rounded-[16px] overflow-hidden shadow-lg">
              <HomeMap masters={masters} />
            </div>
          ) : (
            <div className="w-full h-64 md:h-80 bg-white rounded-[16px] flex flex-col items-center justify-center text-text-tertiary border border-dashed border-border">
              <div className="text-4xl mb-3" aria-hidden="true">🗺️</div>
              <p className="text-sm">{!userLocation ? '正在获取位置...' : '附近暂无师傅在线'}</p>
            </div>
          )}
        </div>
      </section>

      {/* 推荐师傅 - 桌面端网格 */}
      <section className="px-4 py-8 md:py-12 bg-white">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl md:text-2xl font-bold text-text-primary">推荐师傅</h2>
            <Link href="/masters/" className="text-sm text-primary font-medium hover:underline">查看全部 →</Link>
          </div>

          {masters.length === 0 ? (
            <div className="text-center py-12 text-text-tertiary bg-bg rounded-[16px]">
              <div className="text-4xl mb-3">👨‍🔧</div>
              <p className="text-base">附近暂无师傅，正在为您匹配...</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4">
              {masters.slice(0, 10).map((master, idx) => (
                <Link
                  key={master.id}
                  href={`/masters/${master.id}/`}
                  className="bg-bg rounded-[16px] p-4 hover:shadow-lg transition-all hover:-translate-y-1"
                >
                  <div className="relative mx-auto w-16 h-16">
                    <div className="w-16 h-16 rounded-full bg-primary-light flex items-center justify-center text-3xl">
                      👨‍🔧
                    </div>
                    {master.is_working && (
                      <span className="absolute bottom-0 right-0 w-4 h-4 rounded-full bg-success border-2 border-white"></span>
                    )}
                  </div>
                  <p className="text-center text-base font-semibold mt-3 truncate">{master.real_name}</p>
                  <div className="flex items-center justify-center gap-1 mt-2">
                    <span className="text-xs px-2 py-0.5 rounded-full bg-primary-light text-primary font-medium">
                      {['认证', '铜牌', '银牌', '金牌'][master.level - 1] || '认证'}
                    </span>
                  </div>
                  <div className="flex items-center justify-center gap-3 mt-2 text-sm text-text-muted">
                    <span>⭐ {master.rating}</span>
                    <span>{master.total_orders}单</span>
                  </div>
                  {master.distance && (
                    <p className="text-center text-xs text-primary font-medium mt-2">{master.distance}km</p>
                  )}
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 用户评价 */}
      <section className="px-4 py-8 md:py-12 bg-bg">
        <div className="max-w-7xl mx-auto">
          <h2 className="text-xl md:text-2xl font-bold text-text-primary mb-6">用户评价</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { name: '张女士', service: '管道疏通', rating: 5, content: '师傅来得特别快，20分钟就到了！问题诊断准确，收费透明，没有任何隐形费用，强烈推荐！' },
              { name: '李先生', service: '水电维修', rating: 5, content: '晚上十点多家里突然断电，师傅半小时内赶到，技术过硬，很快就修好了。晚上加急也没有乱要价。' },
              { name: '王女士', service: '防水补漏', rating: 5, content: '卫生间漏水困扰了好久，师傅检查得很仔细，找到真正漏点，修完后90天质保，目前没问题。' },
              { name: '赵先生', service: '门窗维修', rating: 4, content: '师傅态度很好，手艺也不错，就是稍微来晚了一点，整体还是很满意的，下次还会找王师傅。' },
            ].map((review, i) => (
              <div key={i} className="card p-5 hover:shadow-lg transition-shadow">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-10 h-10 rounded-full bg-warning-light flex items-center justify-center text-sm">👤</div>
                  <div>
                    <p className="text-sm font-medium">{review.name}</p>
                    <div className="flex items-center gap-0.5">
                      {[...Array(5)].map((_, s) => (
                        <span key={s} className={`text-sm ${s < review.rating ? 'text-warning' : 'text-border'}`}>★</span>
                      ))}
                    </div>
                  </div>
                  <span className="ml-auto text-xs px-2.5 py-1 rounded-full bg-warning-light text-primary font-medium">{review.service}</span>
                </div>
                <p className="text-sm text-text-muted leading-relaxed">{review.content}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 底部固定CTA - 移动端 */}
      <div className="bottom-cta md:hidden">
        <div className="flex gap-3 max-w-7xl mx-auto">
          <a href="tel:029-8888-8888" className="btn-secondary flex-1 flex items-center justify-center gap-2 py-3">
            <span>📞</span>
            <span className="text-sm">紧急电话</span>
          </a>
          <Link href="/booking/" className="btn-primary flex-[2] text-center py-3 text-base">
            立即预约维修
          </Link>
        </div>
      </div>

      {/* 桌面端底部CTA */}
      <section className="hidden md:block px-4 py-12 bg-white border-t border-border">
        <div className="max-w-7xl mx-auto text-center">
          <h2 className="text-2xl font-bold text-text-primary mb-4">需要维修服务？</h2>
          <p className="text-text-muted mb-6">立即预约，专业师傅30分钟内上门</p>
          <div className="flex justify-center gap-4">
            <a href="tel:029-8888-8888" className="btn-secondary px-8 py-3 text-base">
              📞 电话咨询
            </a>
            <Link href="/booking/" className="btn-primary px-8 py-3 text-base">
              立即预约维修
            </Link>
          </div>
        </div>
      </section>

      {/* GEO SEO 文本 */}
      <section className="px-4 py-8 bg-white border-t border-border">
        <div className="max-w-7xl mx-auto">
          <article className="text-sm text-text-muted leading-relaxed">
            <h4 className="text-base font-bold text-text-muted mb-3">西安上门维修服务</h4>
            <p>
              王师傅维修平台深耕西安本地市场，为雁塔区、未央区、碑林区、莲湖区、新城区、灞桥区、长安区等区域的居民和企业提供专业上门维修服务。我们的服务涵盖水电维修、管道疏通、卫浴洁具维修更换、防水补漏、门窗维修、墙面地面翻新、吊顶维修、家具维修、灯具及五金安装等9大品类，累计服务超过50个项目。
            </p>
            <p className="mt-2">
              无论您是需要紧急的水管爆裂抢修、马桶疏通，还是计划性的旧房翻新、墙面翻新，王师傅维修都能为您提供及时、专业、价格透明的上门服务。所有师傅均经过实名认证和技能考核，服务完成后享受90天质保，同一问题免费返修。
            </p>
            <p className="text-text-tertiary mt-2">
              服务区域：西安市雁塔区、未央区、碑林区、莲湖区、新城区、灞桥区、长安区、阎良区、临潼区、高陵区、鄠邑区、蓝田县、周至县。
            </p>
          </article>
        </div>
      </section>
    </div>
  );
}