// 高德地图 H5 JS-API 动态加载与封装
// 注意：需先在高德开放平台申请 Web 端 JSAPI Key 和 Web 服务 Key
// https://console.amap.com/dev/key/app

const AMAP_JSAPI_KEY = process.env.NEXT_PUBLIC_AMAP_JSAPI_KEY || '';
const AMAP_WEB_KEY = process.env.NEXT_PUBLIC_AMAP_WEB_KEY || '';

let amapLoaded = false;
let amapResolve: (() => void) | null = null;
const amapPromise = new Promise<void>((resolve) => { amapResolve = resolve; });

function loadAMapScript(): Promise<void> {
  if (amapLoaded) return Promise.resolve();
  if (typeof window === 'undefined') return Promise.reject(new Error('SSR 环境不可用'));

  if (!AMAP_JSAPI_KEY) {
    return Promise.reject(new Error('高德地图 API Key 未配置。请在环境变量 NEXT_PUBLIC_AMAP_JSAPI_KEY 中配置。'));
  }

  const existing = document.querySelector('script[data-amap-script="true"]');
  if (existing) return amapPromise;

  const script = document.createElement('script');
  script.src = `https://webapi.amap.com/maps?v=2.0&key=${AMAP_JSAPI_KEY}&callback=amapInitCallback`;
  script.async = true;
  script.defer = true;
  script.dataset.amapScript = 'true';

  (window as any).amapInitCallback = () => {
    amapLoaded = true;
    if (amapResolve) amapResolve();
  };

  document.head.appendChild(script);
  return amapPromise;
}

export interface AMapInitOptions {
  container: string | HTMLElement;
  center?: [number, number];
  zoom?: number;
  mapStyle?: string;
}

export async function initMap(options: AMapInitOptions): Promise<any> {
  await loadAMapScript();
  const AMap = (window as any).AMap;
  if (!AMap) throw new Error('高德地图 SDK 加载失败');

  const map = new AMap.Map(options.container, {
    center: options.center || [108.9470, 34.2596],
    zoom: options.zoom || 11,
    viewMode: '2D',
    ...(options.mapStyle ? { mapStyle: options.mapStyle } : {}),
  });

  return map;
}

export interface MarkerData {
  lat: number;
  lng: number;
  title?: string;
  label?: string;
  icon?: string;
  content?: string;
}

export async function addMarker(map: any, data: MarkerData, onClick?: () => void): Promise<any> {
  const AMap = (window as any).AMap;
  if (!AMap) return null;

  const marker = new AMap.Marker({
    position: new AMap.LngLat(data.lng, data.lat),
    title: data.title || '',
    ...(data.content
      ? { content: data.content }
      : {
          icon: data.icon
            ? new AMap.Icon({
                size: new AMap.Size(32, 32),
                image: data.icon,
                imageSize: new AMap.Size(32, 32),
              })
            : undefined,
        }),
  });

  if (data.label) {
    marker.setLabel({
      content: data.label,
      direction: 'bottom',
      offset: new AMap.Pixel(0, -2),
    });
  }

  marker.on('click', () => { if (onClick) onClick(); });
  map.add(marker);
  return marker;
}

export async function addMarkers(map: any, markers: MarkerData[], onMarkerClick?: (data: MarkerData) => void): Promise<any[]> {
  const results: any[] = [];
  for (const m of markers) {
    const marker = await addMarker(map, m, () => { if (onMarkerClick) onMarkerClick(m); });
    if (marker) results.push(marker);
  }
  return results;
}

export function fitView(map: any, points: { lat: number; lng: number }[]): void {
  const AMap = (window as any).AMap;
  if (!AMap || !points.length) return;
  const bounds = new AMap.Bounds(points[0].lng, points[0].lat, points[0].lng, points[0].lat);
  for (const p of points) {
    bounds.extend(new AMap.LngLat(p.lng, p.lat));
  }
  map.setBounds(bounds, false, [60, 60, 60, 60]);
}

export async function geocodeAddress(address: string): Promise<{ lat: number; lng: number } | null> {
  if (!AMAP_WEB_KEY) { console.warn('AMAP_WEB_KEY 未配置'); return null; }
  const url = `https://restapi.amap.com/v3/geocode/geo?address=${encodeURIComponent(address)}&key=${AMAP_WEB_KEY}&output=JSON`;
  try {
    const res = await fetch(url);
    const json = await res.json();
    if (json.status === '1' && json.geocodes && json.geocodes[0]) {
      const loc = json.geocodes[0].location.split(',');
      return { lng: parseFloat(loc[0]), lat: parseFloat(loc[1]) };
    }
  } catch (e) { console.error('地理编码失败', e); }
  return null;
}

export async function reverseGeocode(lat: number, lng: number): Promise<string | null> {
  if (!AMAP_WEB_KEY) { console.warn('AMAP_WEB_KEY 未配置'); return null; }
  const url = `https://restapi.amap.com/v3/geocode/regeo?location=${lng},${lat}&key=${AMAP_WEB_KEY}&output=JSON`;
  try {
    const res = await fetch(url);
    const json = await res.json();
    if (json.status === '1' && json.regeocode) return json.regeocode.formatted_address;
  } catch (e) { console.error('逆地理编码失败', e); }
  return null;
}

export async function searchPOI(keyword: string, city = '西安'): Promise<any[]> {
  if (!AMAP_WEB_KEY) return [];
  const url = `https://restapi.amap.com/v3/place/text?keywords=${encodeURIComponent(keyword)}&city=${encodeURIComponent(city)}&key=${AMAP_WEB_KEY}&output=JSON&offset=10&page=1`;
  try {
    const res = await fetch(url);
    const json = await res.json();
    if (json.status === '1' && json.pois) {
      return json.pois.map((p: any) => ({
        name: p.name, address: p.address, location: p.location,
        lat: parseFloat(p.location?.split(',')[1]), lng: parseFloat(p.location?.split(',')[0]),
      }));
    }
  } catch (e) { console.error('POI 搜索失败', e); }
  return [];
}

export async function initMapPicker(container: string | HTMLElement, onPositionChange?: (pos: { lat: number; lng: number; address?: string }) => void): Promise<{ map: any; marker: any } | null> {
  const map = await initMap({ container, center: [108.9470, 34.2596], zoom: 13 });
  const AMap = (window as any).AMap;

  const centerMarker = new AMap.Marker({
    position: map.getCenter(), draggable: true,
    content: '<div style="width:24px;height:24px;background:#1677ff;border-radius:50%;border:3px solid white;box-shadow:0 2px 8px rgba(0,0,0,0.2);"></div>',
    anchor: 'center',
  });
  map.add(centerMarker);

  centerMarker.on('dragend', async (e: any) => {
    const pos = e.lnglat;
    const address = await reverseGeocode(pos.getLat(), pos.getLng());
    if (onPositionChange) onPositionChange({ lat: pos.getLat(), lng: pos.getLng(), address: address || '' });
  });

  map.on('click', async (e: any) => {
    const pos = e.lnglat;
    centerMarker.setPosition(pos);
    const address = await reverseGeocode(pos.getLat(), pos.getLng());
    if (onPositionChange) onPositionChange({ lat: pos.getLat(), lng: pos.getLng(), address: address || '' });
  });

  return { map, marker: centerMarker };
}

export function isAMapAvailable(): boolean { return !!AMAP_JSAPI_KEY; }
export function isAMapWebAvailable(): boolean { return !!AMAP_WEB_KEY; }
