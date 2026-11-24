'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import SeoHead from '@/components/SeoHead';
import Loading from '@/components/Loading';
import { getNearbyMasters, Master } from '@/lib/api';

interface MasterDetailClientProps {
  id: number;
}

export default function MasterDetailClient({ id }: MasterDetailClientProps) {
  const [master, setMaster] = useState<Master | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!id) {
      setError('师傅ID无效');
      setLoading(false);
      return;
    }

    setLoading(true);
    // 用默认西安位置获取附近师傅列表，筛选出目标师傅
    getNearbyMasters(34.3416, 108.9398, 50)
      .then((res: any) => {
        if (res.code === 0) {
          const list = res.data || [];
          const found = list.find((m: Master) => m.id === id);
          if (found) {
            setMaster(found);
          } else {
            setError('未找到该师傅信息');
          }
        } else {
          setError(res.message || '获取师傅信息失败');
        }
        setLoading(false);
      })
      .catch(() => {
        setError('网络错误，请稍后重试');
        setLoading(false);
      });
  }, [id]);

  if (loading) return <Loading />;
  if (error || !master) {
    return (
      <>
        <SeoHead title="师傅详情" />
        <div className="max-w-7xl mx-auto px-4 py-10 text-center">
          <div className="text-4xl mb-3">😵</div>
          <p className="text-text-muted">{error || '师傅不存在'}</p>
          <Link href="/masters/" className="btn-primary mt-4 inline-block px-6">
            返回师傅列表
          </Link>
        </div>
      </>
    );
  }

  const levelLabels = ['认证', '铜牌', '银牌', '金牌'];
  const levelColors = ['bg-bg text-gray-600', 'bg-orange-100 text-orange-600', 'bg-bg text-gray-700', 'bg-yellow-100 text-yellow-700'];

  // 模拟技能数据
  const skills = ['水电维修', '管道疏通', '卫浴安装', '电路检修'];
  const reviews = [
    { user: '张女士', rating: 5, content: '师傅很专业，上门速度快，修好了漏水问题，价格也很公道。', date: '2024-12-15' },
    { user: '李先生', rating: 5, content: '王师傅手艺好，态度也好，下次还会找。', date: '2024-12-10' },
    { user: '王女士', rating: 4, content: '修得不错，就是来得稍微晚了点。', date: '2024-12-05' },
  ];

  return (
    <>
      <SeoHead
        title={`${master.real_name}师傅 - 西安上门维修`}
        description={`${master.real_name}师傅，${levelLabels[master.level - 1]}认证，评分${master.rating}分，累计接单${master.total_orders}单。擅长${master.home_address}周边${master.service_area}公里范围内的上门维修服务。`}
      />
      
      <div className="max-w-7xl mx-auto px-4 py-6 md:py-10 pb-24">
        {/* 返回导航 */}
        <div className="mb-6 md:mb-8">
          <Link href="/masters/" className="text-sm text-text-muted hover:text-primary transition-colors">
            ← 返回师傅列表
          </Link>
        </div>

        {/* 两栏布局 */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 md:gap-6">
          {/* 左侧 - 师傅信息 */}
          <div className="lg:col-span-2 space-y-4 md:space-y-6">
            {/* 头部卡片 */}
            <div className="card p-4 md:p-6 hover:shadow-lg transition-shadow">
              <div className="flex flex-col md:flex-row md:items-start gap-4 md:gap-6">
                {/* 头像 */}
                <div className="relative mx-auto md:mx-0">
                  <div className="w-24 h-24 md:w-32 md:h-32 rounded-full bg-gradient-to-br from-primary to-[#FF7A4D] flex items-center justify-center text-4xl md:text-5xl shadow-lg">
                    👨‍🔧
                  </div>
                  <div className={`absolute bottom-1 right-1 w-5 h-5 rounded-full border-2 border-white ${master.is_working ? 'bg-success' : 'bg-text-tertiary'}`} />
                </div>

                {/* 信息 */}
                <div className="flex-1 text-center md:text-left">
                  <div className="flex flex-col md:flex-row md:items-center gap-2 md:gap-3 mb-2">
                    <h1 className="text-xl md:text-2xl font-bold text-text-primary">{master.real_name}</h1>
                    <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium ${levelColors[master.level - 1]} w-fit mx-auto md:mx-0`}>
                      {levelLabels[master.level - 1] || '认证'}
                    </span>
                  </div>
                  <div className="flex items-center justify-center md:justify-start gap-4 text-sm text-text-muted mb-3">
                    <span className="flex items-center gap-1">
                      <span className="text-warning">⭐</span> {master.rating}分
                    </span>
                    <span>{master.total_orders}单</span>
                    {master.distance && <span>距您{master.distance}km</span>}
                  </div>
                  <div className="flex flex-wrap gap-2 justify-center md:justify-start">
                    {skills.map((skill) => (
                      <span key={skill} className="px-3 py-1 rounded-full text-xs font-medium bg-primary-light text-primary">
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* 数据统计 */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
              {[
                { label: '评分', value: `${master.rating}分`, icon: '⭐', color: '#F05A28' },
                { label: '接单数', value: `${master.total_orders}单`, icon: '📋', color: '#1677FF' },
                { label: '服务范围', value: `${master.service_area}km`, icon: '📍', color: '#00B578' },
                { label: '好评率', value: '99%', icon: '👍', color: '#FF8C00' },
              ].map((stat) => (
                <div key={stat.label} className="card p-4 text-center hover:shadow-md hover:-translate-y-0.5 transition-all">
                  <div className="text-2xl md:text-3xl mb-2">{stat.icon}</div>
                  <div className="text-lg md:text-xl font-bold" style={{ color: stat.color }}>{stat.value}</div>
                  <div className="text-xs md:text-sm text-text-muted mt-1">{stat.label}</div>
                </div>
              ))}
            </div>

            {/* 服务区域 */}
            <div className="card p-4 md:p-6 hover:shadow-md transition-shadow">
              <h2 className="text-base md:text-lg font-bold text-text-primary mb-4">服务区域</h2>
              <div className="flex items-center gap-2 text-sm text-text-muted mb-3">
                <span className="text-primary">📍</span>
                <span>{master.home_address} 周边 {master.service_area}km</span>
              </div>
              {master.home_lat && master.home_lng && (
                <div className="bg-bg rounded-[12px] h-48 md:h-64 flex items-center justify-center text-text-tertiary border border-border">
                  🗺️ 地图展示（{master.home_lat.toFixed(4)}, {master.home_lng.toFixed(4)}）
                </div>
              )}
            </div>

            {/* 用户评价 */}
            <div className="card p-4 md:p-6 hover:shadow-md transition-shadow">
              <h2 className="text-base md:text-lg font-bold text-text-primary mb-4">
                用户评价 <span className="text-sm font-normal text-text-muted">({reviews.length}条)</span>
              </h2>
              <div className="space-y-4">
                {reviews.map((review, i) => (
                  <div key={i} className="border-b border-border-light last:border-0 pb-4 last:pb-0">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-full bg-bg flex items-center justify-center text-sm">👤</div>
                        <span className="text-sm font-medium">{review.user}</span>
                      </div>
                      <span className="text-xs text-text-muted">{review.date}</span>
                    </div>
                    <div className="flex items-center gap-0.5 mb-1">
                      {[...Array(5)].map((_, s) => (
                        <span key={s} className={`text-sm ${s < review.rating ? 'text-warning' : 'text-border'}`}>★</span>
                      ))}
                    </div>
                    <p className="text-sm text-text-muted">{review.content}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* 右侧 - 操作面板 */}
          <div className="space-y-4 md:space-y-6">
            {/* 预约卡片 */}
            <div className="card p-4 md:p-6 sticky top-20 hover:shadow-md transition-shadow">
              <div className="text-center mb-4">
                <div className="text-sm text-text-muted mb-1">预约定金</div>
                <div className="text-3xl md:text-4xl font-bold text-primary">¥30</div>
                <p className="text-xs text-text-muted mt-1">完工后根据报价付尾款</p>
              </div>
              <Link
                href={`/booking/?master=${master.id}`}
                className="btn-primary block text-center py-3.5 text-base w-full"
              >
                立即预约 {master.real_name}师傅
              </Link>
              <div className="mt-4 flex items-center justify-center gap-2 text-xs text-text-muted">
                <span className="flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-success" />
                  {master.is_working ? '工作中' : '休息中'}
                </span>
                <span>·</span>
                <span>平均30分钟上门</span>
              </div>
            </div>

            {/* 服务保障 */}
            <div className="card p-4 md:p-6 hover:shadow-md transition-shadow">
              <h3 className="text-sm md:text-base font-bold text-text-primary mb-3">服务保障</h3>
              <div className="space-y-3">
                {[
                  { icon: '🛡️', title: '平台担保', desc: '资金托管，完工后付款' },
                  { icon: '🔧', title: '持证上岗', desc: '实名认证，技能考核' },
                  { icon: '🔄', title: '90天质保', desc: '同一问题免费返修' },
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

            {/* 联系师傅 */}
            <div className="card p-4 md:p-6 hover:shadow-md transition-shadow">
              <h3 className="text-sm md:text-base font-bold text-text-primary mb-3">联系师傅</h3>
              <a
                href="tel:13888888888"
                className="flex items-center justify-center gap-2 w-full py-3 rounded-[12px] bg-primary-light text-primary font-medium hover:bg-primary hover:text-white transition-colors"
              >
                📞 拨打电话
              </a>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
