'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { adminLogin } from '@/lib/admin-api';
import { setToken, setAdminInfo } from '@/lib/auth';

export default function AdminLoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res: any = await adminLogin(username, password);
      if (res.code === 0) {
        setToken(res.data.token);
        setAdminInfo(res.data.admin_info);
        router.push('/admin/');
      } else {
        setError(res.message || '登录失败');
      }
    } catch (err: any) {
      setError(err.message || '登录失败');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen relative flex items-center justify-center p-4 overflow-hidden"
      style={{ background: 'radial-gradient(ellipse at 20% 50%, rgba(240,90,40,0.15) 0%, transparent 50%), radial-gradient(ellipse at 80% 20%, rgba(255,122,77,0.1) 0%, transparent 40%), #050505' }}
    >
      {/* 背景网格纹理 */}
      <div className="absolute inset-0 opacity-[0.03]"
        style={{
          backgroundImage: 'linear-gradient(rgba(255,255,255,0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.1) 1px, transparent 1px)',
          backgroundSize: '60px 60px'
        }}
      />

      {/* 浮动光球装饰 */}
      <div className="absolute top-1/4 left-1/4 w-64 h-64 rounded-full opacity-20 blur-[100px]"
        style={{ background: 'radial-gradient(circle, #F05A28 0%, transparent 70%)' }}
      />
      <div className="absolute bottom-1/4 right-1/4 w-48 h-48 rounded-full opacity-15 blur-[80px]"
        style={{ background: 'radial-gradient(circle, #FF7A4D 0%, transparent 70%)' }}
      />

      <div className="w-full max-w-md relative z-10">
        {/* Logo 区 */}
        <div className="text-center mb-8">
          <div className="w-20 h-20 rounded-2xl mx-auto mb-5 relative"
            style={{
              background: 'linear-gradient(135deg, #F05A28 0%, #FF7A4D 50%, #F05A28 100%)',
              boxShadow: '0 0 40px rgba(240,90,40,0.3), 0 8px 32px rgba(240,90,40,0.2), inset 0 1px 1px rgba(255,255,255,0.2)'
            }}
          >
            <div className="absolute inset-0 rounded-2xl flex items-center justify-center">
              <svg className="w-10 h-10 text-white drop-shadow-lg" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
                <path strokeLinecap="round" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
              </svg>
            </div>
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tight mb-1">王师傅管理后台</h1>
          <p className="text-sm text-white/40">Wangshifu Admin Console</p>
        </div>

        {/* 玻璃态登录卡片 */}
        <div className="relative rounded-2xl p-8 overflow-hidden"
          style={{
            background: 'rgba(255,255,255,0.03)',
            backdropFilter: 'blur(24px) saturate(180%)',
            WebkitBackdropFilter: 'blur(24px) saturate(180%)',
            border: '1px solid rgba(255,255,255,0.08)',
            boxShadow: '0 8px 32px rgba(0,0,0,0.4), inset 0 1px 1px rgba(255,255,255,0.05)'
          }}
        >
          {/* 卡片顶部高光 */}
          <div className="absolute top-0 left-0 right-0 h-px"
            style={{ background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.15), transparent)' }}
          />

          {error && (
            <div className="mb-5 p-3 rounded-xl text-sm text-center"
              style={{
                background: 'rgba(255,77,79,0.1)',
                border: '1px solid rgba(255,77,79,0.2)',
                color: '#FF6B6B'
              }}
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="text-xs font-medium text-white/50 block mb-2 uppercase tracking-wider">用户名</label>
              <div className="relative">
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="请输入管理员用户名"
                  className="w-full h-12 px-4 rounded-xl text-sm text-white placeholder-white/20 transition-all duration-300 outline-none"
                  style={{
                    background: 'rgba(0,0,0,0.3)',
                    border: '1px solid rgba(255,255,255,0.08)',
                  }}
                  onFocus={(e) => {
                    e.target.style.borderColor = 'rgba(240,90,40,0.5)';
                    e.target.style.boxShadow = '0 0 0 3px rgba(240,90,40,0.1), inset 0 1px 1px rgba(255,255,255,0.05)';
                  }}
                  onBlur={(e) => {
                    e.target.style.borderColor = 'rgba(255,255,255,0.08)';
                    e.target.style.boxShadow = 'none';
                  }}
                  required
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-medium text-white/50 block mb-2 uppercase tracking-wider">密码</label>
              <div className="relative">
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="请输入密码"
                  className="w-full h-12 px-4 rounded-xl text-sm text-white placeholder-white/20 transition-all duration-300 outline-none"
                  style={{
                    background: 'rgba(0,0,0,0.3)',
                    border: '1px solid rgba(255,255,255,0.08)',
                  }}
                  onFocus={(e) => {
                    e.target.style.borderColor = 'rgba(240,90,40,0.5)';
                    e.target.style.boxShadow = '0 0 0 3px rgba(240,90,40,0.1), inset 0 1px 1px rgba(255,255,255,0.05)';
                  }}
                  onBlur={(e) => {
                    e.target.style.borderColor = 'rgba(255,255,255,0.08)';
                    e.target.style.boxShadow = 'none';
                  }}
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full h-12 rounded-xl font-semibold text-sm text-white transition-all duration-300 flex items-center justify-center gap-2 relative overflow-hidden disabled:opacity-50"
              style={{
                background: 'linear-gradient(135deg, #F05A28 0%, #E8451A 100%)',
                boxShadow: '0 4px 24px rgba(240,90,40,0.35), 0 1px 2px rgba(0,0,0,0.3), inset 0 1px 1px rgba(255,255,255,0.2)'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'translateY(-1px)';
                e.currentTarget.style.boxShadow = '0 8px 32px rgba(240,90,40,0.45), 0 1px 2px rgba(0,0,0,0.3), inset 0 1px 1px rgba(255,255,255,0.2)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'translateY(0)';
                e.currentTarget.style.boxShadow = '0 4px 24px rgba(240,90,40,0.35), 0 1px 2px rgba(0,0,0,0.3), inset 0 1px 1px rgba(255,255,255,0.2)';
              }}
            >
              {loading ? (
                <>
                  <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-30" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" />
                    <path className="opacity-90" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  <span>登录中</span>
                </>
              ) : (
                <span>安全登录</span>
              )}
            </button>
          </form>

          <div className="mt-6 pt-5"
            style={{ borderTop: '1px solid rgba(255,255,255,0.06)' }}
          >
            <p className="text-xs text-white/25 text-center">
              测试账号：admin / admin123
            </p>
          </div>
        </div>

        {/* 底部安全标识 */}
        <div className="flex items-center justify-center gap-2 mt-6">
          <svg className="w-3.5 h-3.5 text-white/20" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
          </svg>
          <span className="text-[11px] text-white/20">HTTPS 加密传输 · JWT 安全认证</span>
        </div>
      </div>
    </div>
  );
}
