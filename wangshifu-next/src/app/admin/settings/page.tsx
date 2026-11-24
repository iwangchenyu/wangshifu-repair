'use client';

import { useState, useEffect } from 'react';
import Loading from '@/components/Loading';
import { getSettings, updateSettings } from '@/lib/admin-api';
import { toast } from '@/components/Toast';

export default function SettingsPage() {
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);


  const loadData = () => {
    setLoading(true);
    getSettings()
      .then((res: any) => { if (res.code === 0) setSettings(res.data || {}); else setError(res.message); setLoading(false); })
      .catch((err: any) => { setError(err.message); setLoading(false); });
  };

  const handleSave = () => {
    setSaving(true);
    updateSettings(settings)
      .then(() => { toast('保存成功'); })
      .catch((err: any) => toast(err.message))
      .finally(() => setSaving(false));
  };

  const settingGroups = [
    {
      title: '佣金与费用',
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
      ),
      items: [
        { key: 'commission_rate', label: '平台抽佣比例', unit: '%', type: 'number' },
        { key: 'deposit_amount', label: '定金金额', unit: '元', type: 'number' },
      ],
    },
    {
      title: '服务规则',
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" /></svg>
      ),
      items: [
        { key: 'warranty_days', label: '保修天数', unit: '天', type: 'number' },
        { key: 'service_area_max', label: '最大服务半径', unit: 'km', type: 'number' },
      ],
    },
    {
      title: '提现设置',
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" /></svg>
      ),
      items: [
        { key: 'withdraw_min', label: '最低提现金额', unit: '元', type: 'number' },
        { key: 'withdraw_fee', label: '提现手续费', unit: '%', type: 'number' },
      ],
    },
  ];

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <div className="mb-6">
        <h1 className="text-xl font-bold" style={{ color: '#ffffff' }}>系统设置</h1>
        <p className="text-sm mt-1" style={{ color: 'rgba(255,255,255,0.4)' }}>配置平台核心运营参数与业务规则</p>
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
        <div className="space-y-4">
          {settingGroups.map((group) => (
            <div key={group.title} className=" p-5">
              <div className="flex items-center gap-2 mb-4 pb-3" style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: 'rgba(240,90,40,0.15)', color: '#F05A28' }}>
                  {group.icon}
                </div>
                <h3 className="font-semibold text-sm">{group.title}</h3>
              </div>
              <div className="space-y-3">
                {group.items.map((item) => (
                  <div key={item.key} className="flex items-center gap-4">
                    <label className="w-36 text-sm  flex-shrink-0" style={{ color: 'rgba(255,255,255,0.4)' }}>{item.label}</label>
                    <div className="flex items-center gap-2 flex-1">
                      <input
                        type={item.type}
                        value={settings[item.key] || ''}
                        onChange={e => setSettings({ ...settings, [item.key]: e.target.value })}
                        className=""
                      />
                      <span className="text-xs  w-8" style={{ color: 'rgba(255,255,255,0.25)' }}>{item.unit}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}

          <div className=" p-5 flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm" style={{ color: 'rgba(255,255,255,0.4)' }}>
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
              修改设置后点击保存立即生效
            </div>
            <button onClick={handleSave} disabled={saving} className="btn-primary text-sm px-6 py-2">
              {saving ? (
                <span className="flex items-center gap-2">
                  <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" /></svg>
                  保存中...
                </span>
              ) : '保存设置'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
