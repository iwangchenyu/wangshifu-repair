# 王师傅维修平台 — RESTful API 接口文档 V1.0

> 西安王师傅装修工程有限公司  
> 技术栈：Node.js + Express / Python + FastAPI  
> 日期：2026-09-06  
> Base URL: `https://wangshifu.com/api/v1`

---

## 目录

1. [通用约定](#1-通用约定)
2. [认证模块](#2-认证模块)
3. [C端用户接口](#3-c端用户接口)
4. [师傅端接口](#4-师傅端接口)
5. [PC后台管理接口](#5-pc后台管理接口)
6. [通用服务接口](#6-通用服务接口)
7. [状态码与错误码](#7-状态码与错误码)

---

## 1. 通用约定

### 1.1 请求规范

| 项目 | 规范 |
|------|------|
| 协议 | HTTPS |
| 数据格式 | JSON (Content-Type: application/json) |
| 编码 | UTF-8 |
| 认证方式 | Bearer Token (JWT) |
| 分页参数 | `page`(从1) + `page_size`(默认20, 最大100) |
| 时间格式 | ISO 8601 `2026-09-06T21:37:04+08:00` |
| 金额单位 | 元 (Decimal, 保留2位小数) |

### 1.2 统一响应结构

```json
{
  "code": 0,
  "message": "success",
  "data": { ... },
  "timestamp": 1725634624
}
```

| 字段 | 类型 | 说明 |
|------|------|------|
| code | int | 0=成功, 非0=失败 |
| message | string | 描述信息 |
| data | object/array/null | 业务数据 |
| timestamp | int | 服务器时间戳 |

### 1.3 分页响应结构

```json
{
  "code": 0,
  "data": {
    "list": [ ... ],
    "total": 150,
    "page": 1,
    "page_size": 20,
    "total_pages": 8
  }
}
```

### 1.4 认证头

```
Authorization: Bearer <JWT_TOKEN>
```

Token 分三类：
- `user_token` — C端用户
- `master_token` — 师傅端
- `admin_token` — 后台管理员

### 1.5 订单状态机

```
10 待接单 ──→ 20 已接单 ──→ 30 已签到 ──→ 40 待报价 ──→ 50 已报价
                                                          │
                                                    ┌─────┴─────┐
                                              2.拒绝 ↓           ↓ 1.同意
                                               回到40        60 施工中
                                                            │
                                                            ↓
                                                       70 待验收
                                                            │
                                                    ┌───────┴───────┐
                                              不通过 ↓               ↓ 通过
                                               回到60            80 已完成
                                                              │
                                                         (评价+支付尾款)
                                                              │
                                                              ↓
                                                     生成保修卡 (90天)

任意阶段可 → 90 已取消 / 100 已退款
```

---

## 2. 认证模块

### 2.1 C端用户注册

`POST /auth/register`

```json
// Request
{
  "phone": "13800138000",
  "password": "Abc123456",
  "code": "1234"          // 短信验证码
}

// Response
{
  "code": 0,
  "data": {
    "user_id": 10001,
    "token": "eyJhbGciOi...",
    "expires_in": 604800   // 7天
  }
}
```

### 2.2 C端用户登录

`POST /auth/login`

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| phone | string | Y | 手机号 |
| password | string | Y | 密码 |
| device_type | string | N | ios/android/web/wechat |

### 2.3 短信验证码

`POST /auth/sms-code`

```json
{
  "phone": "13800138000",
  "scene": "register"   // register|login|reset|change_phone
}
}
```

### 2.4 微信登录（小程序）

`POST /auth/wechat-login`

```json
{
  "code": "wx_login_code",       // wx.login() 获取
  "encrypted_data": "...",
  "iv": "..."
}

// Response
{
  "code": 0,
  "data": {
    "user_id": 10001,
    "token": "...",
    "is_new": false   // 是否新用户
  }
}
```

### 2.5 师傅端登录

`POST /auth/master/login`

```json
{
  "phone": "13900139000",
  "password": "Abc123456"
}
```

### 2.6 后台管理员登录

`POST /auth/admin/login`

```json
{
  "username": "admin",
  "password": "Abc123456",
  "captcha": "a1b2"   // 图形验证码
}
```

### 2.7 刷新Token

`POST /auth/refresh-token`

```json
{
  "refresh_token": "..."
}
```

### 2.8 退出登录

`POST /auth/logout`

---

## 3. C端用户接口

### 3.1 首页

#### 获取首页数据

`GET /user/home`

```json
// Response
{
  "code": 0,
  "data": {
    "banners": [
      { "id": 1, "image": "https://cdn.wangshifu.com/banner1.jpg", "link": "/activity/1" }
    ],
    "categories": [
      { "id": 1, "name": "水电维修", "icon": "💧", "color": "#1677ff" },
      { "id": 2, "name": "管道疏通", "icon": "🚿", "color": "#4096ff" },
      ...
    ],
    "hot_services": [
      { "id": 101, "name": "水龙头漏水维修", "base_price": 80.00, "orders": 1280 }
    ],
    "nearby_masters": [
      { "id": 201, "name": "张师傅", "avatar": "...", "rating": 4.9, "distance": 1.2, "level": 4 }
    ],
    "coupons_available": 2
  }
}
```

### 3.2 服务项目

#### 获取品类下的服务列表

`GET /user/services?category_id=1`

```json
{
  "code": 0,
  "data": {
    "category": { "id": 1, "name": "水电维修" },
    "services": [
      {
        "id": 101,
        "name": "水龙头漏水维修",
        "desc": "更换阀芯/密封圈/整体更换",
        "base_price": 80.00,
        "price_unit": "次",
        "hot": true
      }
    ]
  }
}
```

#### 获取服务详情

`GET /user/services/{service_id}`

```json
{
  "code": 0,
  "data": {
    "id": 101,
    "name": "水龙头漏水维修",
    "desc": "更换阀芯/密封圈/整体更换",
    "base_price": 80.00,
    "price_unit": "次",
    "price_range": "50-200",
    "images": ["https://cdn.wangshifu.com/svc/101-1.jpg"],
    "process": ["拍照报修", "师傅上门诊断", "确认报价", "施工维修", "验收保修"],
    "warranty_days": 90,
    "faq": [
      { "q": "维修后还有保修吗？", "a": "所有维修享受90天保修期" }
    ]
  }
}
```

### 3.3 师傅列表

#### 按距离搜索附近师傅

`GET /user/masters/nearby?lat=34.2647&lng=108.9398&radius=5&category_id=1`

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| lat | float | Y | 纬度 |
| lng | float | Y | 经度 |
| radius | int | N | 搜索半径km, 默认5 |
| category_id | int | N | 品类筛选 |
| sort | string | N | distance/rating/orders, 默认distance |

```json
{
  "code": 0,
  "data": {
    "list": [
      {
        "id": 201,
        "name": "张师傅",
        "avatar": "https://cdn.wangshifu.com/master/201.jpg",
        "level": 4,            // 4=金牌
        "level_name": "金牌师傅",
        "rating": 4.9,
        "total_orders": 1280,
        "monthly_orders": 86,
        "distance": 1.2,        // km
        "eta": 25,              // 预计到达分钟
        "home_address": "雁塔区科技路",
        "today_lat": 34.2650,
        "today_lng": 108.9400,
        "is_working": 1,       // 1工作中 0休息
        "skills": ["水电维修", "管道疏通"],
        "tags": ["快速响应", "好评99%"]
      }
    ],
    "total": 12
  }
}
```

#### 师傅详情

`GET /user/masters/{master_id}`

```json
{
  "code": 0,
  "data": {
    "id": 201,
    "name": "张师傅",
    "avatar": "...",
    "level_name": "金牌师傅",
    "rating": 4.9,
    "total_orders": 1280,
    "response_rate": "98%",
    "skills": [
      { "category": "水电维修", "items": ["水龙头维修", "水管更换", "电路检修"], "verified": true }
    ],
    "recent_reviews": [
      { "user": "王**", "score": 5, "content": "维修很专业", "date": "2026-09-05", "images": ["..."] }
    ],
    "work_hours": "08:00-22:00",
    "is_working": 1,
    "distance": 1.2,
    "eta": 25
  }
}
```

### 3.4 下单

#### 创建订单

`POST /user/orders`

```json
{
  "service_id": 101,
  "service_name": "水龙头漏水维修",
  "category_id": 1,
  "address_id": 501,
  "address": "雁塔区科技路38号阳光小区3栋502",
  "lat": 34.2647,
  "lng": 108.9398,
  "contact_name": "王先生",
  "contact_phone": "13800138000",
  "appointment_date": "2026-09-07",
  "appointment_time": "14:00-16:00",
  "problem_desc": "厨房水龙头漏水，关不紧",
  "problem_images": [
    "https://cdn.wangshifu.com/upload/order/img1.jpg",
    "https://cdn.wangshifu.com/upload/order/img2.jpg"
  ],
  "master_id": 201,           // 指定师傅, 不传则系统派单
  "coupon_id": null
}

// Response
{
  "code": 0,
  "data": {
    "order_id": 50001,
    "order_no": "WSF20260907001",
    "status": 10,
    "deposit_amount": 30.00,
    "pay_info": {
      "prepay_id": "wx20260907...",
      "pay_sign": "...",
      "method": "wechat_h5"   // wechat_h5|wechat_mini|alipay
    }
  }
}
```

#### 支付定金

`POST /user/orders/{order_id}/pay-deposit`

```json
{
  "method": "wechat_h5"   // wechat_h5|wechat_mini|alipay
}

// Response
{
  "code": 0,
  "data": {
    "prepay_id": "...",
    "pay_sign": "...",
    "amount": 30.00
  }
}
```

### 3.5 订单管理

#### 订单列表

`GET /user/orders?status=all&page=1&page_size=20`

| 参数 | 说明 |
|------|------|
| status | all/pending/processing/completed/cancelled |
| category_id | 品类筛选 |

```json
{
  "code": 0,
  "data": {
    "list": [
      {
        "order_id": 50001,
        "order_no": "WSF20260907001",
        "status": 60,
        "status_text": "施工中",
        "service_name": "水龙头漏水维修",
        "master": { "id": 201, "name": "张师傅", "avatar": "...", "phone": "139****9000" },
        "appointment_date": "2026-09-07",
        "appointment_time": "14:00-16:00",
        "deposit_amount": 30.00,
        "total_amount": 150.00,
        "actual_amount": 150.00,
        "created_at": "2026-09-06T21:37:04+08:00",
        "master_today_lat": 34.2650,
        "master_today_lng": 108.9400
      }
    ],
    "total": 5,
    "page": 1,
    "page_size": 20
  }
}
```

#### 订单详情

`GET /user/orders/{order_id}`

```json
{
  "code": 0,
  "data": {
    "order_id": 50001,
    "order_no": "WSF20260907001",
    "status": 50,
    "status_text": "已报价待确认",
    "service_name": "水龙头漏水维修",
    "category_id": 1,
    "address": "雁塔区科技路38号阳光小区3栋502",
    "contact_name": "王先生",
    "contact_phone": "13800138000",
    "appointment_date": "2026-09-07",
    "appointment_time": "14:00-16:00",
    "problem_desc": "厨房水龙头漏水",
    "problem_images": ["https://cdn.wangshifu.com/upload/order/img1.jpg"],
    "master": {
      "id": 201,
      "name": "张师傅",
      "avatar": "...",
      "phone": "139****9000",
      "rating": 4.9,
      "today_lat": 34.2650,
      "today_lng": 108.9400,
      "checkin_at": "2026-09-07T14:05:00+08:00"
    },
    "quote": {
      "labor_amount": 100.00,
      "material_amount": 50.00,
      "total_amount": 150.00,
      "description": "更换阀芯+密封圈，配件为原厂件",
      "images": ["https://cdn.wangshifu.com/upload/quote/diag1.jpg"],
      "status": 0,
      "created_at": "2026-09-07T14:15:00+08:00"
    },
    "payment": {
      "deposit_amount": 30.00,
      "deposit_status": "paid",
      "deposit_paid_at": "2026-09-06T21:40:00+08:00",
      "labor_amount": 100.00,
      "material_amount": 50.00,
      "total_amount": 150.00,
      "paid_amount": 30.00,
      "remaining": 120.00
    },
    "warranty": null,
    "logs": [
      { "action": "创建订单", "time": "2026-09-06T21:37:04+08:00", "actor": "系统" },
      { "action": "支付定金", "time": "2026-09-06T21:40:00+08:00", "actor": "用户" },
      { "action": "师傅接单", "time": "2026-09-07T08:30:00+08:00", "actor": "张师傅" },
      { "action": "师傅签到", "time": "2026-09-07T14:05:00+08:00", "actor": "张师傅" },
      { "action": "提交报价", "time": "2026-09-07T14:15:00+08:00", "actor": "张师傅" }
    ]
  }
}
```

### 3.6 报价确认

`POST /user/orders/{order_id}/quote/confirm`

```json
{
  "quote_id": 3001,
  "action": "confirm"   // confirm|reject
}

// confirm Response
{
  "code": 0,
  "data": {
    "order_id": 50001,
    "status": 60,          // 进入施工中
    "status_text": "施工中"
  }
}

// reject Response — 回到待报价状态，师傅重新报价
{
  "code": 0,
  "data": {
    "order_id": 50001,
    "status": 40,
    "status_text": "待报价",
    "message": "已拒绝报价，等待师傅重新报价"
  }
}
```

### 3.7 验收

`POST /user/orders/{order_id}/acceptance`

```json
{
  "result": "pass",     // pass|fail
  "remark": "维修完成，水龙头正常使用",
  "images": ["https://cdn.wangshifu.com/upload/acceptance/1.jpg"]
}

// pass Response — 进入待支付尾款
{
  "code": 0,
  "data": {
    "order_id": 50001,
    "status": 80,
    "status_text": "已完成",
    "need_pay_remaining": true,
    "remaining_amount": 120.00,
    "pay_info": {
      "prepay_id": "...",
      "method": "wechat_h5"
    }
  }
}
```

### 3.8 支付尾款

`POST /user/orders/{order_id}/pay-remaining`

```json
{
  "method": "wechat_h5",
  "coupon_id": null
}

// Response
{
  "code": 0,
  "data": {
    "order_id": 50001,
    "status": 80,
    "paid_amount": 120.00,
    "total_paid": 150.00,
    "warranty": {
      "warranty_no": "WSF-W-50001",
      "start_date": "2026-09-07",
      "end_date": "2026-12-06",
      "parts": "阀芯+密封圈"
    }
  }
}
```

### 3.9 评价

`POST /user/orders/{order_id}/review`

```json
{
  "score": 5,
  "tags": ["准时到达", "技术专业", "价格合理"],
  "content": "张师傅维修很专业，水龙头问题彻底解决了",
  "images": ["https://cdn.wangshifu.com/upload/review/1.jpg"],
  "is_anonymous": false
}
```

### 3.10 取消订单

`POST /user/orders/{order_id}/cancel`

```json
{
  "reason": "时间不合适，需要改期",
  "images": []
}
```

> 规则：待接单阶段全退定金；已接单未签到退50%；已签到不退。

### 3.11 优惠券

#### 我的优惠券

`GET /user/coupons?status=unused`

| 参数 | 说明 |
|------|------|
| status | unused/used/expired/all |

```json
{
  "code": 0,
  "data": {
    "list": [
      {
        "id": 1,
        "name": "新用户立减20",
        "type": 1,
        "type_text": "满减",
        "min_amount": 50.00,
        "discount_amount": 20.00,
        "expire_at": "2026-09-30T23:59:59+08:00",
        "status": 0,
        "status_text": "未使用"
      }
    ]
  }
}
```

#### 领取优惠券

`POST /user/coupons/{coupon_id}/claim`

### 3.12 地址簿

`GET /user/addresses`  
`POST /user/addresses`  
`PUT /user/addresses/{address_id}`  
`DELETE /user/addresses/{address_id}`  

```json
// POST /user/addresses
{
  "contact_name": "王先生",
  "contact_phone": "13800138000",
  "address": "雁塔区科技路38号阳光小区3栋502",
  "lat": 34.2647,
  "lng": 108.9398,
  "is_default": true,
  "tag": "家"
}
```

### 3.13 个人中心

`GET /user/profile`  
`PUT /user/profile`  

```json
// PUT /user/profile
{
  "nickname": "王先生",
  "avatar": "https://cdn.wangshifu.com/avatar/user_10001.jpg",
  "gender": 1
}
```

### 3.14 投诉

`POST /user/complaints`

```json
{
  "order_id": 50001,
  "type": "服务态度差",
  "content": "师傅维修后仍有问题且态度不好",
  "images": ["https://cdn.wangshifu.com/upload/complaint/1.jpg"]
}
```

### 3.15 申请退款

`POST /user/orders/{order_id}/refund`

```json
{
  "amount": 120.00,
  "reason": "维修问题未解决",
  "images": ["https://cdn.wangshifu.com/upload/refund/1.jpg"]
}
```

### 3.16 师傅地图定位

`GET /user/orders/{order_id}/master-location`

```json
{
  "code": 0,
  "data": {
    "master_id": 201,
    "name": "张师傅",
    "avatar": "...",
    "today_lat": 34.2650,
    "today_lng": 108.9400,
    "updated_at": "2026-09-07T13:50:00+08:00",
    "eta": 15,              // 预计到达分钟
    "distance": 0.8,        // km
    "order_lat": 34.2647,
    "order_lng": 108.9398,
    "is_working": 1
  }
}
```

---

## 4. 师傅端接口

### 4.1 工作台

`GET /master/dashboard`

```json
{
  "code": 0,
  "data": {
    "master": {
      "id": 201,
      "name": "张师傅",
      "avatar": "...",
      "level_name": "金牌师傅",
      "rating": 4.9,
      "balance": 8520.00,
      "is_working": 1,
      "work_status": 2    // 0空闲 1干活中 2取货中 3已收工
    },
    "today_stats": {
      "orders_count": 5,
      "completed": 3,
      "processing": 1,
      "pending": 1,
      "income": 420.00
    },
    "month_stats": {
      "total_orders": 86,
      "total_income": 12600.00,
      "rating": 4.9
    },
    "pending_orders": 1,
    "nearby_orders": [
      {
        "order_id": 50001,
        "order_no": "WSF20260907001",
        "service_name": "水龙头漏水维修",
        "address": "雁塔区科技路38号",
        "distance": 1.2,
        "appointment_time": "14:00-16:00",
        "deposit_amount": 30.00
      }
    ]
  }
}
```

### 4.2 接单

#### 待接单列表

`GET /master/orders/pending?page=1&page_size=20`

#### 接单

`POST /master/orders/{order_id}/accept`

```json
// Response
{
  "code": 0,
  "data": {
    "order_id": 50001,
    "status": 20,
    "status_text": "已接单"
  }
}
```

#### 拒绝接单

`POST /master/orders/{order_id}/reject`

```json
{ "reason": "时间冲突" }
```

### 4.3 签到

`POST /master/orders/{order_id}/checkin`

```json
{
  "lat": 34.2647,
  "lng": 108.9398,
  "actual_time": "2026-09-07T14:05:00+08:00"
}

// Response
{
  "code": 0,
  "data": {
    "order_id": 50001,
    "status": 30,
    "status_text": "已签到",
    "checkin_at": "2026-09-07T14:05:00+08:00"
  }
}
```

### 4.4 诊断报价

`POST /master/orders/{order_id}/quote`

```json
{
  "labor_amount": 100.00,
  "material_amount": 50.00,
  "total_amount": 150.00,
  "description": "更换阀芯+密封圈，配件为原厂件，预计30分钟完成",
  "images": [
    "https://cdn.wangshifu.com/upload/quote/diag1.jpg",
    "https://cdn.wangshifu.com/upload/quote/diag2.jpg"
  ],
  "parts": [
    { "part_id": 1, "name": "陶瓷阀芯", "quantity": 1, "unit_price": 30.00 },
    { "part_id": 2, "name": "密封圈", "quantity": 2, "unit_price": 10.00 }
  ]
}

// Response
{
  "code": 0,
  "data": {
    "quote_id": 3001,
    "order_id": 50001,
    "status": 50,
    "status_text": "已报价待确认"
  }
}
```

### 4.5 施工

`POST /master/orders/{order_id}/start-work`

> 前置条件：报价已被用户确认 (status=60→施工中)

```json
{
  "start_images": ["https://cdn.wangshifu.com/upload/work/start1.jpg"]
}
```

### 4.6 完工

`POST /master/orders/{order_id}/complete`

```json
{
  "work_images": [
    "https://cdn.wangshifu.com/upload/work/done1.jpg",
    "https://cdn.wangshifu.com/upload/work/done2.jpg"
  ],
  "work_summary": "更换阀芯和密封圈，水龙头恢复正常，无漏水",
  "parts_used": [
    { "part_id": 1, "name": "陶瓷阀芯", "quantity": 1 },
    { "part_id": 2, "name": "密封圈", "quantity": 2 }
  ]
}

// Response — 进入待验收
{
  "code": 0,
  "data": {
    "order_id": 50001,
    "status": 70,
    "status_text": "待验收"
  }
}
```

### 4.7 订单列表

`GET /master/orders?status=processing&page=1&page_size=20`

| 参数 | 说明 |
|------|------|
| status | pending/processing/completed/all |

### 4.8 收入统计

`GET /master/income?period=month`

| 参数 | 说明 |
|------|------|
| period | today/week/month/year |

```json
{
  "code": 0,
  "data": {
    "period": "month",
    "total_income": 12600.00,
    "platform_commission": 1260.00,
    "net_income": 11340.00,
    "orders_count": 86,
    "pending_settlement": 420.00,
    "balance": 8520.00,
    "daily_breakdown": [
      { "date": "2026-09-07", "income": 420.00, "orders": 5 },
      { "date": "2026-09-06", "income": 380.00, "orders": 4 }
    ]
  }
}
```

### 4.9 提现

`POST /master/withdraw`

```json
{
  "amount": 5000.00,
  "bank_card_id": 1
}

// Response
{
  "code": 0,
  "data": {
    "withdraw_id": 8001,
    "amount": 5000.00,
    "status": 0,
    "status_text": "处理中",
    "expected_arrival": "2026-09-09"
  }
}
```

### 4.10 信用评分

`GET /master/credit`

```json
{
  "code": 0,
  "data": {
    "credit_score": 98,
    "level_name": "金牌师傅",
    "rating": 4.9,
    "total_orders": 1280,
    "completion_rate": "99.2%",
    "response_rate": "98%",
    "complaint_rate": "0.5%",
    "score_breakdown": [
      { "item": "准时率", "score": 30, "max": 30 },
      { "item": "好评率", "score": 25, "max": 25 },
      { "item": "完成率", "score": 25, "max": 25 },
      { "item": "响应速度", "score": 18, "max": 20 }
    ],
    "recent_reviews": [
      { "order_no": "WSF...", "score": 5, "content": "...", "date": "2026-09-05" }
    ]
  }
}
```

### 4.11 定位更新

`POST /master/location`

```json
{
  "lat": 34.2650,
  "lng": 108.9400,
  "type": "today"   // today=当天位置, home=常驻地址
}
```

> 客户端每30秒轮询上传一次当天位置。

### 4.12 工作状态切换

`POST /master/work-status`

```json
{
  "status": 2   // 0空闲 1干活中 2取货中 3已收工
}
```

### 4.13 配件管理

`GET /master/parts`  
`POST /master/parts/{part_id}/adjust`  

```json
// POST 调整库存
{
  "quantity": 10,
  "action": "inbound"   // inbound=入库 outbound=出库
}
```

### 4.14 申诉

`POST /master/appeals`

```json
{
  "order_id": 50001,
  "type": "客户恶意差评",
  "claim": "维修已完成但客户故意给差评",
  "description": "维修后第三天客户说有问题，实际检查无异常",
  "images": ["https://cdn.wangshifu.com/upload/appeal/1.jpg"]
}
```

### 4.15 入驻注册（5步）

#### Step 1: 手机号验证

`POST /master/register/step1`

```json
{
  "phone": "13900139000",
  "code": "1234"
}
```

#### Step 2: 基本信息填写

`POST /master/register/step2`

```json
{
  "real_name": "张三",
  "id_card": "610XXXXXXXXXXXXXXX",
  "password": "Abc123456",
  "avatar": "https://cdn.wangshifu.com/upload/master/avatar.jpg"
}
```

#### Step 3: 技能选择

`POST /master/register/step3`

```json
{
  "skills": [
    { "category_id": 1, "items": ["水龙头维修", "水管更换", "电路检修"] },
    { "category_id": 2, "items": ["马桶疏通", "下水道疏通"] }
  ]
}
```

#### Step 4: 资质上传

`POST /master/register/step4`

```json
{
  "id_card_front": "https://cdn.wangshifu.com/upload/master/idfront.jpg",
  "id_card_back": "https://cdn.wangshifu.com/upload/master/idback.jpg",
  "certificates": [
    { "name": "电工证", "image": "https://cdn.wangshifu.com/upload/master/cert1.jpg", "number": "DG2026XXXX" }
  ],
  "health_certificate": "https://cdn.wangshifu.com/upload/master/health.jpg"
}
```

#### Step 5: 服务区域设置

`POST /master/register/step5`

```json
{
  "home_address": "雁塔区科技路38号",
  "home_lat": 34.2647,
  "home_lng": 108.9398,
  "service_area": 5,       // 服务半径km
  "work_start": "08:00",
  "work_end": "22:00",
  "weekly_schedule": [
    { "day": 1, "is_working": 1 },
    { "day": 2, "is_working": 1 },
    { "day": 3, "is_working": 1 },
    { "day": 4, "is_working": 1 },
    { "day": 5, "is_working": 1 },
    { "day": 6, "is_working": 1 },
    { "day": 7, "is_working": 0 }
  ]
}

// Response
{
  "code": 0,
  "data": {
    "master_id": 201,
    "status": 0,
    "status_text": "待审核",
    "message": "入驻申请已提交，预计1-3个工作日审核完成"
  }
}
```

---

## 5. PC后台管理接口

### 5.1 数据概览

`GET /admin/dashboard`

```json
{
  "code": 0,
  "data": {
    "today": {
      "new_orders": 28,
      "completed_orders": 22,
      "revenue": 4200.00,
      "new_users": 15,
      "active_masters": 12,
      "complaints": 0
    },
    "week": {
      "total_orders": 186,
      "revenue": 27800.00,
      "avg_order_amount": 149.46
    },
    "month": {
      "total_orders": 720,
      "revenue": 108000.00,
      "growth_rate": 15.3
    },
    "charts": {
      "orders_trend": [
        { "date": "2026-09-01", "count": 24 },
        { "date": "2026-09-02", "count": 28 }
      ],
      "category_distribution": [
        { "category": "水电维修", "count": 280, "percentage": 38.9 },
        { "category": "管道疏通", "count": 150, "percentage": 20.8 }
      ]
    }
  }
}
```

### 5.2 订单管理

#### 订单列表

`GET /admin/orders?status=&keyword=&date_from=&date_to=&page=1&page_size=20`

| 参数 | 说明 |
|------|------|
| status | 订单状态 10-100 |
| keyword | 订单号/用户名/师傅名/手机号 |
| category_id | 品类筛选 |
| date_from | 起始日期 |
| date_to | 截止日期 |

#### 订单详情

`GET /admin/orders/{order_id}`

#### 手动派单

`POST /admin/orders/{order_id}/assign`

```json
{
  "master_id": 201,
  "remark": "系统推荐最近的师傅"
}
```

#### 订单导出

`GET /admin/orders/export?status=&date_from=&date_to=&format=excel`

> 返回文件下载，支持 excel/csv 格式。

### 5.3 师傅管理

#### 师傅列表

`GET /admin/masters?status=&level=&keyword=&page=1&page_size=20`

#### 师傅详情

`GET /admin/masters/{master_id}`

#### 审核入驻申请

`POST /admin/masters/{master_id}/audit`

```json
{
  "action": "approve",   // approve|reject
  "level": 1,            // 审核通过后初始等级
  "remark": "审核通过"
}
```

#### 修改师傅状态

`PUT /admin/masters/{master_id}/status`

```json
{
  "status": 3,    // 0待审核 1在职 2休息中 3停用
  "reason": "违规操作暂停接单"
}
```

#### 师傅定位监控

`GET /admin/masters/locations?area=雁塔区`

```json
{
  "code": 0,
  "data": {
    "list": [
      {
        "master_id": 201,
        "name": "张师傅",
        "phone": "139****9000",
        "level_name": "金牌",
        "is_working": 1,
        "work_status": 2,
        "today_lat": 34.2650,
        "today_lng": 108.9400,
        "today_loc_updated": "2026-09-07T13:50:00+08:00",
        "home_lat": 34.2647,
        "home_lng": 108.9398,
        "current_orders": 1,
        "distance_from_home": 0.3
      }
    ]
  }
}
```

### 5.4 用户管理

`GET /admin/users?keyword=&status=&page=1&page_size=20`  
`GET /admin/users/{user_id}`  
`PUT /admin/users/{user_id}/status`  

```json
{ "status": 0, "reason": "违规账号" }
```

### 5.5 报价监控

`GET /admin/quote-monitor?status=&date_from=&date_to=`

```json
{
  "code": 0,
  "data": {
    "list": [
      {
        "order_id": 50001,
        "order_no": "WSF20260907001",
        "service_name": "水龙头漏水维修",
        "master_name": "张师傅",
        "user_name": "王先生",
        "quote_amount": 150.00,
        "base_price": 80.00,
        "deviation": "87.5%",
        "quote_status": 0,
        "created_at": "2026-09-07T14:15:00+08:00"
      }
    ],
    "stats": {
      "total_quotes": 186,
      "avg_amount": 145.00,
      "high_deviation_count": 12
    }
  }
}
```

### 5.6 保修管理

`GET /admin/warranties?status=&page=1&page_size=20`

```json
{
  "code": 0,
  "data": {
    "list": [
      {
        "warranty_no": "WSF-W-50001",
        "order_no": "WSF20260907001",
        "master_name": "张师傅",
        "user_name": "王先生",
        "service_parts": "阀芯+密封圈",
        "start_date": "2026-09-07",
        "end_date": "2026-12-06",
        "status": 1,
        "status_text": "保修中",
        "repair_count": 0
      }
    ]
  }
}
```

### 5.7 投诉管理

`GET /admin/complaints?status=&page=1&page_size=20`  
`POST /admin/complaints/{complaint_id}/handle`

```json
{
  "result": "已联系师傅重新上门处理",
  "status": 2   // 0待处理 1处理中 2已完结
}
```

### 5.8 财务管理

#### 财务概览

`GET /admin/finance/overview?period=month`

```json
{
  "code": 0,
  "data": {
    "total_revenue": 108000.00,
    "platform_commission": 10800.00,
    "master_payout": 97200.00,
    "pending_settlement": 4200.00,
    "refunds": 300.00,
    "net_profit": 10500.00,
    "charts": {
      "revenue_trend": [...],
      "commission_trend": [...]
    }
  }
}
```

#### 交易流水

`GET /admin/finance/transactions?type=&date_from=&date_to=&page=1`

#### 提现审核

`GET /admin/finance/withdrawals?status=pending`  
`POST /admin/finance/withdrawals/{withdraw_id}/audit`

```json
{
  "action": "approve",   // approve|reject
  "remark": "审核通过"
}
```

### 5.9 营销管理

#### 优惠券管理

`GET /admin/coupons`  
`POST /admin/coupons`  
`PUT /admin/coupons/{coupon_id}`  
`DELETE /admin/coupons/{coupon_id}`  

```json
// POST /admin/coupons
{
  "name": "国庆满100减30",
  "code": "GUOQING30",
  "type": 1,            // 1满减 2折扣 3免上门费
  "min_amount": 100.00,
  "discount_amount": 30.00,
  "total_count": 1000,
  "start_date": "2026-09-28",
  "end_date": "2026-10-08"
}
```

### 5.10 配件管理

`GET /admin/parts`  
`POST /admin/parts`  
`PUT /admin/parts/{part_id}`  
`DELETE /admin/parts/{part_id}`  

### 5.11 内容管理

#### Banner管理

`GET /admin/content/banners`  
`POST /admin/content/banners`  
`PUT /admin/content/banners/{banner_id}`  
`DELETE /admin/content/banners/{banner_id}`  

#### 公告/通知

`POST /admin/content/notifications`

```json
{
  "type": "all",     // all|users|masters
  "title": "国庆假期正常营业",
  "content": "国庆期间正常提供维修服务..."
}
```

### 5.12 权限管理

#### 角色管理

`GET /admin/roles`  
`POST /admin/roles`  
`PUT /admin/roles/{role_id}`  
`DELETE /admin/roles/{role_id}`  

```json
// POST /admin/roles
{
  "name": "客服",
  "permissions": ["orders:view", "complaints:handle", "users:view"]
}
```

#### 管理员管理

`GET /admin/admins`  
`POST /admin/admins`  
`PUT /admin/admins/{admin_id}/status`  

### 5.13 操作日志

`GET /admin/logs?admin_id=&action=&date_from=&date_to=&page=1`

### 5.14 系统设置

`GET /admin/settings`  
`PUT /admin/settings`

```json
// PUT /admin/settings
{
  "deposit_amount": 30.00,
  "commission_rate": 0.10,
  "warranty_days": 90,
  "service_phone": "029-8888-XXXX",
  "work_hours": "08:00-22:00"
}
```

### 5.15 数据导出

`POST /admin/export`

```json
{
  "type": "orders",   // orders|users|masters|finance|warranties
  "date_from": "2026-09-01",
  "date_to": "2026-09-30",
  "format": "excel"
}

// Response
{
  "code": 0,
  "data": {
    "task_id": "export_20260906_001",
    "status": "processing",
    "download_url": null
  }
}
```

`GET /admin/export/{task_id}` — 查询导出任务状态和下载链接

---

## 6. 通用服务接口

### 6.1 文件上传

`POST /common/upload`

```json
// multipart/form-data
// field: file

// Response
{
  "code": 0,
  "data": {
    "url": "https://cdn.wangshifu.com/upload/order/img1.jpg",
    "thumbnail": "https://cdn.wangshifu.com/upload/order/img1_thumb.jpg",
    "size": 102400,
    "mime": "image/jpeg"
  }
}
```

> 限制：单文件≤10MB，图片格式 jpg/png/webp，最多一次上传9张。

### 6.2 地理编码

`GET /common/geocode?address=雁塔区科技路38号`

```json
{
  "code": 0,
  "data": {
    "lat": 34.2647,
    "lng": 108.9398,
    "formatted_address": "陕西省西安市雁塔区科技路38号"
  }
}
```

### 6.3 逆地理编码

`GET /common/reverse-geocode?lat=34.2647&lng=108.9398`

### 6.4 距离计算

`GET /common/distance?from_lat=34.2650&from_lng=108.9400&to_lat=34.2647&to_lng=108.9398`

```json
{
  "code": 0,
  "data": {
    "distance": 0.08,    // km
    "duration": 2,       // 分钟
    "eta": 2
  }
}
```

### 6.5 在线客服IM

#### WebSocket 连接

```
wss://wangshifu.com/api/v1/ws/chat?token=<JWT>
```

#### 发送消息

`POST /common/chat/send`

```json
{
  "to_id": 201,        // 接收方ID
  "to_type": "master", // user|master|admin
  "type": "text",      // text|image|voice|order_card
  "content": "师傅，大概几点到？",
  "extra": null
}
```

#### 消息历史

`GET /common/chat/messages?to_id=201&to_type=master&page=1&page_size=50`

### 6.6 消息通知

`GET /common/messages?type=&is_read=&page=1`  
`POST /common/messages/{message_id}/read`  
`POST /common/messages/read-all?type=order`  

---

## 7. 状态码与错误码

### 7.1 HTTP 状态码

| 状态码 | 说明 |
|--------|------|
| 200 | 成功 |
| 400 | 参数错误 |
| 401 | 未认证/Token失效 |
| 403 | 无权限 |
| 404 | 资源不存在 |
| 409 | 状态冲突（如重复操作） |
| 422 | 业务校验失败 |
| 429 | 请求过频 |
| 500 | 服务器内部错误 |

### 7.2 业务错误码

| code | 说明 | HTTP |
|------|------|------|
| 0 | 成功 | 200 |
| 1001 | 手机号已注册 | 409 |
| 1002 | 验证码错误 | 422 |
| 1003 | 验证码已过期 | 422 |
| 1004 | 账号或密码错误 | 401 |
| 1005 | 账号已禁用 | 403 |
| 1006 | Token已过期 | 401 |
| 1007 | 无操作权限 | 403 |
| 2001 | 服务品类不存在 | 404 |
| 2002 | 该品类暂无可用师傅 | 404 |
| 3001 | 订单不存在 | 404 |
| 3002 | 订单状态不允许此操作 | 409 |
| 3003 | 该时段师傅已被预约 | 409 |
| 3004 | 报价不存在或已失效 | 404 |
| 3005 | 超出服务范围 | 422 |
| 3006 | 定金未支付 | 422 |
| 3007 | 尾款未支付 | 422 |
| 3008 | 已超出取消时限 | 409 |
| 4001 | 师傅入驻申请已存在 | 409 |
| 4002 | 师傅资质审核未通过 | 403 |
| 4003 | 师傅当前不可接单 | 409 |
| 4004 | 库存不足 | 422 |
| 5001 | 优惠券已领取 | 409 |
| 5002 | 优惠券已过期 | 409 |
| 5003 | 不满足使用条件 | 422 |
| 6001 | 余额不足 | 422 |
| 6002 | 提现申请处理中 | 409 |
| 7001 | 文件类型不允许 | 422 |
| 7002 | 文件大小超限 | 422 |
| 8001 | 投诉不存在 | 404 |
| 9001 | 系统繁忙，请稍后重试 | 500 |
| 9002 | 第三方服务异常 | 502 |
| 9003 | 数据导出任务进行中 | 409 |

---

## 附录A: 订单状态码速查

| 状态码 | 名称 | 触发动作 | 可流转到 |
|--------|------|----------|----------|
| 10 | 待接单 | 用户支付定金 | 20/90 |
| 20 | 已接单 | 师傅接单 | 30/90 |
| 30 | 已签到 | 师傅GPS签到 | 40 |
| 40 | 待报价 | 签到后自动 | 50 |
| 50 | 已报价 | 师傅提交报价 | 60/40(拒绝重报) |
| 60 | 施工中 | 用户确认报价 | 70 |
| 70 | 待验收 | 师傅完工提交 | 80/60(不通过返工) |
| 80 | 已完成 | 用户验收通过+支付尾款 | — |
| 90 | 已取消 | 用户/系统取消 | 100(退款) |
| 100 | 已退款 | 退款处理完成 | — |

## 附录B: 师傅等级

| 等级 | 名称 | 月单量要求 | 好评率 | 抽佣率 |
|------|------|-----------|--------|--------|
| 1 | 认证师傅 | — | — | 15% |
| 2 | 铜牌师傅 | 50+ | 95%+ | 13% |
| 3 | 银牌师傅 | 100+ | 97%+ | 12% |
| 4 | 金牌师傅 | 200+ | 99%+ | 10% |

## 附录C: 支付方式

| 方式 | code | 说明 |
|------|------|------|
| 微信H5支付 | wechat_h5 | 手机浏览器 |
| 微信小程序支付 | wechat_mini | 小程序内 |
| 支付宝H5 | alipay | 手机浏览器 |
| 余额支付 | balance | 师傅端不可用 |

## 附录D: 接口版本管理

- 当前版本: `v1`
- 版本路由前缀: `/api/v1/`
- 兼容策略: 新版本发布后旧版本保留6个月
- 废弃通知: 提前3个月在响应头 `X-Deprecated: true` 标记
