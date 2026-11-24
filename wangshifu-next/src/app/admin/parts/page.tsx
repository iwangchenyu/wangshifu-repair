'use client';

import { useState, useEffect } from 'react';
import Loading from '@/components/Loading';
import { getAdminParts } from '@/lib/admin-api';

export default function PartsPage() {
  const [parts, setParts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');


  const loadData = () => {
    setLoading(true);
    getAdminParts()
      .then((res: any) => { if (res.code === 0) setParts(res.data?.list || []); else setError(res.message); setLoading(false); })
      .catch((err: any) => { setError(err.message); setLoading(false); });
  };

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="mb-6">
        <h1 className="text-xl font-bold" style={{ color: '#ffffff' }}>配件管理</h1>
        <p className="text-sm mt-1" style={{ color: 'rgba(255,255,255,0.4)' }}>管理维修配件库存、价格与供应商信息</p>
      </div>

      {loading ? <Loading /> : error ? (
        <div className="text-center py-12">
          <div className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4" style={{ background: 'rgba(255,77,79,0.1)', border: '1px solid rgba(255,77,79,0.2)' }}>
            <svg className="w-8 h-8" style={{ color: '#FF6B6B' }} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
          </div>
          <p className="text-sm mb-4" style={{ color: '#FF6B6B' }}>{error}</p>
          <button onClick={loadData} className="btn-primary text-sm">重试</button>
        </div>
      ) : (
        <div className=" overflow-hidden">
          <table className="admin-table">
            <thead>
              <tr>
                <th>配件名称</th><th>品类</th><th>规格</th><th>单价</th><th>供应商</th><th>状态</th>
              </tr>
            </thead>
            <tbody>
              {parts.map(p => (
                <tr key={p.id}>
                  <td className="font-semibold">{p.name}</td>
                  <td>{p.category_name || '-'}</td>
                  <td>{p.spec || '-'}</td>
                  <td className="font-semibold">¥{p.unit_price}</td>
                  <td>{p.supplier || '-'}</td>
                  <td><span className={`admin-status ${p.is_active ? 'admin-status-success' : 'admin-status-gray'}`}>{p.is_active ? '启用' : '停用'}</span></td>
                </tr>
              ))}
              {parts.length === 0 && (
                <tr>
                  <td colSpan={6} className="text-center py-12">
                    <div className="flex flex-col items-center">
                      <svg className="w-12 h-12 mb-3" style={{ color: 'rgba(255,255,255,0.25)' }} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" /></svg>
                      <span className="text-sm" style={{ color: 'rgba(255,255,255,0.4)' }}>暂无配件</span>
                      <span className="text-xs  mt-1" style={{ color: 'rgba(255,255,255,0.25)' }}>添加配件后将自动显示</span>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
