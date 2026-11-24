import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import Layout from '@/components/Layout';

// Inter 仅覆盖拉丁字符，作为数字/英文回退；中文由 app-body 的系统字体栈接管
const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });

export const metadata: Metadata = {
  metadataBase: new URL('https://xiu.iwangshifu.com'),
  title: {
    default: '王师傅维修 - 西安上门维修平台',
    template: '%s | 王师傅维修',
  },
  description: '王师傅维修平台提供西安地区专业上门维修服务，涵盖水电维修、管道疏通、卫浴洁具、防水补漏、门窗维修、墙面翻新等9大品类。30分钟极速响应，90天质保，价格透明。',
  keywords: '西安上门维修,西安水电维修,西安管道疏通,西安卫浴维修,西安门窗维修,西安墙面翻新',
  alternates: { canonical: '/' },
  openGraph: {
    type: 'website',
    siteName: '王师傅维修',
    locale: 'zh_CN',
    title: '王师傅维修 - 西安上门维修平台',
    description: '西安本地家庭维修：9大品类、40+项目、30分钟响应、90天质保。',
  },
  robots: { index: true, follow: true },
};

// 全站结构化数据：本地服务商家（App Router 下由根布局直接渲染，next/head 不生效）
const LOCAL_BUSINESS_JSONLD = {
  '@context': 'https://schema.org',
  '@type': 'LocalBusiness',
  name: '王师傅维修',
  description: '西安本地家庭上门维修服务：水电、管道、卫浴、防水补漏、门窗、墙面、吊顶、家具与安装服务。',
  url: 'https://xiu.iwangshifu.com/',
  telephone: '+86-13259955338',
  areaServed: '西安市',
  address: {
    '@type': 'PostalAddress',
    addressLocality: '西安市',
    addressRegion: '陕西省',
    addressCountry: 'CN',
  },
  openingHours: 'Mo-Su 08:00-22:00',
  priceRange: '¥50-¥500',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="zh-CN">
      <body className={`${inter.variable} app-body`}>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(LOCAL_BUSINESS_JSONLD) }}
        />
        <Layout>{children}</Layout>
      </body>
    </html>
  );
}
