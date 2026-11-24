'use client';

import { useState, useEffect } from 'react';
import Loading from '@/components/Loading';
import { getWarranties } from '@/lib/admin-api';

const statusConfig: Record<number, string> = {
  0: 'admin-status-primary',
  1: 'admin-status-success',
  2: 'admin-status-gray',
};

export default function AdminWarrantyPage() {
  const [warranties, setWarranties] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');


  const loadData = () => {
    setLoading(true);
    getWarranties()
      .then((res: any) => { if (res.code === 0) { setWarranties(res.data?.list || []); setTotal(res.data?.total || 0); } else setError(res.message); setLoading(false); })
      .catch((err: any) => { setError(err.message); setLoading(false); });
  };

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="mb-6">
        <h1 className="text-xl font-bold" style={{ color: '#ffffff' }}>保修管理</h1>
        <p className="text-sm mt-1" style={{ color: 'rgba(255,255,255,0.4)' }}>共 <span className="font-semibold" style={{ color: '#F05A28' }}>{total}</span> 条保修记录，跟踪售后服务</p>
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
                <th>保修单号</th><th>订单</th><th>用户</th><th>师傅</th><th>状态</th><th>到期时间</th>
              </tr>
            </thead>
            <tbody>
              {warranties.map(w => (
                <tr key={w.id}>
                  <td className="font-semibold">{w.warranty_no || w.id}</td>
                  <td>{w.order_no}</td>
                  <td>{w.user_name}</td>
                  <td>{w.master_name}</td>
                  <td><span className={`admin-status ${statusConfig[w.status] || 'admin-status-gray'}`}>{w.status_text}</span></td>
                  <td className="" style={{ color: 'rgba(255,255,255,0.4)' }}>{w.expire_at?.split('T')[0]}</td>
                </tr>
              ))}
              {warranties.length === 0 && (
                <tr>
                  <td colSpan={6} className="text-center py-12">
                    <div className="flex flex-col items-center">
                      <svg className="w-12 h-12 mb-3" style={{ color: 'rgba(255,255,255,0.25)' }} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" /></svg>
                      <span className="text-sm" style={{ color: 'rgba(255,255,255,0.4)' }}>暂无保修记录</span>
                      <span className="text-xs  mt-1" style={{ color: 'rgba(255,255,255,0.25)' }}>订单完成后自动产生保修单</span>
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
