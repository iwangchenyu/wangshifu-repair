/**
 * 王师傅维修平台 - 后端API服务
 * Node.js + Express + MySQL
 * 2026-09-06
 */
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const { testConnection } = require('./config/database');
const { globalErrorHandler, notFoundHandler } = require('./utils/errors');

const app = express();
const PORT = process.env.PORT || 3000;
const API_PREFIX = process.env.API_PREFIX || '/api/v1';

// ============================================
// 中间件
// ============================================

// 安全头
app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' }
}));

// 反向代理链路（Nginx → Node）：信任一层代理，使限流与审计拿到真实客户端 IP
app.set('trust proxy', parseInt(process.env.TRUST_PROXY_HOPS || '1', 10));

// CORS：白名单模式，禁止任意来源携带凭证
const ALLOWED_ORIGINS = (process.env.CORS_ORIGINS ||
  'https://xiu.iwangshifu.com,https://xiu.laoshifu.cn,http://localhost:3000,http://localhost:5173,http://127.0.0.1:3000'
).split(',').map(s => s.trim()).filter(Boolean);

app.use(cors({
  origin(origin, callback) {
    // 无 Origin 头（同源请求、服务端到服务端、小程序原生请求）放行
    if (!origin) return callback(null, true);
    if (ALLOWED_ORIGINS.includes(origin)) return callback(null, true);
    return callback(null, false);
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With']
}));

// 限流
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15分钟
  max: 1000, // 15分钟1000次
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => req.path === '/health' // 健康检查不限制
});
app.use(limiter);

// 更严格的限流（登录/注册）
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: { code: 429, message: '请求过于频繁，请稍后重试', data: null }
});
app.use('/api/v1/auth/', authLimiter);

// 请求体解析
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// 静态文件
app.use('/uploads', express.static('./public/uploads'));

// ============================================
// 健康检查
// ============================================
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// ============================================
// 路由加载
// ============================================
app.use(`${API_PREFIX}/auth`, require('./routes/auth'));
app.use(`${API_PREFIX}/user`, require('./routes/user'));
app.use(`${API_PREFIX}/master`, require('./routes/master'));
app.use(`${API_PREFIX}/admin`, require('./routes/admin'));
app.use(`${API_PREFIX}/common`, require('./routes/common'));

// ============================================
// 错误处理
// ============================================
app.use(notFoundHandler);
app.use(globalErrorHandler);

// ============================================
// 启动服务
// ============================================
function assertEnvReady() {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) {
    console.error('[Server] 启动中止：JWT_SECRET 未配置或长度不足 32 位。');
    console.error('[Server] 请在 .env 中设置强随机密钥，例如执行 openssl rand -hex 32 后填入 JWT_SECRET=...');
    process.exit(1);
  }
}

async function startServer() {
  assertEnvReady();
  const dbOk = await testConnection();
  if (!dbOk) {
    console.error('[Server] 数据库连接失败，请检查配置');
    process.exit(1);
  }

  app.listen(PORT, () => {
    console.log(`============================================`);
    console.log(`  王师傅维修平台后端API服务已启动`);
    console.log(`  环境: ${process.env.NODE_ENV || 'development'}`);
    console.log(`  地址: http://localhost:${PORT}`);
    console.log(`  API:  http://localhost:${PORT}${API_PREFIX}`);
    console.log(`============================================`);
  });
}

startServer().catch(err => {
  console.error('[Server] 启动失败:', err.message);
  process.exit(1);
});

module.exports = app;
