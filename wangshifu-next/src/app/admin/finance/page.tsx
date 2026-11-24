'use client';

import { useState, useEffect } from 'react';
import Loading from '@/components/Loading';
import { getFinanceOverview, getTransactions, getWithdrawals, auditWithdrawal } from '@/lib/admin-api';
import { toast } from '@/components/Toast';

const tabs = [
  { key: 'overview', label: '财务概览' },
  { key: 'transactions', label: '交易流水' },
  { key: 'withdrawals', label: '提现审核' },
];

export default function AdminFinancePage() {
  const [activeTab, setActiveTab] = useState('overview');
  const [overview, setOverview] = useState<any>(null);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [withdrawals, setWithdrawals] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    loadData();
  }, [activeTab]);

  const loadData = () => {
    setLoading(true);
    setError('');
    if (activeTab === 'overview') {
      getFinanceOverview('month')
        .then((res: any) => { if (res.code === 0) setOverview(res.data); else setError(res.message); setLoading(false); })
        .catch((err: any) => { setError(err.message); setLoading(false); });
    } else if (activeTab === 'transactions') {
      getTransactions()
        .then((res: any) => { if (res.code === 0) setTransactions(res.data?.list || []); else setError(res.message); setLoading(false); })
        .catch((err: any) => { setError(err.message); setLoading(false); });
    } else {
      getWithdrawals('pending')
        .then((res: any) => { if (res.code === 0) setWithdrawals(res.data?.list || []); else setError(res.message); setLoading(false); })
        .catch((err: any) => { setError(err.message); setLoading(false); });
    }
  };

  const handleAudit = (id: number, action: 'approve' | 'reject') => {
    auditWithdrawal(id, { action })
      .then(() => { toast(action === 'approve' ? '已批准' : '已拒绝'); loadData(); })
      .catch((err: any) => toast(err.message));
  };

  const txStatus: Record<number, string> = {
    0: 'admin-status-primary',
    1: 'admin-status-success',
    2: 'admin-status-danger',
  };

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="mb-6">
        <h1 className="text-xl font-bold" style={{ color: '#ffffff' }}>财务管理</h1>
        <p className="text-sm mt-1" style={{ color: 'rgba(255,255,255,0.4)' }}>监控平台资金流转与师傅提现审批</p>
      </div>

      <div className="flex gap-2 mb-4">
        {tabs.map(t => (
          <button key={t.key} onClick={() => setActiveTab(t.key)} className={`admin-filter-chip ${activeTab === t.key ? 'admin-filter-chip-active' : 'admin-filter-chip-inactive'}`}>
            {t.label}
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
      ) : activeTab === 'overview' ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: '总收入', value: `¥${(overview?.total_revenue || 0).toFixed(2)}`, color: '#F05A28', iconBg: 'admin-stat-icon', icon: 'revenue' },
            { label: '平台佣金', value: `¥${(overview?.platform_commission || 0).toFixed(2)}`, color: '#F05A28', iconBg: 'admin-stat-icon', icon: 'commission' },
            { label: '师傅结算', value: `¥${(overview?.master_payout || 0).toFixed(2)}`, color: '#00B578', iconBg: 'admin-stat-icon', icon: 'payout' },
            { label: '净利润', value: `¥${(overview?.net_profit || 0).toFixed(2)}`, color: '#FF4D4F', iconBg: 'admin-stat-icon', icon: 'profit' },
          ].map((s, i) => (
            <div key={i} className="admin-stat-card">
              <div className={`w-10 h-10 rounded-[10px] ${s.iconBg} flex items-center justify-center`}>
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <p className="admin-stat-value mt-3">{s.value}</p>
              <p className="admin-stat-label">{s.label}</p>
            </div>
          ))}
        </div>
      ) : activeTab === 'transactions' ? (
        <div className="admin-card overflow-hidden">
          <table className="admin-table">
            <thead><tr><th>ID</th><th>类型</th><th>金额</th><th>状态</th><th>时间</th></tr></thead>
            <tbody>
              {transactions.map(t => (
                <tr key={t.id}>
                  <td>{t.id}</td>
                  <td>{t.type_text}</td>
                  <td className="font-semibold">¥{t.amount}</td>
                  <td><span className={`admin-status ${txStatus[t.status] || 'admin-status-gray'}`}>{t.status === 1 ? '成功' : t.status === 0 ? '处理中' : '失败'}</span></td>
                  <td className="" style={{ color: 'rgba(255,255,255,0.4)' }}>{t.created_at?.split('T')[0]}</td>
                </tr>
              ))}
              {transactions.length === 0 && (
                <tr><td colSpan={5} className="text-center py-12">
                  <div className="flex flex-col items-center">
                    <svg className="w-12 h-12 mb-3" style={{ color: 'rgba(255,255,255,0.25)' }} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" /></svg>
                    <span className="text-sm" style={{ color: 'rgba(255,255,255,0.4)' }}>暂无交易记录</span>
                    <span className="text-xs  mt-1" style={{ color: 'rgba(255,255,255,0.25)' }}>数据加载后将自动显示</span>
                  </div>
                </td></tr>
              )}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="admin-card overflow-hidden">
          <table className="admin-table">
            <thead><tr><th>师傅</th><th>金额</th><th>备注</th><th>时间</th><th>操作</th></tr></thead>
            <tbody>
              {withdrawals.map(w => (
                <tr key={w.id}>
                  <td>
                    <div className="font-medium">{w.master_name}</div>
                    <div className="text-xs" style={{ color: 'rgba(255,255,255,0.4)' }}>{w.master_phone}</div>
                  </td>
                  <td className="font-semibold" style={{ color: '#FF6B6B' }}>¥{w.amount}</td>
                  <td className="text-xs">{w.remark}</td>
                  <td className="" style={{ color: 'rgba(255,255,255,0.4)' }}>{w.created_at?.split('T')[0]}</td>
                  <td className="space-x-2">
                    <button onClick={() => handleAudit(w.id, 'approve')} className="text-xs font-medium hover:underline" style={{ color: '#00B578' }}>通过</button>
                    <button onClick={() => handleAudit(w.id, 'reject')} className="text-xs  font-medium hover:underline" style={{ color: '#FF6B6B' }}>拒绝</button>
                  </td>
                </tr>
              ))}
              {withdrawals.length === 0 && (
                <tr><td colSpan={5} className="text-center py-12">
                  <div className="flex flex-col items-center">
                    <svg className="w-12 h-12 mb-3" style={{ color: 'rgba(255,255,255,0.25)' }} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                    <span className="text-sm" style={{ color: 'rgba(255,255,255,0.4)' }}>暂无提现申请</span>
                    <span className="text-xs  mt-1" style={{ color: 'rgba(255,255,255,0.25)' }}>有新申请时将自动显示</span>
                  </div>
                </td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
