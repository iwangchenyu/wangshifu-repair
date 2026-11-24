'use client';

import { useState, useEffect } from 'react';
import Loading from '@/components/Loading';
import { getAdminOrders, assignOrder, exportOrders, AdminOrder } from '@/lib/admin-api';

const statusFilters = [
  { value: undefined, label: '全部' },
  { value: 10, label: '待定金' },
  { value: 20, label: '待接单' },
  { value: 30, label: '进行中' },
  { value: 80, label: '待评价' },
  { value: 90, label: '已完成' },
];

const statusColors: Record<number, string> = {
  10: 'admin-status-primary',
  20: 'admin-status-warning',
  30: 'admin-status-success',
  80: 'admin-status-warning',
  90: 'admin-status-gray',
};

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState<{ status?: number; keyword?: string; page?: number; page_size?: number }>({ page: 1, page_size: 20 });
  const [selectedIds, setSelectedIds] = useState<number[]>([]);

  useEffect(() => {
    loadOrders();
  }, [filter.status, filter.keyword, filter.page]);

  const loadOrders = () => {
    setLoading(true);
    setError('');
    getAdminOrders(filter)
      .then((res: any) => {
        if (res.code === 0) {
          setOrders(res.data?.list || []);
          setTotal(res.data?.total || 0);
        } else {
          setError(res.message || '获取订单失败');
        }
        setLoading(false);
      })
      .catch((err: any) => {
        setError(err.message || '获取订单失败');
        setLoading(false);
      });
  };

  const toggleSelect = (id: number) => {
    setSelectedIds(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]);
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === orders.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(orders.map(o => o.id));
    }
  };

  return (
    <div className="p-6 max-w-7xl mx-auto">
      {/* 页面标题 */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold" style={{ color: '#ffffff' }}>订单管理</h1>
          <p className="text-sm mt-1" style={{ color: 'rgba(255,255,255,0.4)' }}>共 <span className="font-semibold" style={{ color: '#F05A28' }}>{total}</span> 笔订单</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => exportOrders()} className="btn-primary text-sm px-4 py-2 flex items-center gap-2">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
            </svg>
            导出订单
          </button>
        </div>
      </div>

      {/* 筛选 */}
      <div className="admin- p-4 mb-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex gap-1">
            {statusFilters.map((s) => (
              <button
                key={s.label}
                onClick={() => setFilter({ ...filter, status: s.value, page: 1 })}
                className={`admin-filter-chip ${filter.status === s.value ? 'admin-filter-chip-active' : 'admin-filter-chip-inactive'}`}
              >
                {s.label}
              </button>
            ))}
          </div>
          <div className="flex-1 min-w-[200px] flex gap-2">
            <input
              type="text"
              placeholder="搜索订单号/手机号/师傅名"
              value={filter.keyword || ''}
              onChange={(e) => setFilter({ ...filter, keyword: e.target.value, page: 1 })}
              className="admin-input text-sm flex-1"
            />
            <input type="date" className="admin-input text-sm w-36" />
            <input type="date" className="admin-input text-sm w-36" />
            <button onClick={loadOrders} className="btn-primary text-sm px-4 py-2 whitespace-nowrap">搜索</button>
          </div>
        </div>
      </div>

      {loading ? (
        <Loading />
      ) : error ? (
        <div className="text-center py-12">
          <div className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4" style={{ background: 'rgba(255,77,79,0.1)', border: '1px solid rgba(255,77,79,0.2)' }}>
            <svg className="w-8 h-8" fill="none" stroke="#FF4D4F" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          </div>
          <p className="text-sm mb-4" style={{ color: '#FF6B6B' }}>{error}</p>
          <button onClick={loadOrders} className="btn-primary text-sm">重试</button>
        </div>
      ) : (
        <div className="admin- overflow-hidden">
          <table className="admin-table">
            <thead>
              <tr>
                <th className="w-12">
                  <input type="checkbox" checked={selectedIds.length === orders.length && orders.length > 0} onChange={toggleSelectAll} />
                </th>
                <th>订单号</th>
                <th>服务</th>
                <th>用户</th>
                <th>师傅</th>
                <th>金额</th>
                <th>状态</th>
                <th>下单时间</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => (
                <tr key={order.id}>
                  <td><input type="checkbox" checked={selectedIds.includes(order.id)} onChange={() => toggleSelect(order.id)} /></td>
                  <td className="font-semibold" style={{ color: '#ffffff' }}>{order.order_no}</td>
                  <td>{order.service_name}</td>
                  <td>
                    <div className="font-medium" style={{ color: '#ffffff' }}>{order.user_name}</div>
                    <div className="text-xs" style={{ color: 'rgba(255,255,255,0.4)' }}>{order.user_phone}</div>
                  </td>
                  <td>{order.master_name || <span style={{ color: 'rgba(255,255,255,0.4)' }}>未分配</span>}</td>
                  <td className="font-semibold" style={{ color: '#ffffff' }}>¥{order.actual_amount || order.total_amount}</td>
                  <td>
                    <span className={`admin-status ${statusColors[order.status] || 'admin-status-gray'}`}>
                      {order.status_text || '未知'}
                    </span>
                  </td>
                  <td style={{ color: 'rgba(255,255,255,0.4)' }}>{order.created_at?.split('T')[0]}</td>
                  <td>
                    <button className="text-xs font-medium hover:underline" style={{ color: '#F05A28' }}>详情</button>
                  </td>
                </tr>
              ))}
              {orders.length === 0 && (
                <tr>
                  <td colSpan={9} className="text-center py-12">
                    <div className="flex flex-col items-center">
                      <svg className="w-12 h-12 mb-3" fill="none" stroke="rgba(255,255,255,0.15)" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" />
                      </svg>
                      <span className="text-sm" style={{ color: 'rgba(255,255,255,0.3)' }}>暂无订单</span>
                      <span className="text-xs mt-1" style={{ color: 'rgba(255,255,255,0.2)' }}>筛选条件可清除后重试</span>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>

          {/* 分页 */}
          {total > 0 && (
            <div className="flex items-center justify-between px-4 py-3" style={{ borderTop: '1px solid rgba(255,255,255,0.06)', background: 'rgba(255,255,255,0.02)' }}>
              <span className="text-xs" style={{ color: 'rgba(255,255,255,0.4)' }}>共 <span className="font-semibold" style={{ color: '#ffffff' }}>{total}</span> 条，当前第 <span className="font-semibold" style={{ color: '#ffffff' }}>{filter.page || 1}</span> 页</span>
              <div className="admin-pagination">
                <button
                  onClick={() => setFilter({ ...filter, page: Math.max((filter.page || 1) - 1, 1) })}
                  disabled={(filter.page || 1) <= 1}
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
                </button>
                <span className="text-xs px-2" style={{ color: 'rgba(255,255,255,0.5)' }}>{filter.page || 1}</span>
                <button
                  onClick={() => setFilter({ ...filter, page: (filter.page || 1) + 1 })}
                  disabled={(filter.page || 1) * (filter.page_size || 20) >= total}
                >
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
