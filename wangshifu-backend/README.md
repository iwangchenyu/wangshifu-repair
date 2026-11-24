# 王师傅维修平台 - 后端API服务

> 西安王师傅装修工程有限公司  
> Node.js + Express + MySQL RESTful API

## 项目概述

这是王师傅维修平台的后端服务，为C端用户、师傅端、PC后台管理提供完整的RESTful API支持。基于61页高保真HTML原型设计实现，覆盖从用户注册下单到师傅接单施工、再到平台运营管理的全流程。

## 技术栈

- **Runtime**: Node.js >= 18
- **Framework**: Express.js
- **Database**: MySQL 8.0+
- **ORM**: 原生 mysql2/promise
- **Auth**: JWT (jsonwebtoken)
- **Security**: bcryptjs, helmet, express-rate-limit
- **Other**: dotenv, express-validator, cors

## 目录结构

```
wangshifu-backend/
├── server.js              # 入口文件
├── package.json           # 依赖配置
├── .env.example           # 环境变量模板
├── config/
│   └── database.js        # MySQL连接池配置
├── middleware/
│   └── auth.js            # JWT认证中间件
├── routes/
│   ├── auth.js            # 认证路由（注册/登录）
│   ├── user.js            # C端用户路由
│   ├── master.js          # 师傅端路由
│   ├── admin.js           # PC后台管理路由
│   └── common.js          # 通用服务路由
├── utils/
│   ├── response.js        # 统一响应格式
│   ├── errors.js          # 错误处理
│   └── helpers.js         # 工具函数（Haversine距离等）
├── migrations/
│   ├── migrate.js         # 数据库迁移脚本
│   └── seed.js            # Mock数据种子
└── public/
    └── uploads/           # 文件上传目录
```

## 快速启动

### 1. 安装依赖

```bash
npm install
```

### 2. 配置环境变量

```bash
cp .env.example .env
# 编辑 .env 文件，填入数据库密码和其他配置
```

### 3. 创建数据库

```bash
# 登录MySQL
mysql -u root -p
# 创建数据库（utf8mb4支持emoji）
CREATE DATABASE wangshifu_repair CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

### 4. 执行数据库迁移

```bash
npm run migrate
```

### 5. 生成Mock测试数据

```bash
npm run seed
```

### 6. 启动服务

```bash
npm start
# 或开发模式
npm run dev
```

服务启动后访问：`http://localhost:3000`

## API端点概览

| 模块 | 路径 | 描述 |
|------|------|------|
| 认证 | `POST /api/v1/auth/register` | 用户注册 |
| 认证 | `POST /api/v1/auth/login` | 用户登录 |
| 认证 | `POST /api/v1/auth/master/login` | 师傅登录 |
| 认证 | `POST /api/v1/auth/admin/login` | 后台登录 |
| C端 | `GET /api/v1/user/home` | 首页数据 |
| C端 | `GET /api/v1/user/masters/nearby` | 附近师傅 |
| C端 | `POST /api/v1/user/orders` | 创建订单 |
| C端 | `POST /api/v1/user/orders/:id/pay-deposit` | 支付定金 |
| C端 | `POST /api/v1/user/orders/:id/quote/confirm` | 确认报价 |
| C端 | `POST /api/v1/user/orders/:id/acceptance` | 验收 |
| C端 | `POST /api/v1/user/orders/:id/pay-remaining` | 支付尾款 |
| C端 | `POST /api/v1/user/orders/:id/review` | 评价 |
| 师傅 | `GET /api/v1/master/dashboard` | 工作台 |
| 师傅 | `GET /api/v1/master/orders/pending` | 待接单 |
| 师傅 | `POST /api/v1/master/orders/:id/accept` | 接单 |
| 师傅 | `POST /api/v1/master/orders/:id/checkin` | 签到 |
| 师傅 | `POST /api/v1/master/orders/:id/quote` | 诊断报价 |
| 师傅 | `POST /api/v1/master/orders/:id/complete` | 完工 |
| 师傅 | `POST /api/v1/master/location` | 更新定位 |
| 后台 | `GET /api/v1/admin/dashboard` | 数据概览 |
| 后台 | `GET /api/v1/admin/orders` | 订单管理 |
| 后台 | `GET /api/v1/admin/masters` | 师傅管理 |
| 后台 | `GET /api/v1/admin/finance/overview` | 财务概览 |
| 后台 | `GET /api/v1/admin/complaints` | 投诉管理 |
| 通用 | `POST /api/v1/common/upload` | 文件上传 |
| 通用 | `GET /api/v1/common/distance` | 距离计算 |
| 通用 | `GET /api/v1/common/messages` | 消息通知 |

**完整API文档**见 `api-documentation.md`（与前端原型配套）。

## 数据库设计

23张数据表，涵盖：

| 模块 | 表 |
|------|-----|
| 用户体系 | `users`, `addresses` |
| 师傅体系 | `masters`, `master_skills`, `schedules`, `leaves` |
| 服务体系 | `categories`, `services`, `parts`, `master_parts` |
| 订单核心 | `orders`, `order_logs`, `quotes` |
| 售后保障 | `warranties`, `complaints`, `appeals` |
| 营销财务 | `coupons`, `user_coupons`, `transactions` |
| 系统管理 | `admins`, `admin_logs`, `settings`, `messages` |

完整Schema见 `database-schema.sql`。

## 核心业务流程

```
用户注册 → 选择服务 → 填写地址/拍照 → 下单支付定金(30元)
    ↓
师傅接单 → 上门签到(GPS) → 诊断报价 → 用户确认报价
    ↓
开始施工 → 完工提交 → 用户验收 → 支付尾款
    ↓
生成保修卡(90天) → 用户评价 → 师傅信用评分更新
```

## 认证机制

使用JWT Bearer Token，支持三类角色：

| Token类型 | 角色 | 用途 |
|-----------|------|------|
| user_token | C端用户 | 下单/支付/评价 |
| master_token | 师傅 | 接单/签到/报价 |
| admin_token | 管理员 | 后台管理 |

请求头格式：`Authorization: Bearer <token>`

## Mock数据

执行 `npm run seed` 后自动生成：

- 20个测试用户 + 1个固定测试账号（13800138000 / 123456）
- 15个测试师傅（含金牌/银牌/铜牌/认证等级）
- 23个服务子项目（覆盖9大品类）
- 50个测试订单（覆盖全部状态）
- 8种常用配件 + 师傅库存
- 4张优惠券
- 3条投诉案例
- 系统通知消息

## 生产环境部署

### Docker部署

```dockerfile
# Dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install --production
COPY . .
EXPOSE 3000
CMD ["node", "server.js"]
```

### Nginx反向代理配置

```nginx
server {
    listen 80;
    server_name api.wangshifu.com;
    
    location /api/v1/ {
        proxy_pass http://127.0.0.1:3000/api/v1/;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
}
```

## 已知限制与待完善

1. **支付模块**：当前为mock实现，需接入微信支付/支付宝
2. **短信服务**：当前为console.log模拟，需接入阿里云SMS
3. **地图服务**：当前为简化实现，需接入高德/百度地图API
4. **WebSocket IM**：聊天功能仅定义接口，未实现持久化存储
5. **文件上传**：当前返回mock URL，需接入OSS/CDN
6. **Redis缓存**：未接入，高并发场景建议增加Redis
7. **测试覆盖**：未包含单元测试，建议补充Jest测试用例

## 环境变量说明

| 变量 | 说明 | 默认值 |
|------|------|--------|
| DB_HOST | 数据库主机 | localhost |
| DB_PORT | 数据库端口 | 3306 |
| DB_NAME | 数据库名 | wangshifu_repair |
| DB_USER | 数据库用户 | root |
| DB_PASSWORD | 数据库密码 | (必填) |
| PORT | 服务端口 | 3000 |
| JWT_SECRET | JWT密钥 | (必填，至少32字符) |
| DEPOSIT_AMOUNT | 上门费定金 | 30.00 |
| COMMISSION_RATE | 平台抽佣比例 | 0.10 |

## 联系

- 企业：西安王师傅装修工程有限公司
- 项目：王师傅维修平台
- 技术文档配套：database-schema.sql + api-documentation.md
