'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { login } from '@/lib/api';
import { setToken, setUserInfo } from '@/lib/auth';
import SeoHead from '@/components/SeoHead';

export default function LoginPage() {
  const router = useRouter();
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res: any = await login(phone, password);
      if (res.code === 0) {
        setToken(res.data.token);
        setUserInfo(res.data.user_info);
        router.push('/');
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
    <>
      <SeoHead title="用户登录" description="登录王师傅维修平台，预约西安上门维修服务" />
      <div className="min-h-screen bg-bg flex items-center justify-center px-4 py-8">
        <div className="max-w-6xl w-full grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-16 items-center">
          {/* 左侧 - 品牌展示 */}
          <div className="hidden md:flex flex-col items-center text-center">
            <div className="w-32 h-32 rounded-[24px] bg-gradient-to-br from-primary to-[#FF7A4D] flex items-center justify-center text-6xl shadow-xl mb-6">
              🔧
            </div>
            <h1 className="text-3xl font-bold text-text-primary mb-3">王师傅维修</h1>
            <p className="text-lg text-text-muted mb-6">西安专业上门维修服务平台</p>
            <div className="grid grid-cols-3 gap-4 w-full max-w-sm">
              {[
                { icon: '⚡', label: '30分钟上门' },
                { icon: '🛡️', label: '平台担保' },
                { icon: '🔄', label: '90天质保' },
              ].map((item, i) => (
                <div key={i} className="text-center p-3 rounded-[12px] bg-white shadow-sm">
                  <div className="text-2xl mb-1">{item.icon}</div>
                  <p className="text-xs text-text-muted">{item.label}</p>
                </div>
              ))}
            </div>
          </div>

          {/* 右侧 - 登录表单 */}
          <div className="w-full max-w-md mx-auto">
            {/* 移动端品牌 */}
            <div className="md:hidden text-center mb-8">
              <div className="w-20 h-20 rounded-[16px] bg-gradient-to-br from-primary to-[#FF7A4D] flex items-center justify-center text-4xl shadow-lg mx-auto mb-4">
                🔧
              </div>
              <h1 className="text-xl font-bold text-text-primary">王师傅维修</h1>
              <p className="text-sm text-text-muted mt-1">西安专业上门维修服务</p>
            </div>

            <div className="card p-6 md:p-8 hover:shadow-lg transition-shadow">
              <h2 className="text-lg md:text-xl font-bold text-text-primary text-center mb-6 md:mb-8">欢迎登录</h2>

              {error && (
                <div className="mb-4 p-3 bg-danger-light text-danger rounded-[12px] text-sm text-center">
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-5">
                <div>
                  <label htmlFor="login-phone" className="text-sm text-text-muted block mb-2">手机号</label>
                  <div className="relative">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-sm text-text-muted" aria-hidden="true">+86</span>
                    <input
                      id="login-phone"
                      name="phone"
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="请输入手机号"
                      className="input-field pl-12 h-12 text-base"
                      maxLength={11}
                      autoComplete="tel"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="login-password" className="text-sm text-text-muted block mb-2">密码</label>
                  <input
                    id="login-password"
                    name="password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="请输入密码"
                    className="input-field h-12 text-base"
                    autoComplete="current-password"
                    required
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full btn-primary py-3.5 text-base mt-2"
                >
                  {loading ? '登录中...' : '登录'}
                </button>
              </form>

              <p className="text-xs text-text-tertiary text-center mt-5">
                登录即代表同意《用户协议》和《隐私政策》
              </p>

            </div>

            <div className="text-center mt-6">
              <Link href="/" className="text-sm text-primary font-medium hover:underline">← 返回首页</Link>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
