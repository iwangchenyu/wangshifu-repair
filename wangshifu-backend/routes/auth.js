/**
 * 认证路由
 * /api/v1/auth
 * 覆盖用户、师傅、管理员登录注册
 */
const express = require('express');
const bcrypt = require('bcryptjs');
const { body, validationResult } = require('express-validator');
const { query, queryOne, execute, transaction } = require('../config/database');
const { success, error, throwError } = require('../utils/response');
const { generateToken } = require('../middleware/auth');
const { maskPhone } = require('../utils/helpers');

const router = express.Router();

// 内存中存储mock短信验证码（生产环境应使用Redis）
const smsCodes = {};

// ============================================
// 通用工具函数
// ============================================

/**
 * mock发送短信验证码
 */
function mockSendSMS(phone, code, scene) {
  const scenes = {
    register: '注册',
    login: '登录',
    reset: '重置密码',
    change_phone: '更换手机号'
  };
  console.log(`[SMS MOCK] 向 ${phone} 发送${scenes[scene] || ''}验证码: ${code}`);
  return true;
}

/**
 * 生成6位数字验证码
 */
function generateCode() {
  return String(Math.floor(100000 + Math.random() * 900000));
}

/**
 * 密码哈希
 */
async function hashPassword(password) {
  return await bcrypt.hash(password, 10);
}

/**
 * 验证密码
 */
async function verifyPassword(password, hash) {
  return await bcrypt.compare(password, hash);
}

// ============================================
// 验证码
// ============================================

router.post('/sms-code',
  body('phone').isMobilePhone('zh-CN').withMessage('请输入正确的手机号'),
  body('scene').optional().isIn(['register', 'login', 'reset', 'change_phone']).withMessage('无效的场景'),
  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return next({ code: 9004, message: errors.array().map(e => e.msg).join('; '), httpStatus: 422 });
    }
    next();
  },
  async (req, res, next) => {
    try {
      const { phone, scene = 'register' } = req.body;
      const code = generateCode();
      smsCodes[phone] = { code, scene, expires: Date.now() + 5 * 60 * 1000 };
      mockSendSMS(phone, code, scene);
      res.json(success({ code: '******', expires_in: 300 }, '验证码已发送'));
    } catch (err) {
      next(err);
    }
  }
);

// ============================================
// C端用户注册
// ============================================

router.post('/register',
  body('phone').isMobilePhone('zh-CN').withMessage('请输入正确的手机号'),
  body('password').isLength({ min: 6, max: 20 }).withMessage('密码长度6-20位'),
  body('code').isLength({ min: 6, max: 6 }).isNumeric().withMessage('请输入6位验证码'),
  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return next({ code: 9004, message: errors.array().map(e => e.msg).join('; '), httpStatus: 422 });
    }
    next();
  },
  async (req, res, next) => {
    try {
      const { phone, password, code } = req.body;

      // 验证验证码
      const sms = smsCodes[phone];
      if (!sms || sms.code !== code || Date.now() > sms.expires) {
        return next(throwError('SMS_CODE_ERROR'));
      }
      delete smsCodes[phone];

      // 检查手机号是否已注册
      const existing = await queryOne('SELECT id FROM users WHERE phone = ?', [phone]);
      if (existing) {
        return next(throwError('PHONE_REGISTERED'));
      }

      // 创建用户
      const passwordHash = await hashPassword(password);
      const userId = await query('INSERT INTO users (phone, password_hash, nickname) VALUES (?, ?, ?)', [
        phone, passwordHash, '用户' + phone.slice(-4)
      ]);
      const insertId = userId[0].insertId;

      // 生成Token
      const token = generateToken({ id: insertId, type: 'user' }, '7d');

      res.json(success({
        user_id: insertId,
        token,
        expires_in: 604800
      }, '注册成功'));
    } catch (err) {
      next(err);
    }
  }
);

// ============================================
// C端用户登录
// ============================================

router.post('/login',
  body('phone').isMobilePhone('zh-CN').withMessage('请输入正确的手机号'),
  body('password').isLength({ min: 1 }).withMessage('请输入密码'),
  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return next({ code: 9004, message: errors.array().map(e => e.msg).join('; '), httpStatus: 422 });
    }
    next();
  },
  async (req, res, next) => {
    try {
      const { phone, password } = req.body;

      const user = await queryOne('SELECT id, password_hash, status, nickname, avatar FROM users WHERE phone = ?', [phone]);
      if (!user) {
        return next(throwError('LOGIN_FAILED'));
      }

      if (user.status === 0) {
        return next(throwError('ACCOUNT_DISABLED'));
      }

      const valid = await verifyPassword(password, user.password_hash);
      if (!valid) {
        return next(throwError('LOGIN_FAILED'));
      }

      // 更新最后登录时间
      await execute('UPDATE users SET last_login_at = NOW() WHERE id = ?', [user.id]);

      const token = generateToken({ id: user.id, type: 'user' }, '7d');

      res.json(success({
        user_id: user.id,
        token,
        expires_in: 604800,
        user_info: {
          nickname: user.nickname,
          avatar: user.avatar
        }
      }, '登录成功'));
    } catch (err) {
      next(err);
    }
  }
);

// ============================================
// 师傅登录
// ============================================

router.post('/master/login',
  body('phone').isMobilePhone('zh-CN').withMessage('请输入正确的手机号'),
  body('password').isLength({ min: 1 }).withMessage('请输入密码'),
  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return next({ code: 9004, message: errors.array().map(e => e.msg).join('; '), httpStatus: 422 });
    }
    next();
  },
  async (req, res, next) => {
    try {
      const { phone, password } = req.body;

      const master = await queryOne('SELECT id, password_hash, status, name, avatar, level FROM masters WHERE phone = ?', [phone]);
      if (!master) {
        return next(throwError('LOGIN_FAILED'));
      }

      if (master.status === 3) {
        return next(throwError('ACCOUNT_DISABLED'));
      }

      const valid = await verifyPassword(password, master.password_hash);
      if (!valid) {
        return next(throwError('LOGIN_FAILED'));
      }

      // 更新最后登录
      await execute('UPDATE masters SET last_login_at = NOW() WHERE id = ?', [master.id]);

      const token = generateToken({ id: master.id, type: 'master' }, '7d');

      res.json(success({
        master_id: master.id,
        token,
        expires_in: 604800,
        master_info: {
          name: master.name,
          avatar: master.avatar,
          level: master.level,
          status: master.status
        }
      }, '登录成功'));
    } catch (err) {
      next(err);
    }
  }
);

// ============================================
// 管理员登录
// ============================================

router.post('/admin/login',
  body('username').isLength({ min: 1 }).withMessage('请输入用户名'),
  body('password').isLength({ min: 1 }).withMessage('请输入密码'),
  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return next({ code: 9004, message: errors.array().map(e => e.msg).join('; '), httpStatus: 422 });
    }
    next();
  },
  async (req, res, next) => {
    try {
      const { username, password } = req.body;

      const admin = await queryOne('SELECT id, password_hash, status, real_name, role FROM admins WHERE username = ?', [username]);
      if (!admin) {
        return next(throwError('LOGIN_FAILED'));
      }

      if (admin.status === 0) {
        return next(throwError('ACCOUNT_DISABLED'));
      }

      const valid = await verifyPassword(password, admin.password_hash);
      if (!valid) {
        return next(throwError('LOGIN_FAILED'));
      }

      // 更新最后登录
      await execute('UPDATE admins SET last_login_at = NOW(), last_login_ip = ? WHERE id = ?', [req.ip, admin.id]);

      const token = generateToken({ id: admin.id, type: 'admin', role: admin.role }, '7d');

      res.json(success({
        admin_id: admin.id,
        token,
        expires_in: 604800,
        admin_info: {
          real_name: admin.real_name,
          role: admin.role
        }
      }, '登录成功'));
    } catch (err) {
      next(err);
    }
  }
);

// ============================================
// Token刷新
// ============================================

router.post('/refresh-token', async (req, res, next) => {
  try {
    // 简化实现：验证当前token，重新签发
    // 实际生产环境应使用refresh_token机制
    const { token } = req.body;
    if (!token) {
      return next(throwError('INVALID_TOKEN'));
    }

    const jwt = require('jsonwebtoken');
    const { JWT_SECRET } = require('../middleware/auth');
    const decoded = jwt.verify(token, JWT_SECRET);

    const newToken = generateToken({ id: decoded.id, type: decoded.type, role: decoded.role }, '7d');
    res.json(success({ token: newToken, expires_in: 604800 }));
  } catch (err) {
    next(throwError('TOKEN_EXPIRED'));
  }
});

// ============================================
// 退出登录
// ============================================

router.post('/logout', async (req, res, next) => {
  try {
    // 客户端删除token即可，服务端可加入黑名单机制
    res.json(success(null, '已退出登录'));
  } catch (err) {
    next(err);
  }
});

module.exports = router;
