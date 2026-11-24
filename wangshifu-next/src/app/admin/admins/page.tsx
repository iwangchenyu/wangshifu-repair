'use client';

import { useState, useEffect } from 'react';
import Loading from '@/components/Loading';
import { getAdmins } from '@/lib/admin-api';

export default function AdminsPage() {
  const [admins, setAdmins] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');


  const loadData = () => {
    setLoading(true);
    getAdmins()
      .then((res: any) => { if (res.code === 0) setAdmins(res.data?.list || []); else setError(res.message); setLoading(false); })
      .catch((err: any) => { setError(err.message); setLoading(false); });
  };

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="mb-6">
        <h1 className="text-xl font-bold" style={{ color: '#ffffff' }}>管理员列表</h1>
        <p className="text-sm mt-1" style={{ color: 'rgba(255,255,255,0.4)' }}>管理后台管理员账号与权限分配</p>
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
                <th>ID</th><th>用户名</th><th>姓名</th><th>角色</th><th>状态</th><th>最后登录</th>
              </tr>
            </thead>
            <tbody>
              {admins.map(a => (
                <tr key={a.id}>
                  <td className="font-semibold">{a.id}</td>
                  <td>
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-full flex items-center justify-center" style={{ background: 'rgba(22,119,255,0.15)' }}>
                        <svg className="w-4 h-4" style={{ color: '#1677FF' }} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>
                      </div>
                      <span className="font-medium">{a.username}</span>
                    </div>
                  </td>
                  <td>{a.real_name || '-'}</td>
                  <td><span className="admin-status admin-status-primary">{a.role}</span></td>
                  <td><span className={`admin-status ${a.status === 1 ? 'admin-status-success' : 'admin-status-danger'}`}>{a.status === 1 ? '正常' : '禁用'}</span></td>
                  <td className="" style={{ color: 'rgba(255,255,255,0.4)' }}>{a.last_login_at?.split('T')[0] || '-'}</td>
                </tr>
              ))}
              {admins.length === 0 && (
                <tr>
                  <td colSpan={6} className="text-center py-12">
                    <div className="flex flex-col items-center">
                      <svg className="w-12 h-12 mb-3" style={{ color: 'rgba(255,255,255,0.25)' }} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" /></svg>
                      <span className="text-sm" style={{ color: 'rgba(255,255,255,0.4)' }}>暂无管理员</span>
                      <span className="text-xs  mt-1" style={{ color: 'rgba(255,255,255,0.25)' }}>创建管理员后将自动显示</span>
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
