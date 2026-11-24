'use client';

import { useState, useEffect, Suspense, useRef } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import SeoHead from '@/components/SeoHead';
import Loading from '@/components/Loading';
import { getNearbyMasters, Master } from '@/lib/api';
import { isAMapAvailable, initMap, addMarkers, fitView, type MarkerData } from '@/lib/amap';

function MastersContent() {
  const searchParams = useSearchParams();
  const lat = parseFloat(searchParams.get('lat') || '34.3416');
  const lng = parseFloat(searchParams.get('lng') || '108.9398');

  const [masters, setMasters] = useState<Master[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<'list' | 'map'>('list');
  const mapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setLoading(true);
    getNearbyMasters(lat, lng, 10).then((res: any) => {
      if (res.code === 0) setMasters(res.data || []);
      setLoading(false);
    });
  }, [lat, lng]);

  // 地图模式初始化
  useEffect(() => {
    if (viewMode !== 'map' || !mapRef.current || masters.length === 0) return;
    if (!isAMapAvailable()) return;

    initMap({ container: mapRef.current, zoom: 12 })
      .then((map) => {
        const points: MarkerData[] = [];
        masters.forEach((m) => {
          const lat = m.today_lat || m.home_lat;
          const lng = m.today_lng || m.home_lng;
          if (lat && lng) {
            points.push({
              lat, lng,
              title: m.real_name,
              content: `<div style="display:flex;align-items:center;gap:4px;padding:4px 8px;background:${m.is_working ? '#00b578' : '#999'};color:white;border-radius:20px;font-size:12px;white-space:nowrap;"><span>${m.is_working ? '🟢' : '⚪'}</span>${m.real_name} (${m.distance || 'N/A'}km)</div>`,
            });
          }
        });
        if (points.length > 0) {
          addMarkers(map, points, (data) => {
            const master = masters.find(m => m.real_name === data.title);
            if (master) window.location.href = `/masters/${master.id}/`;
          }).then(() => {
            fitView(map, points);
          });
        }
      })
      .catch(() => {});
  }, [viewMode, masters]);

  return (
    <>
      <SeoHead title="附近师傅" description="查看西安地区附近的专业维修师傅，按距离排序，选择最适合的师傅为您服务。" />
      <div className="px-4 py-6 max-w-4xl mx-auto pb-20">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold flex items-center gap-2">
            <span className="text-primary">📍</span>
            附近师傅
          </h2>
          <div className="flex gap-1 bg-bg rounded-lg p-1">
            <button
              onClick={() => setViewMode('list')}
              className={`px-3 py-1 rounded-md text-xs ${viewMode === 'list' ? 'bg-white shadow-sm text-text-primary font-medium' : 'text-text-muted'}`}
            >
              📋 列表
            </button>
            {isAMapAvailable() && (
              <button
                onClick={() => setViewMode('map')}
                className={`px-3 py-1 rounded-md text-xs ${viewMode === 'map' ? 'bg-white shadow-sm text-text-primary font-medium' : 'text-text-muted'}`}
              >
                🗺️ 地图
              </button>
            )}
          </div>
        </div>
        
        {loading ? <Loading /> : viewMode === 'map' ? (
          <div ref={mapRef} className="w-full h-[60vh] rounded-xl border border-border" />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {masters.map((m) => (
              <div key={m.id} className="card flex items-start gap-3">
                <div className="w-14 h-14 rounded-full bg-primary-light flex items-center justify-center text-2xl flex-shrink-0">👨‍🔧</div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-medium">{m.real_name}</span>
                    <span className="tag tag-orange text-xs">{['认证', '铜牌', '银牌', '金牌'][m.level - 1] || '认证'}</span>
                  </div>
                  <div className="flex items-center gap-3 mt-1 text-xs text-text-muted">
                    <span className="flex items-center gap-0.5">⭐ {m.rating}</span>
                    <span>{m.total_orders}单</span>
                    {m.distance && <span>{m.distance}km</span>}
                  </div>
                  <p className="text-xs text-text-tertiary mt-1 truncate">{m.home_address}</p>
                  <div className="mt-2 flex gap-2">
                    <span className={`text-xs ${m.is_working ? 'text-success' : 'text-text-tertiary'}`}>
                      {m.is_working ? '🟢 工作中' : '⚫ 休息中'}
                    </span>
                  </div>
                </div>
                <Link href={`/masters/${m.id}/`} className="btn-primary text-xs px-3 py-1.5 flex-shrink-0">
                  查看详情
                </Link>
              </div>
            ))}
          </div>
        )}
        
        {!loading && masters.length === 0 && (
          <div className="text-center py-12 text-text-muted">附近暂无师傅</div>
        )}
      </div>
    </>
  );
}

export default function MastersPage() {
  return (
    <Suspense fallback={<Loading />}>
      <MastersContent />
    </Suspense>
  );
}
