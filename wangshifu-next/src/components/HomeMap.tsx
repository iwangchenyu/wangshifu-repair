'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { isAMapAvailable, initMap, addMarkers, fitView, type MarkerData } from '@/lib/amap';

interface HomeMapProps {
  masters: Array<{
    id: number;
    real_name: string;
    level: number;
    rating: number;
    total_orders: number;
    is_working: number;
    home_lat: number | null;
    home_lng: number | null;
    today_lat: number | null;
    today_lng: number | null;
    distance?: string;
    home_address?: string;
  }>;
}

export default function HomeMap({ masters }: HomeMapProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const [mapError, setMapError] = useState('');
  const [mapReady, setMapReady] = useState(false);

  useEffect(() => {
    if (!mapRef.current) return;

    const mapPoints: MarkerData[] = [];
    // 收集有坐标的师傅
    masters.forEach((m) => {
      if (m.today_lat && m.today_lng) {
        mapPoints.push({
          lat: m.today_lat,
          lng: m.today_lng,
          title: `${m.real_name}（今天位置）`,
          label: `${m.real_name}`,
          content: `<div style="display:flex;align-items:center;gap:4px;padding:4px 8px;background:#00b578;color:white;border-radius:20px;font-size:12px;white-space:nowrap;"><span>🟢</span>${m.real_name}</div>`,
        });
      } else if (m.home_lat && m.home_lng) {
        mapPoints.push({
          lat: m.home_lat,
          lng: m.home_lng,
          title: `${m.real_name}（常驻）`,
          label: `${m.real_name}`,
          content: `<div style="display:flex;align-items:center;gap:4px;padding:4px 8px;background:#ff8c00;color:white;border-radius:20px;font-size:12px;white-space:nowrap;"><span>🔶</span>${m.real_name}</div>`,
        });
      }
    });

    if (mapPoints.length === 0) {
      setMapError('暂无师傅位置数据');
      return;
    }

    initMap({ container: mapRef.current, zoom: 11 })
      .then((map) => {
        addMarkers(map, mapPoints, (data) => {
          // marker 点击 - 可扩展弹窗或跳转
          console.log('Clicked master:', data.title);
        }).then(() => {
          fitView(map, mapPoints);
        });
        setMapReady(true);
      })
      .catch((err) => {
        setMapError(err.message || '地图加载失败');
      });
  }, [masters]);

  if (!isAMapAvailable()) {
    return (
      <div className="w-full h-48 md:h-64 bg-bg flex flex-col items-center justify-center text-text-muted rounded-xl border border-border border-dashed">
        <div className="text-2xl mb-2">🗺️</div>
        <p className="text-xs">地图功能即将上线</p>
        <p className="text-[10px] text-text-tertiary mt-1">请配置高德地图 API Key 后使用</p>
      </div>
    );
  }

  if (mapError) {
    return (
      <div className="w-full h-48 md:h-64 bg-bg flex flex-col items-center justify-center text-text-muted rounded-xl border border-border border-dashed">
        <div className="text-2xl mb-2">⚠️</div>
        <p className="text-xs">{mapError}</p>
      </div>
    );
  }

  return (
    <div className="relative w-full">
      <div ref={mapRef} className="w-full h-48 md:h-64 rounded-xl overflow-hidden border border-border" />
      {!mapReady && (
        <div className="absolute inset-0 bg-bg flex items-center justify-center rounded-xl">
          <div className="text-center">
            <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-2" />
            <p className="text-xs text-text-muted">地图加载中...</p>
          </div>
        </div>
      )}
      <div className="flex items-center gap-3 mt-2 text-[10px] text-text-tertiary">
        <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-success inline-block"></span>今天位置</span>
        <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-accent inline-block"></span>常驻地址</span>
      </div>
    </div>
  );
}
