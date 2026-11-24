'use client';

import { useState, useEffect, useRef } from 'react';
import { isAMapAvailable, initMap, addMarker, reverseGeocode, geocodeAddress, searchPOI, type MarkerData } from '@/lib/amap';

interface MapPickerProps {
  address: string;
  onAddressChange: (address: string, lat?: number, lng?: number) => void;
  placeholder?: string;
}

export default function MapPicker({ address, onAddressChange, placeholder = '点击地图选点或搜索地址' }: MapPickerProps) {
  const [showMap, setShowMap] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [mapError, setMapError] = useState('');
  const [selectedPos, setSelectedPos] = useState<{ lat: number; lng: number } | null>(null);
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<any>(null);
  const markerRef = useRef<any>(null);

  const initPickerMap = async () => {
    if (!mapRef.current || mapInstanceRef.current) return;
    try {
      const map = await initMap({ container: mapRef.current, zoom: 14 });
      mapInstanceRef.current = map;

      const AMap = (window as any).AMap;
      // 中心标记
      const marker = new AMap.Marker({
        position: map.getCenter(),
        draggable: true,
        content: '<div style="width:28px;height:28px;background:#1677ff;border-radius:50%;border:3px solid white;box-shadow:0 2px 10px rgba(0,0,0,0.3);display:flex;align-items:center;justify-content:center;color:white;font-size:14px;">📍</div>',
        anchor: 'center',
        offset: new AMap.Pixel(0, -14),
      });
      map.add(marker);
      markerRef.current = marker;

      // 拖拽结束更新地址
      marker.on('dragend', async (e: any) => {
        const pos = e.lnglat;
        const addr = await reverseGeocode(pos.getLat(), pos.getLng());
        setSelectedPos({ lat: pos.getLat(), lng: pos.getLng() });
        if (addr) setSearchQuery(addr);
      });

      // 点击地图移动 marker
      map.on('click', async (e: any) => {
        const pos = e.lnglat;
        marker.setPosition(pos);
        const addr = await reverseGeocode(pos.getLat(), pos.getLng());
        setSelectedPos({ lat: pos.getLat(), lng: pos.getLng() });
        if (addr) setSearchQuery(addr);
      });

      // 如果已有地址，尝试地理编码定位
      if (address) {
        const coords = await geocodeAddress(address);
        if (coords) {
          map.setCenter([coords.lng, coords.lat]);
          marker.setPosition([coords.lng, coords.lat]);
          setSelectedPos(coords);
        }
      }
    } catch (err: any) {
      setMapError(err.message || '地图初始化失败');
    }
  };

  useEffect(() => {
    if (showMap && isAMapAvailable()) {
      const timer = setTimeout(() => initPickerMap(), 100);
      return () => clearTimeout(timer);
    }
  }, [showMap]);

  const handleSearch = async () => {
    if (!searchQuery.trim()) return;
    const results = await searchPOI(searchQuery);
    setSearchResults(results);
  };

  const handleSelectResult = (result: any) => {
    if (!mapInstanceRef.current || !markerRef.current) return;
    const pos = [result.lng, result.lat];
    mapInstanceRef.current.setCenter(pos);
    markerRef.current.setPosition(pos);
    setSearchQuery(result.name + (result.address ? ' ' + result.address : ''));
    setSelectedPos({ lat: result.lat, lng: result.lng });
    setSearchResults([]);
  };

  const handleConfirm = () => {
    if (searchQuery.trim()) {
      onAddressChange(searchQuery.trim(), selectedPos?.lat, selectedPos?.lng);
    }
    setShowMap(false);
  };

  if (!isAMapAvailable()) {
    return (
      <div>
        <input
          type="text"
          value={address}
          onChange={(e) => onAddressChange(e.target.value)}
          placeholder={placeholder}
          className="input-field text-sm w-full"
        />
        <p className="text-[10px] text-text-tertiary mt-1">💡 配置高德地图 Key 后可使用地图选点</p>
      </div>
    );
  }

  return (
    <div>
      <div className="flex gap-2">
        <input
          type="text"
          value={address}
          onChange={(e) => onAddressChange(e.target.value)}
          placeholder={placeholder}
          className="input-field text-sm flex-1"
        />
        <button
          type="button"
          onClick={() => setShowMap(!showMap)}
          className="px-3 py-2 bg-primary text-white rounded-lg text-sm whitespace-nowrap"
        >
          {showMap ? '收起' : '🗺️ 地图'}
        </button>
      </div>

      {showMap && (
        <div className="mt-3 border border-border rounded-xl overflow-hidden">
          {mapError ? (
            <div className="p-4 text-center text-danger text-sm">{mapError}</div>
          ) : (
            <>
              {/* 搜索栏 */}
              <div className="p-3 border-b border-border bg-white flex gap-2">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                  placeholder="搜索地址或小区名称..."
                  className="input-field text-sm flex-1"
                />
                <button onClick={handleSearch} className="btn-primary text-xs px-3 py-2">搜索</button>
                <button onClick={handleConfirm} className="text-xs px-3 py-2 bg-success text-white rounded-lg">确认</button>
              </div>

              {/* 搜索结果 */}
              {searchResults.length > 0 && (
                <div className="max-h-40 overflow-y-auto border-b border-border bg-white">
                  {searchResults.map((r, i) => (
                    <button
                      key={i}
                      onClick={() => handleSelectResult(r)}
                      className="w-full text-left px-3 py-2 text-sm hover:bg-bg border-b border-border last:border-0"
                    >
                      <p className="font-medium">{r.name}</p>
                      <p className="text-xs text-text-tertiary">{r.address}</p>
                    </button>
                  ))}
                </div>
              )}

              {/* 地图容器 */}
              <div ref={mapRef} className="w-full h-64" />
            </>
          )}
        </div>
      )}
    </div>
  );
}
