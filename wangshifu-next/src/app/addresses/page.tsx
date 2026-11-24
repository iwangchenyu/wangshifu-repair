'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import SeoHead from '@/components/SeoHead';
import Loading from '@/components/Loading';
import { isLoggedIn } from '@/lib/auth';
import { getAddresses, createAddress, updateAddress, deleteAddress, setDefaultAddress, Address } from '@/lib/api';
import MapPicker from '@/components/MapPicker';
import { toast } from '@/components/Toast';

const tagColors: Record<string, string> = {
  '家': 'bg-warning-light text-primary',
  '公司': 'bg-[#F3E8FF] text-[#722ED1]',
  '学校': 'bg-success-light text-success',
  '其他': 'bg-bg text-text-muted',
};

export default function AddressesPage() {
  const router = useRouter();
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formData, setFormData] = useState({
    contact_name: '',
    contact_phone: '',
    address: '',
    tag: '家',
    is_default: 0,
  });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isLoggedIn()) {
      router.push('/login/');
      return;
    }
    loadAddresses();
  }, [router]);

  const loadAddresses = () => {
    setLoading(true);
    setError('');
    getAddresses()
      .then((res: any) => {
        if (res.code === 0) setAddresses(res.data || []);
        else setError(res.message || '获取地址失败');
        setLoading(false);
      })
      .catch((err: any) => { setError(err.message || '获取地址失败'); setLoading(false); });
  };

  const handleEdit = (addr: Address) => {
    setEditingId(addr.id);
    setFormData({
      contact_name: addr.contact_name,
      contact_phone: addr.contact_phone,
      address: addr.address,
      tag: addr.tag || '家',
      is_default: addr.is_default,
    });
    setShowForm(true);
  };

  const handleDelete = (id: number) => {
    if (!confirm('确定删除这个地址吗？')) return;
    deleteAddress(id)
      .then(() => loadAddresses())
      .catch((err: any) => toast(err.message || '删除失败'));
  };

  const handleSetDefault = (id: number) => {
    setDefaultAddress(id)
      .then(() => loadAddresses())
      .catch((err: any) => toast(err.message || '设置失败'));
  };

  const handleSubmit = () => {
    if (!formData.contact_name.trim() || !formData.contact_phone.trim() || !formData.address.trim()) {
      toast('请填写完整信息');
      return;
    }
    if (!/^1[3-9]\d{9}$/.test(formData.contact_phone)) {
      toast('请输入正确的手机号');
      return;
    }
    setSubmitting(true);
    const action = editingId ? updateAddress(editingId, formData) : createAddress(formData);
    action
      .then(() => {
        setShowForm(false);
        setEditingId(null);
        setFormData({ contact_name: '', contact_phone: '', address: '', tag: '家', is_default: 0 });
        loadAddresses();
      })
      .catch((err: any) => toast(err.message || '保存失败'))
      .finally(() => setSubmitting(false));
  };

  const resetForm = () => {
    setShowForm(false);
    setEditingId(null);
    setFormData({ contact_name: '', contact_phone: '', address: '', tag: '家', is_default: 0 });
  };

  return (
    <>
      <SeoHead title="地址管理" description="管理您的服务地址，方便快速下单预约维修服务。" />
      <div className="px-4 py-6 max-w-7xl mx-auto pb-24">
        {/* 头部 */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 mb-6 md:mb-8">
          <div>
            <h2 className="text-xl md:text-2xl font-bold text-text-primary">地址管理</h2>
            <p className="text-sm text-text-muted mt-1">管理您的服务地址，方便快速下单</p>
          </div>
          {!showForm && (
            <button
              onClick={() => { setShowForm(true); setEditingId(null); }}
              className="btn-primary text-sm md:text-base px-5 py-2.5 w-fit"
            >
              + 添加地址
            </button>
          )}
        </div>

        {/* 表单区域 */}
        {showForm && (
          <div className="card p-4 md:p-6 mb-6 md:mb-8 hover:shadow-lg transition-shadow">
            <h3 className="text-base md:text-lg font-bold text-text-primary mb-4">{editingId ? '编辑地址' : '新增地址'}</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 md:gap-4">
              <input
                type="text"
                value={formData.contact_name}
                onChange={(e) => setFormData({ ...formData, contact_name: e.target.value })}
                placeholder="联系人姓名"
                className="input-field h-12 text-base"
                maxLength={20}
              />
              <input
                type="tel"
                value={formData.contact_phone}
                onChange={(e) => setFormData({ ...formData, contact_phone: e.target.value })}
                placeholder="手机号"
                className="input-field h-12 text-base"
                maxLength={11}
              />
              <div className="md:col-span-2">
                <MapPicker
                  address={formData.address}
                  onAddressChange={(addr) => setFormData({ ...formData, address: addr })}
                  placeholder="点击地图选点或手动输入地址"
                />
              </div>
              <div className="md:col-span-2">
                <label className="text-sm text-text-muted mb-2 block">标签</label>
                <div className="flex gap-2 flex-wrap">
                  {Object.keys(tagColors).map((tag) => (
                    <button
                      key={tag}
                      onClick={() => setFormData({ ...formData, tag })}
                      className={`px-4 py-2 rounded-full text-sm transition-all ${
                        formData.tag === tag ? tagColors[tag] : 'bg-bg text-text-muted hover:bg-border'
                      }`}
                    >
                      {tag}
                    </button>
                  ))}
                </div>
              </div>
              <div className="md:col-span-2">
                <label className="flex items-center gap-2 text-sm text-text-muted cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.is_default === 1}
                    onChange={(e) => setFormData({ ...formData, is_default: e.target.checked ? 1 : 0 })}
                    className="w-5 h-5 accent-primary"
                  />
                  设为默认地址
                </label>
              </div>
            </div>
            <div className="flex gap-3 pt-4 md:pt-6">
              <button
                onClick={handleSubmit}
                disabled={submitting}
                className="btn-primary px-8 py-2.5 text-sm md:text-base"
              >
                {submitting ? '保存中...' : '保存'}
              </button>
              <button
                onClick={resetForm}
                className="px-8 py-2.5 text-sm md:text-base border border-border rounded-[12px] text-text-muted hover:bg-bg transition-colors"
              >
                取消
              </button>
            </div>
          </div>
        )}

        {/* 地址列表 */}
        {loading ? (
          <Loading />
        ) : error ? (
          <div className="text-center py-12 md:py-16">
            <div className="text-4xl md:text-5xl mb-3">⚠️</div>
            <p className="text-danger text-sm md:text-base mb-4">{error}</p>
            <button onClick={loadAddresses} className="btn-primary text-sm px-6 py-2.5">重新加载</button>
          </div>
        ) : addresses.length === 0 && !showForm ? (
          <div className="text-center py-12 md:py-16">
            <div className="text-4xl md:text-5xl mb-3">📍</div>
            <p className="text-text-muted text-sm md:text-base mb-4">还没有添加地址</p>
            <button onClick={() => setShowForm(true)} className="btn-primary text-sm px-6 py-2.5">
              添加第一个地址
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-5">
            {addresses.map((addr) => (
              <div key={addr.id} className="card hover:shadow-lg hover:-translate-y-0.5 transition-all p-4 md:p-5">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${tagColors[addr.tag || '其他'] || tagColors['其他']}`}>
                      {addr.tag || '其他'}
                    </span>
                    {addr.is_default === 1 && (
                      <span className="text-xs px-2.5 py-1 rounded-full bg-primary text-white font-medium">默认</span>
                    )}
                  </div>
                  <div className="flex gap-3">
                    <button onClick={() => handleEdit(addr)} className="text-sm text-primary font-medium hover:underline">编辑</button>
                    <button onClick={() => handleDelete(addr.id)} className="text-sm text-danger font-medium hover:underline">删除</button>
                  </div>
                </div>
                <p className="font-medium text-sm md:text-base text-text-primary mb-1">{addr.contact_name} {addr.contact_phone}</p>
                <p className="text-xs md:text-sm text-text-muted mb-3">{addr.address}</p>
                {addr.is_default !== 1 && (
                  <button
                    onClick={() => handleSetDefault(addr.id)}
                    className="text-xs md:text-sm text-text-tertiary hover:text-primary transition-colors"
                  >
                    设为默认
                  </button>
                )}
              </div>
            ))}
          </div>
        )}

        <Link href="/profile/" className="block text-center text-sm text-text-muted py-3 mt-6 hover:text-primary transition-colors">
          ← 返回个人中心
        </Link>
      </div>
    </>
  );
}
