'use client';

import { useState, useEffect } from 'react';
import Loading from '@/components/Loading';
import { getAdminMasters, auditMaster, updateMasterStatus, AdminMaster } from '@/lib/admin-api';
import { toast } from '@/components/Toast';

const statusFilters = [
  { value: undefined, label: '全部' },
  { value: 0, label: '待审核' },
  { value: 1, label: '在职' },
  { value: 2, label: '休息' },
  { value: 3, label: '停用' },
];

const statusConfig: Record<number, string> = {
  0: 'admin-status-primary',
  1: 'admin-status-success',
  2: 'admin-status-gray',
  3: 'admin-status-danger',
};

const statusText: Record<number, string> = {
  0: '待审核',
  1: '在职',
  2: '休息',
  3: '停用',
};

export default function AdminMastersPage() {
  const [masters, setMasters] = useState<AdminMaster[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState<{ status?: number; keyword?: string; page?: number; page_size?: number }>({ page: 1, page_size: 20 });

  useEffect(() => {
    loadMasters();
  }, [filter.status, filter.keyword, filter.page]);

  const loadMasters = () => {
    setLoading(true);
    getAdminMasters(filter)
      .then((res: any) => {
        if (res.code === 0) { setMasters(res.data?.list || []); setTotal(res.data?.total || 0); }
        else setError(res.message || '获取失败');
        setLoading(false);
      })
      .catch((err: any) => { setError(err.message || '获取失败'); setLoading(false); });
  };

  const handleAudit = (id: number, action: 'approve' | 'reject') => {
    if (!confirm(action === 'approve' ? '确认通过审核？' : '确认拒绝审核？')) return;
    auditMaster(id, { action })
      .then(() => { toast(action === 'approve' ? '审核通过' : '已拒绝'); loadMasters(); })
      .catch((err: any) => toast(err.message));
  };

  const handleToggleStatus = (id: number, currentStatus: number) => {
    const newStatus = currentStatus === 1 ? 2 : 1;
    updateMasterStatus(id, { status: newStatus })
      .then(() => loadMasters())
      .catch((err: any) => toast(err.message));
  };

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold" style={{ color: '#ffffff' }}>师傅管理</h1>
          <p className="text-sm mt-1" style={{ color: 'rgba(255,255,255,0.4)' }}>共 <span className="font-semibold" style={{ color: '#F05A28' }}>{total}</span> 位师傅，管理师傅入驻审核与状态</p>
        </div>
      </div>

      <div className=" p-4 mb-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex gap-1">
            {statusFilters.map((s) => (
              <button key={s.label} onClick={() => setFilter({ ...filter, status: s.value, page: 1 })} className={`admin-filter-chip ${filter.status === s.value ? 'admin-filter-chip-active' : 'admin-filter-chip-inactive'}`}>
                {s.label}
              </button>
            ))}
          </div>
          <input type="text" placeholder="搜索姓名/手机号" value={filter.keyword || ''} onChange={(e) => setFilter({ ...filter, keyword: e.target.value, page: 1 })} className="" />
          <button onClick={loadMasters} className="btn-primary text-sm px-4 py-2">搜索</button>
        </div>
      </div>

      {loading ? <Loading /> : error ? (
        <div className="text-center py-12">
          <div className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4" style={{ background: 'rgba(255,77,79,0.1)', border: '1px solid rgba(255,77,79,0.2)' }}>
            <svg className="w-8 h-8" style={{ color: '#FF6B6B' }} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
          </div>
          <p className="text-sm mb-4" style={{ color: '#FF6B6B' }}>{error}</p>
          <button onClick={loadMasters} className="btn-primary text-sm">重试</button>
        </div>
      ) : (
        <div className=" overflow-hidden">
          <table className="admin-table">
            <thead>
              <tr>
                <th>师傅</th><th>等级</th><th>评分</th><th>接单数</th><th>收入</th><th>余额</th><th>状态</th><th>操作</th>
              </tr>
            </thead>
            <tbody>
              {masters.map((m) => (
                <tr key={m.id}>
                  <td>
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs" style={{ background: 'rgba(240,90,40,0.15)' }}>
                        <svg className="w-4 h-4" style={{ color: '#F05A28' }} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>
                      </div>
                      <div>
                        <p className="font-semibold text-sm">{m.name}</p>
                        <p className="text-xs" style={{ color: 'rgba(255,255,255,0.4)' }}>{m.phone}</p>
                      </div>
                    </div>
                  </td>
                  <td>{m.level_name}</td>
                  <td>
                    <div className="flex items-center gap-1">
                      <svg className="w-3.5 h-3.5" style={{ color: '#FF8C00' }} fill="currentColor" viewBox="0 0 20 20"><path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" /></svg>
                      <span className="text-sm">{m.rating}</span>
                    </div>
                  </td>
                  <td>{m.total_orders}</td>
                  <td className="font-semibold">¥{m.total_income}</td>
                  <td>¥{m.balance}</td>
                  <td>
                    <span className={`admin-status ${statusConfig[m.status] || 'admin-status-gray'}`}>
                      {statusText[m.status] || '未知'}
                    </span>
                  </td>
                  <td>
                    <div className="flex gap-2">
                      {m.status === 0 && (
                        <>
                          <button onClick={() => handleAudit(m.id, 'approve')} className="text-xs font-medium hover:underline" style={{ color: '#00B578' }}>通过</button>
                          <button onClick={() => handleAudit(m.id, 'reject')} className="text-xs  font-medium hover:underline" style={{ color: '#FF6B6B' }}>拒绝</button>
                        </>
                      )}
                      {m.status === 1 && <button onClick={() => handleToggleStatus(m.id, m.status)} className="text-xs  hover:text-primary" style={{ color: 'rgba(255,255,255,0.4)' }}>置休</button>}
                      {m.status === 2 && <button onClick={() => handleToggleStatus(m.id, m.status)} className="text-xs text-success hover:underline">恢复</button>}
                    </div>
                  </td>
                </tr>
              ))}
              {masters.length === 0 && (
                <tr>
                  <td colSpan={8} className="text-center py-12">
                    <div className="flex flex-col items-center">
                      <svg className="w-12 h-12 mb-3" style={{ color: 'rgba(255,255,255,0.25)' }} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
                      <span className="text-sm" style={{ color: 'rgba(255,255,255,0.4)' }}>暂无师傅</span>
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
