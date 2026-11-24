'use client';

import { useState, useEffect } from 'react';
import Loading from '@/components/Loading';
import { getComplaints, handleComplaint } from '@/lib/admin-api';
import { toast } from '@/components/Toast';

const statusFilters = [
  { value: undefined, label: '全部' },
  { value: 0, label: '待处理' },
  { value: 1, label: '处理中' },
  { value: 2, label: '已完结' },
];

const statusConfig: Record<number, string> = {
  0: 'admin-status-primary',
  1: 'admin-status-warning',
  2: 'admin-status-success',
};

export default function AdminComplaintsPage() {
  const [complaints, setComplaints] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState<{ status?: number; page?: number; page_size?: number }>({ page: 1, page_size: 20 });
  const [handlingId, setHandlingId] = useState<number | null>(null);
  const [handleResult, setHandleResult] = useState('');


  const loadData = () => {
    setLoading(true);
    getComplaints(filter)
      .then((res: any) => { if (res.code === 0) { setComplaints(res.data?.list || []); setTotal(res.data?.total || 0); } else setError(res.message); setLoading(false); })
      .catch((err: any) => { setError(err.message); setLoading(false); });
  };

  const submitHandle = (id: number, status: number) => {
    if (!handleResult.trim()) { toast('请填写处理结果'); return; }
    handleComplaint(id, { result: handleResult, status })
      .then(() => { setHandlingId(null); setHandleResult(''); loadData(); })
      .catch((err: any) => toast(err.message));
  };

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold" style={{ color: '#ffffff' }}>投诉管理</h1>
          <p className="text-sm mt-1" style={{ color: 'rgba(255,255,255,0.4)' }}>共 <span className="font-semibold" style={{ color: '#F05A28' }}>{total}</span> 条投诉，用户服务保障中心</p>
        </div>
      </div>

      <div className="flex gap-2 mb-4">
        {statusFilters.map(s => (
          <button key={s.label} onClick={() => setFilter({ ...filter, status: s.value, page: 1 })} className={`admin-filter-chip ${filter.status === s.value ? 'admin-filter-chip-active' : 'admin-filter-chip-inactive'}`}>
            {s.label}
          </button>
        ))}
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
        <div className="space-y-3">
          {complaints.map(c => (
            <div key={c.id} className=" p-4">
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-3">
                  <span className="text-xs" style={{ color: 'rgba(255,255,255,0.4)' }}>订单：{c.order_no}</span>
                  <span className={`admin-status ${statusConfig[c.status] || 'admin-status-gray'}`}>{c.status_text}</span>
                </div>
                <span className="text-xs" style={{ color: 'rgba(255,255,255,0.25)' }}>{c.created_at?.split('T')[0]}</span>
              </div>
              <div className="text-sm mb-2 flex gap-4">
                <span className="" style={{ color: 'rgba(255,255,255,0.4)' }}>用户：{c.user_name}</span>
                <span className="" style={{ color: 'rgba(255,255,255,0.4)' }}>师傅：{c.master_name}</span>
              </div>
              <p className="text-sm p-3 rounded-xl mb-3" style={{ background: 'rgba(255,255,255,0.03)', color: 'rgba(255,255,255,0.7)' }}>{c.content || '暂无描述'}</p>
              {c.status !== 2 && (
                handlingId === c.id ? (
                  <div className="flex gap-2">
                    <input type="text" value={handleResult} onChange={e => setHandleResult(e.target.value)} placeholder="输入处理结果..." className="" />
                    <button onClick={() => submitHandle(c.id, 1)} className="text-xs px-3 py-1.5 rounded-lg" style={{ color: '#F05A28', border: '1px solid rgba(240,90,40,0.3)' }}>标记处理中</button>
                    <button onClick={() => submitHandle(c.id, 2)} className="text-xs px-3 py-1.5 rounded-lg" style={{ color: '#00B578', border: '1px solid rgba(0,181,120,0.3)' }}>完结</button>
                    <button onClick={() => setHandlingId(null)} className="text-xs  px-3 py-1.5" style={{ color: 'rgba(255,255,255,0.4)' }}>取消</button>
                  </div>
                ) : (
                  <button onClick={() => setHandlingId(c.id)} className="text-sm text-primary font-medium flex items-center gap-1">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" /></svg>
                    处理投诉
                  </button>
                )
              )}
            </div>
          ))}
          {complaints.length === 0 && (
            <div className=" p-8 text-center">
              <div className="flex flex-col items-center">
                <svg className="w-12 h-12 mb-3" style={{ color: 'rgba(255,255,255,0.25)' }} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" /></svg>
                <span className="text-sm" style={{ color: 'rgba(255,255,255,0.4)' }}>暂无投诉记录</span>
                <span className="text-xs  mt-1" style={{ color: 'rgba(255,255,255,0.25)' }}>用户投诉将自动显示于此</span>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
