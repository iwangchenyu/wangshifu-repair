/**
 * JWT认证中间件
 * 支持三种角色：C端用户(user)、师傅(master)、管理员(admin)
 */
const jwt = require('jsonwebtoken');
const { error } = require('../utils/response');

// 安全基线：不再提供默认密钥。未配置时签发/校验直接失败，启动期校验见 server.js
const JWT_SECRET = process.env.JWT_SECRET;
const JWT_SECRET_MIN_LENGTH = 32;

function assertSecretConfigured() {
  if (!JWT_SECRET || JWT_SECRET.length < JWT_SECRET_MIN_LENGTH) {
    const err = new Error('JWT_SECRET 未配置或长度不足 ' + JWT_SECRET_MIN_LENGTH + ' 位');
    err.code = 'JWT_SECRET_MISSING';
    throw err;
  }
}

/**
 * 生成Token
 */
function generateToken(payload, expiresIn = '7d') {
  assertSecretConfigured();
  return jwt.sign(payload, JWT_SECRET, { expiresIn });
}

/**
 * 验证Token
 */
function verifyToken(token) {
  assertSecretConfigured();
  try {
    return jwt.verify(token, JWT_SECRET);
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      throw error(1006, 'Token已过期', 401);
    }
    throw error(1008, 'Token无效', 401);
  }
}

/**
 * C端用户认证中间件
 */
function authUser(req, res, next) {
  try {
    const token = extractToken(req);
    const decoded = verifyToken(token);
    if (decoded.type !== 'user') {
      throw error(1007, '无操作权限', 403);
    }
    req.userId = decoded.id;
    req.userType = 'user';
    req.tokenPayload = decoded;
    next();
  } catch (err) {
    next(err);
  }
}

/**
 * 师傅认证中间件
 */
function authMaster(req, res, next) {
  try {
    const token = extractToken(req);
    const decoded = verifyToken(token);
    if (decoded.type !== 'master') {
      throw error(1007, '无操作权限', 403);
    }
    req.masterId = decoded.id;
    req.userType = 'master';
    req.tokenPayload = decoded;
    next();
  } catch (err) {
    next(err);
  }
}

/**
 * 管理员认证中间件
 */
function authAdmin(req, res, next) {
  try {
    const token = extractToken(req);
    const decoded = verifyToken(token);
    if (decoded.type !== 'admin') {
      throw error(1007, '无操作权限', 403);
    }
    req.adminId = decoded.id;
    req.userType = 'admin';
    req.tokenPayload = decoded;
    next();
  } catch (err) {
    next(err);
  }
}

/**
 * 任意已认证用户（通用）
 */
function authAny(req, res, next) {
  try {
    const token = extractToken(req);
    const decoded = verifyToken(token);
    req.authId = decoded.id;
    req.authType = decoded.type;
    req.tokenPayload = decoded;
    next();
  } catch (err) {
    next(err);
  }
}

/**
 * 从请求中提取Token
 */
function extractToken(req) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw error(1008, '缺少Token', 401);
  }
  return authHeader.split(' ')[1];
}

/**
 * 可选认证（有则解析，无则继续）
 */
function authOptional(req, res, next) {
  try {
    const token = extractToken(req);
    const decoded = verifyToken(token);
    req.authId = decoded.id;
    req.authType = decoded.type;
    req.tokenPayload = decoded;
  } catch (e) {
    // 忽略错误，允许匿名访问
  }
  next();
}

/**
 * 权限检查中间件
 * 需要admin级别权限
 */
function requireRole(minRole) {
  return (req, res, next) => {
    try {
      if (req.userType !== 'admin') {
        throw error(1007, '无操作权限', 403);
      }
      const roleLevels = { operator: 1, customer_service: 2, finance: 3, super_admin: 99 };
      const userRole = req.tokenPayload.role || 'operator';
      if (roleLevels[userRole] < roleLevels[minRole]) {
        throw error(1007, '无操作权限', 403);
      }
      next();
    } catch (err) {
      next(err);
    }
  };
}

module.exports = {
  generateToken,
  verifyToken,
  authUser,
  authMaster,
  authAdmin,
  authAny,
  authOptional,
  requireRole,
  extractToken,
  JWT_SECRET
};
