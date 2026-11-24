import type { Metadata } from 'next';
import HomePageClient from '@/components/HomePageClient';

export const metadata: Metadata = {
  title: '西安上门维修 - 水电管道门窗墙面 - 30分钟极速上门',
  description:
    '王师傅维修平台提供西安地区专业上门维修服务，涵盖水电维修、管道疏通、卫浴洁具、防水补漏、门窗维修、墙面翻新等9大品类。30分钟极速响应，90天质保，价格透明。立即预约，专业师傅上门服务。',
  keywords:
    '西安上门维修,西安水电维修,西安管道疏通,西安卫浴维修,西安门窗维修,西安墙面翻新,西安防水补漏,西安家具维修,西安安装服务,旧房翻新,家庭维修,王师傅维修',
  alternates: { canonical: '/' },
};

export default function HomePage() {
  return <HomePageClient />;
}
