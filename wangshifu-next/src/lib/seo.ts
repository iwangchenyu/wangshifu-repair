// SEO 配置常量
export const SEO_CONFIG = {
  siteName: '王师傅维修 - 西安上门维修平台',
  titleTemplate: '%s | 王师傅维修',
  defaultTitle: '王师傅维修 - 西安上门维修平台_水电管道门窗墙面_30分钟极速上门',
  description: '王师傅维修平台提供西安地区专业上门维修服务，涵盖水电维修、管道疏通、卫浴洁具、防水补漏、门窗维修、墙面翻新、吊顶维修、家具维修、安装服务等9大品类。30分钟极速响应，90天质保，价格透明。',
  keywords: '西安维修,上门维修,家庭维修,水电维修,管道疏通,卫浴维修,门窗维修,墙面翻新,防水补漏,吊顶维修,家具维修,安装服务,王师傅维修,旧房翻新,西安家政',
  geoRegion: 'CN-SX',
  geoPlacename: '西安',
  geoPosition: '34.3416;108.9398',
  icbm: '34.3416, 108.9398',
  author: '西安王师傅装修工程有限公司',
  canonical: 'https://xiu.iwangshifu.com/',
  ogImage: 'https://xiu.iwangshifu.com/og-image.jpg',
  // 结构化数据所需字段
  phone: '+86-13259955338',
  openingHours: 'Mo-Su 08:00-22:00',
  services: [
    '水电维修',
    '管道疏通',
    '卫浴洁具维修',
    '防水补漏',
    '门窗维修',
    '墙面地面维修',
    '吊顶维修',
    '家具维修',
    '安装打孔服务',
  ],
};

export interface SeoProps {
  title?: string;
  description?: string;
  keywords?: string;
  canonical?: string;
  noIndex?: boolean;
}
