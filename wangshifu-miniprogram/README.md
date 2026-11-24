# 王师傅维修平台 - 微信小程序

> 西安王师傅装修工程有限公司  
> 配套后端API：wangshifu-backend-v1.zip

## 项目概述

这是王师傅维修平台的微信小程序端，为用户提供家庭维修预约服务。采用微信小程序原生开发，对接已完成后端API服务，覆盖从浏览服务、选择师傅、下单预约到订单跟踪的完整流程。

## 技术栈

- **框架**: 微信小程序原生开发
- **语言**: JavaScript (ES6+)
- **样式**: WXSS (类CSS)
- **API基地址**: `https://wangshifu.com/api/v1`

## 目录结构

```
wangshifu-miniprogram/
├── app.js                  # 小程序入口
├── app.json                # 全局配置（页面路由、tabBar）
├── app.wxss                # 全局样式（CSS变量、通用组件）
├── project.config.json     # 项目配置
├── sitemap.json            # 站点索引
├── services/
│   └── api.js              # API服务层（请求封装、认证、上传、支付、定位）
└── pages/
    ├── index/              # 首页（Banner+品类+附近师傅+优惠券）
    ├── login/              # 用户登录
    ├── register/           # 用户注册（短信验证码）
    ├── services/           # 服务品类列表（左侧分类+右侧服务）
    ├── service-detail/     # 服务详情（流程图+FAQ+预约按钮）
    ├── masters/            # 附近师傅列表（排序+筛选+距离计算）
    ├── order-create/       # 创建订单（地址+时间+问题描述+费用说明）
    ├── orders/             # 订单列表（状态筛选+操作按钮）
    ├── order-detail/       # 订单详情（完整流程+状态操作）
    ├── profile/            # 个人中心（数据统计+功能菜单+退出）
    ├── master-dashboard/   # 师傅工作台（今日统计+快捷操作+附近订单）
    ├── master-orders/      # 师傅订单管理（接单/签到/报价/完工）
    └── master-order-detail/# 师傅订单详情（按状态显示操作）
```

## 页面清单（13页）

| 页面 | 路径 | 核心功能 |
|------|------|----------|
| 首页 | `pages/index/index` | Banner轮播、9大品类、附近师傅、优惠券提示 |
| 登录 | `pages/login/login` | 手机号+密码登录 |
| 注册 | `pages/register/register` | 手机号+验证码+密码注册 |
| 服务列表 | `pages/services/services` | 左侧分类导航、右侧服务列表、立即预约 |
| 服务详情 | `pages/service-detail/service-detail` | 服务介绍、流程图、FAQ、底部预约栏 |
| 师傅列表 | `pages/masters/masters` | 距离/评分/订单数排序、品类筛选、师傅卡片 |
| 创建订单 | `pages/order-create/order-create` | 地址选择、预约时间、问题描述、费用说明 |
| 订单列表 | `pages/orders/orders` | 全部/进行中/已完成/已取消筛选、操作按钮 |
| 订单详情 | `pages/order-detail/order-detail` | 完整流程跟踪、状态操作（确认报价/验收/支付/评价） |
| 个人中心 | `pages/profile/profile` | 用户信息、数据统计、功能菜单、切换师傅端 |
| 师傅工作台 | `pages/master-dashboard/master-dashboard` | 今日统计、工作状态切换、附近可接订单 |
| 师傅订单 | `pages/master-orders/master-orders` | 全部/待接单/进行中/已完成、接单/报价/完工 |
| 师傅订单详情 | `pages/master-order-detail/master-order-detail` | 按状态显示操作（接单/签到/报价/完工） |

## TabBar配置

```
┌─────────┬─────────┬─────────┐
│  首页   │  订单   │  我的   │
│  (index)│ (orders)│ (profile)│
└─────────┴─────────┴─────────┘
```

## 核心业务流程

### C端用户流程
```
首页浏览服务 → 选择品类/服务 → 查看服务详情 → 选择师傅（可选）
    → 填写地址和时间 → 描述问题 → 支付定金(30元) → 等待师傅接单
    → 师傅上门签到 → 查看诊断报价 → 确认报价 → 施工
    → 完工验收 → 支付尾款 → 评价 → 生成90天保修卡
```

### 师傅端流程
```
工作台查看今日统计 → 切换工作状态（接单中/休息中）
    → 查看附近待接订单 → 接单 → 到达签到（GPS定位）
    → 现场诊断报价 → 等待用户确认 → 开始施工
    → 完工提交 → 等待用户验收 → 获得收入
```

## API接口调用

所有API通过 `services/api.js` 统一封装：

```javascript
const api = require('../../services/api');

// GET请求
api.get('/user/home', { lat: 34.2647, lng: 108.9398 });

// POST请求
api.post('/user/orders', { service_id: 1, address_id: 1, ... });

// 上传文件
api.upload('/common/upload', tempFilePath);

// 获取定位
api.getLocation();

// 发起支付
api.requestPayment(payInfo);
```

### 认证机制

- 登录成功后存储Token：`wx.setStorageSync('token', token)`
- 每次请求自动携带Header：`Authorization: Bearer <token>`
- Token过期时自动跳转登录页

## 全局样式变量

```css
page {
  --primary: #1677ff;    /* 蓝色主色 */
  --accent: #ff8c00;     /* 橙色强调 */
  --success: #00b578;    /* 绿色成功 */
  --danger: #ff4d4f;     /* 红色危险 */
  --warning: #ff9500;     /* 橙色警告 */
  --bg: #f5f6fa;         /* 页面背景 */
  --card: #fff;           /* 卡片背景 */
  --text: #1a1a1a;       /* 主文字 */
  --text-2: #666;        /* 次要文字 */
  --text-3: #999;        /* 辅助文字 */
  --border: #eee;        /* 边框 */
  --radius: 16rpx;        /* 圆角 */
}
```

## 通用组件类

| 类名 | 用途 |
|------|------|
| `.container` | 页面容器（24rpx内边距） |
| `.card` | 卡片样式（白色背景+圆角+阴影） |
| `.btn` / `.btn-primary` / `.btn-outline` | 按钮 |
| `.tag` / `.tag-primary` / `.tag-accent` | 标签 |
| `.text-primary` / `.text-success` / `.text-danger` | 文字颜色 |
| `.flex` / `.flex-between` / `.flex-column` | 布局 |

## 快速开始

### 1. 导入项目

1. 下载并解压 `wangshifu-miniprogram.zip`
2. 打开微信开发者工具
3. 选择「导入项目」，选择解压后的文件夹
4. 填写AppID（或选择测试号）

### 2. 配置后端地址

编辑 `services/api.js` 第4行：
```javascript
const API_BASE = 'https://wangshifu.com/api/v1';
```

开发环境可使用本地地址：
```javascript
const API_BASE = 'http://localhost:3000/api/v1';
```

> 注意：微信开发者工具需要开启「不校验合法域名」选项才能使用localhost

### 3. 运行调试

1. 确保后端服务已启动（参见后端README）
2. 点击微信开发者工具「编译」按钮
3. 使用模拟器预览或使用真机调试

## 测试账号

后端seed脚本生成的测试数据：

- **用户端**：手机号 `13800138000`，密码 `123456`
- **师傅端**：使用任意师傅账号登录（通过后端API获取）

## 待开发功能

- [ ] 消息通知中心（WebSocket实时推送）
- [ ] 优惠券使用
- [ ] 地址簿管理（增删改查）
- [ ] 在线客服IM
- [ ] 师傅入驻流程（5步注册）
- [ ] 评价晒图
- [ ] 投诉与退款
- [ ] 地图实时查看师傅位置
- [ ] 搜索功能
- [ ] 积分/会员体系

## 注意事项

1. **图片资源**：当前使用CDN占位图，需替换为真实图片
2. **TabBar图标**：`images/` 目录下的图标需自行设计或获取
3. **微信支付**：需在小程序后台开通支付能力并配置商户号
4. **地理位置**：需申请 `scope.userLocation` 权限
5. **真机调试**：部分功能（如支付、定位）需在真机上测试

## 配套文档

- 后端API文档：`api-documentation.md`
- 数据库设计：`database-schema.sql`
- 后端工程：`wangshifu-backend-v1.zip`

## 企业信息

- **公司**：西安王师傅装修工程有限公司
- **品牌**：王师傅维修
- **服务城市**：西安
- **服务范围**：水电维修、管道疏通、卫浴洁具、防水补漏、门窗维修、墙面地面、吊顶维修、家具维修、安装服务
