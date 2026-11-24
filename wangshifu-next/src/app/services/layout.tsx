import type { Metadata } from 'next';
import type { ReactNode } from 'react';

export const metadata: Metadata = {
  title: '全部维修服务',
  description: '西安上门维修服务列表：水电维修、管道疏通、卫浴洁具、防水补漏、门窗维修、墙面地面、吊顶、家具、安装打孔，明码标价按项收费。',
  alternates: { canonical: '/services/' },
  robots: { index: true, follow: true },
};

export default function ServicesLayout({ children }: { children: ReactNode }) {
  return children;
}
