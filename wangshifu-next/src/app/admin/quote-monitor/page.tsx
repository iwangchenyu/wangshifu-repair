'use client';

import { useState, useEffect } from 'react';
import Loading from '@/components/Loading';
import { getQuoteMonitor } from '@/lib/admin-api';

export default function QuoteMonitorPage() {
  const [quotes, setQuotes] = useState<any[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');


  const loadData = () => {
    setLoading(true);
    getQuoteMonitor()
      .then((res: any) => { if (res.code === 0) { setQuotes(res.data?.list || []); setStats(res.data?.stats); } else setError(res.message); setLoading(false); })
      .catch((err: any) => { setError(err.message); setLoading(false); });
  };

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="mb-6">
        <h1 className="text-xl font-bold" style={{ color: '#ffffff' }}>报价监控</h1>
        <p className="text-sm mt-1" style={{ color: 'rgba(255,255,255,0.4)' }}>监控师傅报价合理性，防止价格偏离</p>
      </div>

      {stats && (
        <div className="grid grid-cols-3 gap-4 mb-4">
          <div className="admin-stat-card">
            <div className="admin-stat-icon" style={{ background: '#F05A2815', color: '#F05A28', borderRadius: 10, boxShadow: '0 0 12px #F05A2820' }}>
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z" /></svg>
            </div>
            <p className="admin-stat-value mt-3">{stats.total_quotes}</p>
            <p className="admin-stat-label">总报价数</p>
          </div>
          <div className="admin-stat-card">
            <div className="admin-stat-icon" style={{ background: '#00B57815', color: '#00B578', borderRadius: 10, boxShadow: '0 0 12px #00B57820' }}>
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M7 12l3-3 3 3 4-4M8 21l4-4 4 4M3 4h18M4 4h16v12a1 1 0 01-1 1H5a1 1 0 01-1-1V4z" /></svg>
            </div>
            <p className="admin-stat-value mt-3">¥{(stats.avg_amount || 0).toFixed(2)}</p>
            <p className="admin-stat-label">平均报价</p>
          </div>
          <div className="admin-stat-card">
            <div className="admin-stat-icon" style={{ color: '#FF6B6B' }}>
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
            </div>
            <p className="admin-stat-value mt-3" style={{ color: '#FF6B6B' }}>{quotes.filter(q => parseFloat(q.deviation?.replace('%', '') || 0) > 50).length}</p>
            <p className="admin-stat-label">偏离异常</p>
          </div>
        </div>
      )}

      {loading ? <Loading /> : error ? (
        <div className="text-center py-12">
          <div className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4" style={{ background: 'rgba(255,77,79,0.1)', border: '1px solid rgba(255,77,79,0.2)' }}>
            <svg className="w-8 h-8" style={{ color: '#FF6B6B' }} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
          </div>
          <p className="text-sm mb-4" style={{ color: '#FF6B6B' }}>{error}</p>
          <button onClick={loadData} className="btn-primary text-sm">重试</button>
        </div>
      ) : (
        <div className="admin-card overflow-hidden">
          <table className="admin-table">
            <thead>
              <tr>
                <th>订单</th><th>用户</th><th>师傅</th><th>基础价</th><th>报价</th><th>偏离率</th><th>时间</th>
              </tr>
            </thead>
            <tbody>
              {quotes.map(q => (
                <tr key={q.id} className={parseFloat(q.deviation?.replace('%', '') || 0) > 50 ? '' : ''}>
                  <td>{q.order_no}</td>
                  <td>{q.user_name}</td>
                  <td>{q.master_name}</td>
                  <td>¥{q.base_price}</td>
                  <td className="font-semibold">¥{q.quote_amount}</td>
                  <td><span className={`font-medium ${parseFloat(q.deviation?.replace('%', '') || 0) > 30 ? '#FF4D4F' : 'rgba(255,255,255,0.4)'}`}>{q.deviation}</span></td>
                  <td className="" style={{ color: 'rgba(255,255,255,0.4)' }}>{q.created_at?.split('T')[0]}</td>
                </tr>
              ))}
              {quotes.length === 0 && (
                <tr>
                  <td colSpan={7} className="text-center py-12">
                    <div className="flex flex-col items-center">
                      <svg className="w-12 h-12 mb-3" style={{ color: 'rgba(255,255,255,0.25)' }} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" /></svg>
                      <span className="text-sm" style={{ color: 'rgba(255,255,255,0.4)' }}>暂无报价记录</span>
                      <span className="text-xs  mt-1" style={{ color: 'rgba(255,255,255,0.25)' }}>师傅报价后将自动显示</span>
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
