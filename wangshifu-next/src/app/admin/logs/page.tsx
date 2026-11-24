'use client';

import { useState, useEffect } from 'react';
import Loading from '@/components/Loading';
import { getAdminLogs } from '@/lib/admin-api';

export default function LogsPage() {
  const [logs, setLogs] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState<{ action?: string; page?: number; page_size?: number }>({ page: 1, page_size: 20 });


  const loadData = () => {
    setLoading(true);
    getAdminLogs(filter)
      .then((res: any) => { if (res.code === 0) { setLogs(res.data?.list || []); setTotal(res.data?.total || 0); } else setError(res.message); setLoading(false); })
      .catch((err: any) => { setError(err.message); setLoading(false); });
  };

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="mb-6">
        <h1 className="text-xl font-bold" style={{ color: '#ffffff' }}>操作日志</h1>
        <p className="text-sm mt-1" style={{ color: 'rgba(255,255,255,0.4)' }}>共 <span className="font-semibold" style={{ color: '#F05A28' }}>{total}</span> 条操作记录，管理员行为审计追踪</p>
      </div>

      <div className=" p-4 mb-4">
        <div className="flex gap-3">
          <input type="text" placeholder="搜索操作行为..." value={filter.action || ''} onChange={e => setFilter({ ...filter, action: e.target.value, page: 1 })} className="" />
          <button onClick={loadData} className="btn-primary text-sm px-4 py-2">搜索</button>
        </div>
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
                <th>管理员</th><th>操作</th><th>IP</th><th>时间</th>
              </tr>
            </thead>
            <tbody>
              {logs.map(l => (
                <tr key={l.id}>
                  <td>
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-full flex items-center justify-center" style={{ background: 'rgba(22,119,255,0.15)' }}>
                        <svg className="w-3.5 h-3.5" style={{ color: '#1677FF' }} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>
                      </div>
                      <span>{l.real_name || l.username || '系统'}</span>
                    </div>
                  </td>
                  <td className="font-medium" style={{ color: '#ffffff' }}>{l.action}</td>
                  <td className="font-mono text-xs" style={{ color: 'rgba(255,255,255,0.4)' }}>{l.ip || '-'}</td>
                  <td className="" style={{ color: 'rgba(255,255,255,0.4)' }}>{l.created_at?.replace('T', ' ').substring(0, 19)}</td>
                </tr>
              ))}
              {logs.length === 0 && (
                <tr>
                  <td colSpan={4} className="text-center py-12">
                    <div className="flex flex-col items-center">
                      <svg className="w-12 h-12 mb-3" style={{ color: 'rgba(255,255,255,0.25)' }} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" /></svg>
                      <span className="text-sm" style={{ color: 'rgba(255,255,255,0.4)' }}>暂无日志</span>
                      <span className="text-xs  mt-1" style={{ color: 'rgba(255,255,255,0.25)' }}>管理员操作后将自动记录</span>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
          {total > 0 && (
            <div className="flex items-center justify-between px-4 py-3" style={{ borderTop: '1px solid rgba(255,255,255,0.06)', background: 'rgba(255,255,255,0.02)' }}>
              <span className="text-xs" style={{ color: 'rgba(255,255,255,0.4)' }}>共 <span className="font-semibold">{total}</span> 条，第 <span className="font-semibold">{filter.page || 1}</span> 页</span>
              <div className="admin-pagination">
                <button onClick={() => setFilter({ ...filter, page: Math.max((filter.page || 1) - 1, 1) })} disabled={(filter.page || 1) <= 1}>
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
                </button>
                <span className="text-xs  px-2" style={{ color: 'rgba(255,255,255,0.4)' }}>{filter.page || 1}</span>
                <button onClick={() => setFilter({ ...filter, page: (filter.page || 1) + 1 })} disabled={(filter.page || 1) * (filter.page_size || 20) >= total}>
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg>
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
