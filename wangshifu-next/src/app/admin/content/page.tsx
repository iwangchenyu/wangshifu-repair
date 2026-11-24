'use client';

import { useState } from 'react';

const contentModules = [
  { id: 'banner', name: '首页轮播图', icon: 'carousel', description: '管理首页 Banner 展示内容', status: 'dev', count: 0 },
  { id: 'notice', name: '公告管理', icon: 'notice', description: '发布平台公告与通知', status: 'dev', count: 0 },
  { id: 'faq', name: '帮助中心', icon: 'faq', description: '常见问题与使用指南', status: 'dev', count: 0 },
  { id: 'seo', name: 'SEO 配置', icon: 'seo', description: '关键词、描述与搜索优化', status: 'dev', count: 0 },
];

const moduleIcons: Record<string, JSX.Element> = {
  carousel: (
    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
  ),
  notice: (
    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M11 5.882V19.24a1.76 1.76 0 01-3.417.592l-2.147-6.15M18 13a3 3 0 100-6M5.436 13.683A4.001 4.001 0 017 6h1.832c4.1 0 7.625-1.234 9.168-3v14c-1.543-1.766-5.067-3-9.168-3H7a3.988 3.988 0 01-1.564-.317z" /></svg>
  ),
  faq: (
    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
  ),
  seo: (
    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
  ),
};

export default function ContentPage() {
  const [activeTab, setActiveTab] = useState('banner');

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="mb-6">
        <h1 className="text-xl font-bold" style={{ color: '#ffffff' }}>内容管理</h1>
        <p className="text-sm mt-1" style={{ color: 'rgba(255,255,255,0.4)' }}>管理首页轮播图、公告、帮助中心与 SEO 配置</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {contentModules.map((mod) => (
          <button
            key={mod.id}
            onClick={() => setActiveTab(mod.id)}
            className={`card p-4 text-left transition-all duration-200 ${activeTab === mod.id ? 'ring-2 ring-primary/20 border-primary/30' : ''}`}
          >
            <div className={`w-10 h-10 rounded-[10px] flex items-center justify-center mb-3 ${activeTab === mod.id ? 'admin-stat-icon' : 'admin-stat-icon'}`}>
              {moduleIcons[mod.icon]}
            </div>
            <p className="font-semibold text-sm">{mod.name}</p>
            <p className="text-xs  mt-1" style={{ color: 'rgba(255,255,255,0.4)' }}>{mod.description}</p>
          </button>
        ))}
      </div>

      <div className="admin-card p-8 text-center">
        <div className="flex flex-col items-center">
          <div className="w-16 h-16 rounded-2xl flex items-center justify-center mb-4" style={{ background: 'rgba(255,255,255,0.03)' }}>
            {moduleIcons[contentModules.find(m => m.id === activeTab)?.icon || 'carousel']}
          </div>
          <h3 className="font-semibold  mb-2" style={{ color: '#ffffff' }}>{contentModules.find(m => m.id === activeTab)?.name}</h3>
          <p className="text-sm  mb-1" style={{ color: 'rgba(255,255,255,0.4)' }}>{contentModules.find(m => m.id === activeTab)?.description}</p>
          <p className="text-xs" style={{ color: 'rgba(255,255,255,0.25)' }}>功能开发中，敬请期待</p>
        </div>
      </div>
    </div>
  );
}
