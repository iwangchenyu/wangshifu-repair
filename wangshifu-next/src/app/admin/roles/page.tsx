'use client';

import { useState, useEffect } from 'react';
import Loading from '@/components/Loading';
import { getRoles } from '@/lib/admin-api';

export default function RolesPage() {
  const [roles, setRoles] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');


  const loadData = () => {
    setLoading(true);
    getRoles()
      .then((res: any) => { if (res.code === 0) setRoles(res.data?.list || []); else setError(res.message); setLoading(false); })
      .catch((err: any) => { setError(err.message); setLoading(false); });
  };

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="mb-6">
        <h1 className="text-xl font-bold" style={{ color: '#ffffff' }}>权限管理</h1>
        <p className="text-sm mt-1" style={{ color: 'rgba(255,255,255,0.4)' }}>配置管理员角色与操作权限分配</p>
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
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {roles.map(role => (
            <div key={role.id} className=" p-5">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-[10px] bg-primary-light flex items-center justify-center">
                    <svg className="w-5 h-5 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" /></svg>
                  </div>
                  <div>
                    <h3 className="font-semibold text-sm">{role.name}</h3>
                    <p className="text-xs" style={{ color: 'rgba(255,255,255,0.4)' }}>{role.description || '无描述'}</p>
                  </div>
                </div>
                <span className="admin-status admin-status-primary">{role.level || 1}级</span>
              </div>
              <div className="pt-3" style={{ borderTop: '1px solid rgba(255,255,255,0.06)' }}>
                <p className="text-xs  mb-2" style={{ color: 'rgba(255,255,255,0.4)' }}>权限列表：</p>
                <div className="flex flex-wrap gap-1.5">
                  {(role.permissions || []).map((p: string, i: number) => (
                    <span key={i} className="text-[11px] px-2 py-1 rounded bg-bg" style={{ color: 'rgba(255,255,255,0.4)' }}>{p}</span>
                  ))}
                  {(!role.permissions || role.permissions.length === 0) && (
                    <span className="text-xs" style={{ color: 'rgba(255,255,255,0.25)' }}>暂无权限配置</span>
                  )}
                </div>
              </div>
            </div>
          ))}
          {roles.length === 0 && (
            <div className="col-span-full  p-8 text-center">
              <div className="flex flex-col items-center">
                <svg className="w-12 h-12 mb-3" style={{ color: 'rgba(255,255,255,0.25)' }} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" /></svg>
                <span className="text-sm" style={{ color: 'rgba(255,255,255,0.4)' }}>暂无角色数据</span>
                <span className="text-xs  mt-1" style={{ color: 'rgba(255,255,255,0.25)' }}>角色创建后将自动显示</span>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
