'use client';

import { useState, useEffect } from 'react';
import Loading from '@/components/Loading';
import { getAdminCoupons, createAdminCoupon, updateAdminCoupon, deleteAdminCoupon } from '@/lib/admin-api';
import { toast } from '@/components/Toast';

export default function AdminCouponsPage() {
  const [coupons, setCoupons] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({ name: '', code: '', type: 1, min_amount: 0, discount_amount: 0, total_count: 100, start_date: '', end_date: '' });


  const loadCoupons = () => {
    setLoading(true);
    getAdminCoupons()
      .then((res: any) => { if (res.code === 0) setCoupons(res.data?.list || []); else setError(res.message); setLoading(false); })
      .catch((err: any) => { setError(err.message); setLoading(false); });
  };

  const handleCreate = () => {
    if (!formData.name || !formData.code) { toast('请填写完整'); return; }
    createAdminCoupon(formData)
      .then(() => { setShowForm(false); setFormData({ name: '', code: '', type: 1, min_amount: 0, discount_amount: 0, total_count: 100, start_date: '', end_date: '' }); loadCoupons(); })
      .catch((err: any) => toast(err.message));
  };

  const handleToggle = (id: number, isActive: number) => {
    updateAdminCoupon(id, { is_active: isActive === 1 ? 0 : 1 })
      .then(() => loadCoupons())
      .catch((err: any) => toast(err.message));
  };

  const handleDelete = (id: number) => {
    if (!confirm('确定删除此优惠券？')) return;
    deleteAdminCoupon(id)
      .then(() => loadCoupons())
      .catch((err: any) => toast(err.message));
  };

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold" style={{ color: '#ffffff' }}>优惠券管理</h1>
          <p className="text-sm mt-1" style={{ color: 'rgba(255,255,255,0.4)' }}>创建、启停和管理平台优惠券活动</p>
        </div>
        <button onClick={() => setShowForm(true)} className="btn-primary text-sm px-4 py-2 flex items-center gap-1.5">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
          新建优惠券
        </button>
      </div>

      {showForm && (
        <div className=" p-4 mb-4">
          <div className="grid grid-cols-2 gap-3">
            <input type="text" placeholder="优惠券名称" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} className="" />
            <input type="text" placeholder="优惠券码" value={formData.code} onChange={e => setFormData({...formData, code: e.target.value})} className="" />
            <select value={formData.type} onChange={e => setFormData({...formData, type: Number(e.target.value)})} className="">
              <option value={1}>满减券</option>
              <option value={2}>折扣券</option>
              <option value={3}>免上门费</option>
            </select>
            <input type="number" placeholder="最低消费金额" value={formData.min_amount} onChange={e => setFormData({...formData, min_amount: Number(e.target.value)})} className="" />
            <input type="number" placeholder="优惠金额" value={formData.discount_amount} onChange={e => setFormData({...formData, discount_amount: Number(e.target.value)})} className="" />
            <input type="number" placeholder="发放数量" value={formData.total_count} onChange={e => setFormData({...formData, total_count: Number(e.target.value)})} className="" />
            <input type="date" value={formData.start_date} onChange={e => setFormData({...formData, start_date: e.target.value})} className="" />
            <input type="date" value={formData.end_date} onChange={e => setFormData({...formData, end_date: e.target.value})} className="" />
            <div className="col-span-2 flex gap-2 pt-2">
              <button onClick={handleCreate} className="btn-primary text-sm px-4 py-2">保存</button>
              <button onClick={() => setShowForm(false)} className="btn-secondary text-sm px-4 py-2">取消</button>
            </div>
          </div>
        </div>
      )}

      {loading ? <Loading /> : error ? (
        <div className="text-center py-12">
          <div className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4" style={{ background: 'rgba(255,77,79,0.1)', border: '1px solid rgba(255,77,79,0.2)' }}>
            <svg className="w-8 h-8" style={{ color: '#FF6B6B' }} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
          </div>
          <p className="text-sm mb-4" style={{ color: '#FF6B6B' }}>{error}</p>
          <button onClick={loadCoupons} className="btn-primary text-sm">重试</button>
        </div>
      ) : (
        <div className=" overflow-hidden">
          <table className="admin-table">
            <thead>
              <tr>
                <th>名称</th><th>类型</th><th>门槛</th><th>优惠</th><th>数量</th><th>有效期</th><th>状态</th><th>操作</th>
              </tr>
            </thead>
            <tbody>
              {coupons.map(c => (
                <tr key={c.id}>
                  <td className="font-semibold">{c.name}</td>
                  <td>{c.type_text}</td>
                  <td>¥{c.min_amount}</td>
                  <td className="font-semibold" style={{ color: '#F05A28' }}>¥{c.discount_amount}</td>
                  <td>{c.total_count}</td>
                  <td className="" style={{ color: 'rgba(255,255,255,0.4)' }}>{c.start_date?.split('T')[0]} ~ {c.end_date?.split('T')[0]}</td>
                  <td><span className={`admin-status ${c.is_active ? 'admin-status-success' : 'admin-status-gray'}`}>{c.is_active ? '启用' : '停用'}</span></td>
                  <td className="space-x-2">
                    <button onClick={() => handleToggle(c.id, c.is_active)} className="text-xs font-medium hover:underline" style={{ color: '#F05A28' }}>{c.is_active ? '停用' : '启用'}</button>
                    <button onClick={() => handleDelete(c.id)} className="text-xs  font-medium hover:underline" style={{ color: '#FF6B6B' }}>删除</button>
                  </td>
                </tr>
              ))}
              {coupons.length === 0 && (
                <tr>
                  <td colSpan={8} className="text-center py-12">
                    <div className="flex flex-col items-center">
                      <svg className="w-12 h-12 mb-3" style={{ color: 'rgba(255,255,255,0.25)' }} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 5v2m0 4v2m0 4v2M5 5a2 2 0 00-2 2v3a2 2 0 110 4v3a2 2 0 002 2h14a2 2 0 002-2v-3a2 2 0 110-4V7a2 2 0 00-2-2H5z" /></svg>
                      <span className="text-sm" style={{ color: 'rgba(255,255,255,0.4)' }}>暂无优惠券</span>
                      <span className="text-xs  mt-1" style={{ color: 'rgba(255,255,255,0.25)' }}>点击「新建优惠券」按钮添加</span>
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
