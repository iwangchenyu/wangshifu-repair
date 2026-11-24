/**
 * 通用服务路由
 * /api/v1/common
 * 文件上传/地理编码/距离计算/消息通知
 */
const express = require('express');
const path = require('path');
const fs = require('fs');
const { query, queryOne, paginate, execute } = require('../config/database');
const { success, throwError } = require('../utils/response');
const { authUser, authMaster, authAny, authOptional } = require('../middleware/auth');
const { haversineDistance, calculateETA } = require('../utils/helpers');
const multer = require('multer');
const crypto = require('crypto');

const router = express.Router();

// ============================================
// 文件上传：落盘到 public/uploads，由 server.js 以 /uploads 静态提供
// 约束：仅图片、单文件 5MB、随机文件名（防止路径穿越与覆盖）
// ============================================
const UPLOAD_DIR = path.join(__dirname, '..', 'public', 'uploads');
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const ALLOWED_MIME = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
const MIME_EXT = { 'image/jpeg': '.jpg', 'image/jpg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' };

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  filename: (req, file, cb) => {
    const ext = MIME_EXT[file.mimetype] || '.bin';
    cb(null, Date.now() + '_' + crypto.randomBytes(8).toString('hex') + ext);
  }
});

const uploader = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: (req, file, cb) => {
    if (!ALLOWED_MIME.includes(file.mimetype)) {
      const err = new Error('仅支持 JPG / PNG / WebP 图片');
      err.code = 'FILE_TYPE_NOT_ALLOWED';
      return cb(err);
    }
    cb(null, true);
  }
});

// ============================================
// 文件上传 (简化版，实际应接入OSS)
// ============================================

router.post('/upload', authAny, uploader.single('file'), async (req, res, next) => {
  try {
    if (!req.file) {
      return next({ code: 9004, message: '请提供图片文件，字段名 file', httpStatus: 422 });
    }

    // 返回同源相对路径，避免把部署域名写死
    const rel = '/uploads/' + req.file.filename;
    res.json(success({
      url: rel,
      thumbnail: rel,
      size: req.file.size,
      mime: req.file.mimetype
    }, '上传成功'));
  } catch (err) {
    next(err);
  }
});

// ============================================
// 地理编码 (简化版，mock返回)
// ============================================

router.get('/geocode', async (req, res, next) => {
  try {
    const { address } = req.query;
    if (!address) {
      return next({ code: 9004, message: '请提供地址', httpStatus: 422 });
    }

    // 简化：返回固定的雁塔区中心坐标
    // 实际应接入高德/百度地图API
    res.json(success({
      lat: 34.2647,
      lng: 108.9398,
      formatted_address: `陕西省西安市雁塔区${address}`,
      province: '陕西省',
      city: '西安市',
      district: '雁塔区'
    }));
  } catch (err) {
    next(err);
  }
});

// ============================================
// 逆地理编码 (mock)
// ============================================

router.get('/reverse-geocode', async (req, res, next) => {
  try {
    const { lat, lng } = req.query;
    if (!lat || !lng) {
      return next({ code: 9004, message: '请提供经纬度', httpStatus: 422 });
    }

    res.json(success({
      formatted_address: '陕西省西安市雁塔区科技路38号',
      province: '陕西省',
      city: '西安市',
      district: '雁塔区',
      street: '科技路',
      street_number: '38号',
      poi: '阳光小区'
    }));
  } catch (err) {
    next(err);
  }
});

// ============================================
// 距离计算
// ============================================

router.get('/distance', async (req, res, next) => {
  try {
    const { from_lat, from_lng, to_lat, to_lng } = req.query;

    if (!from_lat || !from_lng || !to_lat || !to_lng) {
      return next({ code: 9004, message: '请提供完整坐标', httpStatus: 422 });
    }

    const dist = haversineDistance(parseFloat(from_lat), parseFloat(from_lng), parseFloat(to_lat), parseFloat(to_lng));
    const eta = calculateETA(dist);

    res.json(success({
      distance: parseFloat(dist.toFixed(2)),
      distance_text: dist < 1 ? `${(dist * 1000).toFixed(0)}m` : `${dist.toFixed(1)}km`,
      duration: eta,
      duration_text: `${eta}分钟`,
      eta
    }));
  } catch (err) {
    next(err);
  }
});

// ============================================
// 消息通知
// ============================================

router.get('/messages', authAny, async (req, res, next) => {
  try {
    const { type, is_read, page = 1, page_size = 20 } = req.query;
    const userId = req.authType === 'user' ? req.authId : null;
    const masterId = req.authType === 'master' ? req.authId : null;

    let where = 'WHERE 1=1';
    let params = [];

    if (userId) {
      where += ' AND user_id = ? AND master_id IS NULL';
      params.push(userId);
    } else if (masterId) {
      where += ' AND master_id = ? AND user_id IS NULL';
      params.push(masterId);
    }

    if (type) { where += ' AND type = ?'; params.push(type); }
    if (is_read !== undefined) { where += ' AND is_read = ?'; params.push(is_read); }

    const result = await paginate(`
      SELECT id, type, title, content, is_read, extra, created_at
      FROM messages ${where} ORDER BY created_at DESC
    `, params, page, page_size);

    const typeMap = { 1: '系统', 2: '订单', 3: '财务', 4: '营销' };
    result.list = result.list.map(m => ({
      ...m,
      type_text: typeMap[m.type] || '其他',
      extra: JSON.parse(m.extra || '{}')
    }));

    res.json(success(result));
  } catch (err) {
    next(err);
  }
});

router.post('/messages/:message_id/read', authAny, async (req, res, next) => {
  try {
    await execute('UPDATE messages SET is_read = 1 WHERE id = ?', [req.params.message_id]);
    res.json(success(null, '已标记为已读'));
  } catch (err) {
    next(err);
  }
});

router.post('/messages/read-all', authAny, async (req, res, next) => {
  try {
    const { type } = req.query;
    const userId = req.authType === 'user' ? req.authId : null;
    const masterId = req.authType === 'master' ? req.authId : null;

    let where = 'is_read = 0';
    let params = [];

    if (userId) { where += ' AND user_id = ?'; params.push(userId); }
    else if (masterId) { where += ' AND master_id = ?'; params.push(masterId); }
    if (type) { where += ' AND type = ?'; params.push(type); }

    await execute(`UPDATE messages SET is_read = 1 WHERE ${where}`, params);
    res.json(success(null, '全部标记为已读'));
  } catch (err) {
    next(err);
  }
});

// ============================================
// 未读消息数量
// ============================================

router.get('/messages/unread-count', authAny, async (req, res, next) => {
  try {
    const userId = req.authType === 'user' ? req.authId : null;
    const masterId = req.authType === 'master' ? req.authId : null;

    let sql;
    let params;

    if (userId) {
      sql = 'SELECT COUNT(*) as count FROM messages WHERE user_id = ? AND is_read = 0';
      params = [userId];
    } else if (masterId) {
      sql = 'SELECT COUNT(*) as count FROM messages WHERE master_id = ? AND is_read = 0';
      params = [masterId];
    } else {
      return next(throwError('INVALID_TOKEN'));
    }

    const result = await queryOne(sql, params);
    res.json(success({ unread_count: result.count }));
  } catch (err) {
    next(err);
  }
});

// ============================================
// 在线客服IM - 消息发送
// ============================================

router.post('/chat/send', authAny, async (req, res, next) => {
  try {
    const { to_id, to_type, type = 'text', content, extra } = req.body;
    const fromId = req.authId;
    const fromType = req.authType;

    if (!to_id || !to_type) {
      return next({ code: 9004, message: '请提供接收方信息', httpStatus: 422 });
    }

    // 简化：不存储聊天记录，实际应使用WebSocket + 消息表
    res.json(success({
      message_id: Date.now(),
      from_id: fromId,
      from_type: fromType,
      to_id,
      to_type,
      type,
      content,
      sent_at: new Date().toISOString()
    }, '发送成功'));
  } catch (err) {
    next(err);
  }
});

router.get('/chat/messages', authAny, async (req, res, next) => {
  try {
    const { to_id, to_type, page = 1, page_size = 50 } = req.query;
    // 简化返回空列表，实际应查询消息表
    res.json(success({
      list: [],
      total: 0,
      page: parseInt(page),
      page_size: parseInt(page_size)
    }));
  } catch (err) {
    next(err);
  }
});

module.exports = router;
