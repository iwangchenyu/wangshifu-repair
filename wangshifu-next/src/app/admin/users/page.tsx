'use client';

import { useState, useEffect } from 'react';
import Loading from '@/components/Loading';
import { getAdminUsers, AdminUser } from '@/lib/admin-api';

export default function AdminUsersPage() {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState<{ keyword?: string; page?: number; page_size?: number }>({ page: 1, page_size: 20 });

  useEffect(() => {
    loadUsers();
  }, [filter.keyword, filter.page]);

  const loadUsers = () => {
    setLoading(true);
    getAdminUsers(filter)
      .then((res: any) => {
        if (res.code === 0) { setUsers(res.data?.list || []); setTotal(res.data?.total || 0); }
        else setError(res.message || '获取失败');
        setLoading(false);
      })
      .catch((err: any) => { setError(err.message || '获取失败'); setLoading(false); });
  };

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="mb-6">
        <h1 className="text-xl font-bold" style={{ color: '#ffffff' }}>用户管理</h1>
        <p className="text-sm mt-1" style={{ color: 'rgba(255,255,255,0.4)' }}>共 <span className="font-semibold" style={{ color: '#F05A28' }}>{total}</span> 位注册用户</p>
      </div>

      <div className=" p-4 mb-4">
        <div className="flex gap-3">
          <input type="text" placeholder="搜索昵称/手机号" value={filter.keyword || ''} onChange={(e) => setFilter({ ...filter, keyword: e.target.value, page: 1 })} className="" />
          <button onClick={loadUsers} className="btn-primary text-sm px-4 py-2">搜索</button>
        </div>
      </div>

      {loading ? <Loading /> : error ? (
        <div className="text-center py-12">
          <div className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4" style={{ background: 'rgba(255,77,79,0.1)', border: '1px solid rgba(255,77,79,0.2)' }}>
            <svg className="w-8 h-8" style={{ color: '#FF6B6B' }} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
          </div>
          <p className="text-sm mb-4" style={{ color: '#FF6B6B' }}>{error}</p>
          <button onClick={loadUsers} className="btn-primary text-sm">重试</button>
        </div>
      ) : (
        <div className=" overflow-hidden">
          <table className="admin-table">
            <thead>
              <tr>
                <th>用户</th><th>信用分</th><th>订单数</th><th>消费额</th><th>注册时间</th><th>操作</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td>
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs" style={{ background: 'rgba(240,90,40,0.15)' }}>
                        <svg className="w-4 h-4" style={{ color: '#F05A28' }} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>
                      </div>
                      <div>
                        <p className="font-semibold text-sm">{u.nickname || '未命名'}</p>
                        <p className="text-xs" style={{ color: 'rgba(255,255,255,0.4)' }}>{u.phone}</p>
                      </div>
                    </div>
                  </td>
                  <td className="font-semibold">{u.credit_score}</td>
                  <td>{u.total_orders}</td>
                  <td className="font-semibold">¥{u.total_spent}</td>
                  <td className="" style={{ color: 'rgba(255,255,255,0.4)' }}>{u.created_at?.split('T')[0]}</td>
                  <td><button className="text-xs font-medium hover:underline" style={{ color: '#F05A28' }}>详情</button></td>
                </tr>
              ))}
              {users.length === 0 && (
                <tr>
                  <td colSpan={6} className="text-center py-12">
                    <div className="flex flex-col items-center">
                      <svg className="w-12 h-12 mb-3" style={{ color: 'rgba(255,255,255,0.25)' }} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
                      <span className="text-sm" style={{ color: 'rgba(255,255,255,0.4)' }}>暂无用户</span>
                      <span className="text-xs  mt-1" style={{ color: 'rgba(255,255,255,0.25)' }}>筛选条件可清除后重试</span>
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
