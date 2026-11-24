/**
 * C端用户路由
 * /api/v1/user
 * 覆盖首页/服务/师傅/下单/支付/评价等
 */
const express = require('express');
const { query, queryOne, paginate, execute, transaction } = require('../config/database');
const { success, throwError } = require('../utils/response');
const { authUser } = require('../middleware/auth');
const { haversineDistance, formatDistance, calculateETA, getOrderStatusText, getMasterLevelName, maskPhone } = require('../utils/helpers');
const { generateOrderNo } = require('../config/database');

const router = express.Router();

// ============================================
// 首页
// ============================================

router.get('/home', async (req, res, next) => {
  try {
    // 品类列表
    const categories = await query('SELECT id, name, icon, color FROM categories WHERE is_active = 1 ORDER BY sort_order');

    // Banner
    const banners = [
      { id: 1, image: 'https://cdn.wangshifu.com/banner1.jpg', link: '/activity/1' }
    ];

    // 热门服务
    const hotServices = await query(
      'SELECT s.id, s.name, s.base_price, (SELECT COUNT(*) FROM orders WHERE service_id = s.id) as orders FROM services s WHERE s.is_active = 1 ORDER BY orders DESC LIMIT 6'
    );

    // 附近师傅（需要lat/lng参数）
    const lat = req.query.lat ? parseFloat(req.query.lat) : 34.2647;
    const lng = req.query.lng ? parseFloat(req.query.lng) : 108.9398;
    const nearbyMasters = await query(
      `SELECT id, name, avatar, level, rating, total_orders, today_lat, today_lng, is_working
       FROM masters WHERE status = 1 AND is_working = 1 AND today_lat IS NOT NULL`
    );

    // 计算距离并排序
    const sortedMasters = nearbyMasters.map(m => {
      const dist = haversineDistance(lat, lng, m.today_lat, m.today_lng);
      return { ...m, distance: parseFloat(dist.toFixed(1)), eta: calculateETA(dist), level_name: getMasterLevelName(m.level) };
    }).sort((a, b) => a.distance - b.distance).slice(0, 5);

    res.json(success({
      banners,
      categories,
      hot_services: hotServices,
      nearby_masters: sortedMasters
    }));
  } catch (err) {
    next(err);
  }
});

// ============================================
// 服务列表
// ============================================

router.get('/services', async (req, res, next) => {
  try {
    const { category_id } = req.query;
    let where = 'WHERE s.is_active = 1';
    let params = [];

    if (category_id) {
      where += ' AND s.category_id = ?';
      params.push(category_id);
    }

    const services = await query(
      `SELECT s.id, s.name, s.desc, s.base_price, s.price_unit, c.name as category_name
       FROM services s LEFT JOIN categories c ON s.category_id = c.id ${where} ORDER BY s.sort_order`,
      params
    );

    res.json(success(services));
  } catch (err) {
    next(err);
  }
});

// ============================================
// 服务详情
// ============================================

router.get('/services/:service_id', async (req, res, next) => {
  try {
    const service = await queryOne(
      `SELECT s.*, c.name as category_name FROM services s
       LEFT JOIN categories c ON s.category_id = c.id
       WHERE s.id = ?`,
      [req.params.service_id]
    );

    if (!service) {
      return next(throwError('CATEGORY_NOT_FOUND'));
    }

    // 同类推荐
    const recommend = await query(
      'SELECT id, name, base_price FROM services WHERE category_id = ? AND id != ? AND is_active = 1 LIMIT 3',
      [service.category_id, service.id]
    );

    res.json(success({
      ...service,
      process: ['拍照报修', '师傅上门诊断', '确认报价', '施工维修', '验收保修'],
      warranty_days: 90,
      recommend
    }));
  } catch (err) {
    next(err);
  }
});

// ============================================
// 附近师傅搜索
// ============================================

router.get('/masters/nearby', async (req, res, next) => {
  try {
    const lat = parseFloat(req.query.lat);
    const lng = parseFloat(req.query.lng);
    const radius = parseFloat(req.query.radius) || 5;
    const category_id = req.query.category_id ? parseInt(req.query.category_id) : null;
    const sort = req.query.sort || 'distance';

    if (!lat || !lng) {
      return next({ code: 9004, message: '请提供经纬度', httpStatus: 400 });
    }

    let where = 'WHERE m.status = 1 AND m.is_working = 1 AND m.today_lat IS NOT NULL';
    let params = [];

    if (category_id) {
      where += ' AND ms.category_id = ?';
      params.push(category_id);
    }

    const masters = await query(
      `SELECT DISTINCT m.id, m.name, m.avatar, m.level, m.rating, m.total_orders,
       m.monthly_orders, m.today_lat, m.today_lng, m.home_address, m.is_working
       FROM masters m
       ${category_id ? 'LEFT JOIN master_skills ms ON m.id = ms.master_id' : ''}
       ${where}`,
      params
    );

    // 计算距离并筛选
    const result = masters.map(m => {
      const dist = haversineDistance(lat, lng, m.today_lat, m.today_lng);
      return {
        ...m,
        distance: parseFloat(dist.toFixed(1)),
        eta: calculateETA(dist),
        level_name: getMasterLevelName(m.level),
        tags: m.rating >= 4.8 ? ['好评99%'] : [],
        phone: maskPhone(m.phone || '')
      };
    }).filter(m => m.distance <= radius);

    // 排序
    if (sort === 'distance') result.sort((a, b) => a.distance - b.distance);
    if (sort === 'rating') result.sort((a, b) => b.rating - a.rating);
    if (sort === 'orders') result.sort((a, b) => b.total_orders - a.total_orders);

    res.json(success({ list: result, total: result.length }));
  } catch (err) {
    next(err);
  }
});

// ============================================
// 师傅详情
// ============================================

router.get('/masters/:master_id', async (req, res, next) => {
  try {
    const master = await queryOne(
      `SELECT id, name, avatar, level, rating, total_orders, response_rate,
       work_start, work_end, is_working, today_lat, today_lng
       FROM masters WHERE id = ? AND status IN (0,1,2)`,
      [req.params.master_id]
    );

    if (!master) {
      return next(throwError('NO_AVAILABLE_MASTERS'));
    }

    // 技能
    const skills = await query(
      `SELECT ms.category_id, c.name as category, ms.skill_name
       FROM master_skills ms LEFT JOIN categories c ON ms.category_id = c.id
       WHERE ms.master_id = ? AND ms.is_verified = 1`,
      [master.id]
    );

    // 最近评价
    const reviews = await query(
      `SELECT o.review_score as score, o.review_content as content, o.review_images as images,
       u.nickname as user, o.completed_at as date
       FROM orders o LEFT JOIN users u ON o.user_id = u.id
       WHERE o.master_id = ? AND o.review_status = 1 ORDER BY o.completed_at DESC LIMIT 3`,
      [master.id]
    );

    // 组合技能按品类分组
    const skillGroups = {};
    skills.forEach(s => {
      if (!skillGroups[s.category]) skillGroups[s.category] = [];
      skillGroups[s.category].push(s.skill_name);
    });
    const formattedSkills = Object.keys(skillGroups).map(k => ({
      category: k,
      items: skillGroups[k],
      verified: true
    }));

    res.json(success({
      ...master,
      level_name: getMasterLevelName(master.level),
      skills: formattedSkills,
      recent_reviews: reviews,
      work_hours: `${master.work_start}-${master.work_end}`
    }));
  } catch (err) {
    next(err);
  }
});

// ============================================
// 创建订单
// ============================================

router.post('/orders', authUser, async (req, res, next) => {
  try {
    const userId = req.userId;
    const {
      service_id,
      service_name,
      category_id,
      address_id,
      address,
      lat,
      lng,
      contact_name,
      contact_phone,
      appointment_date,
      appointment_time,
      problem_desc,
      problem_images,
      master_id,
      coupon_id
    } = req.body;

    // 验证品类存在
    const category = await queryOne('SELECT id FROM categories WHERE id = ? AND is_active = 1', [category_id]);
    if (!category) {
      return next(throwError('CATEGORY_NOT_FOUND'));
    }

    // 如果指定了师傅，验证师傅可用
    if (master_id) {
      const master = await queryOne('SELECT id, status, is_working FROM masters WHERE id = ?', [master_id]);
      if (!master || master.status !== 1 || master.is_working !== 1) {
        return next(throwError('MASTER_NOT_AVAILABLE'));
      }
    }

    const orderNo = generateOrderNo();
    const depositAmount = parseFloat(process.env.DEPOSIT_AMOUNT) || 30.00;

    const orderId = await query('INSERT INTO orders (order_no, user_id, master_id, category_id, service_id, service_name, status, address, lat, lng, contact_name, contact_phone, appointment_date, appointment_time, problem_desc, problem_images, deposit_amount) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)', [
      orderNo, userId, master_id || null, category_id, service_id || null, service_name,
      10, address, lat || null, lng || null, contact_name, contact_phone,
      appointment_date, appointment_time, problem_desc || '', JSON.stringify(problem_images || []), depositAmount
    ]);
    const insertId = orderId[0].insertId;

    // 记录订单日志
    await execute('INSERT INTO order_logs (order_id, action, actor_type, actor_id, new_status, remark) VALUES (?, ?, ?, ?, ?, ?)', [
      insertId, '创建订单', 1, userId, 10, '用户创建订单'
    ]);

    // 如果指定了师傅，通知师傅
    if (master_id) {
      await execute('INSERT INTO messages (master_id, type, title, content, extra) VALUES (?, ?, ?, ?, ?)', [
        master_id, 2, '新订单', `您有一个新订单：${service_name}`, JSON.stringify({ order_id: insertId })
      ]);
    }

    res.json(success({
      order_id: insertId,
      order_no: orderNo,
      status: 10,
      status_text: '待接单',
      deposit_amount: depositAmount,
      pay_info: {
        prepay_id: `mock_${Date.now()}`,
        pay_sign: 'mock_sign',
        method: 'wechat_h5'
      }
    }, '订单创建成功'));
  } catch (err) {
    next(err);
  }
});

// ============================================
// 支付定金 (mock)
// ============================================

router.post('/orders/:order_id/pay-deposit', authUser, async (req, res, next) => {
  try {
    const userId = req.userId;
    const orderId = req.params.order_id;

    const order = await queryOne('SELECT id, user_id, status, deposit_amount FROM orders WHERE id = ?', [orderId]);
    if (!order || order.user_id !== userId) {
      return next(throwError('ORDER_NOT_FOUND'));
    }

    if (order.status !== 10) {
      return next(throwError('ORDER_STATUS_INVALID'));
    }

    // mock支付成功，更新订单状态
    await transaction(async () => {
      await execute('UPDATE orders SET status = 10, actual_amount = deposit_amount WHERE id = ?', [orderId]);
      // 这里实际应该调用微信支付，mock为直接成功
      await execute('UPDATE orders SET status = 10 WHERE id = ?', [orderId]);
      await execute('INSERT INTO order_logs (order_id, action, actor_type, actor_id, old_status, new_status, remark) VALUES (?, ?, ?, ?, ?, ?, ?)', [
        orderId, '支付定金', 1, userId, 10, 10, '用户支付定金成功'
      ]);
    });

    res.json(success({
      order_id: orderId,
      paid_amount: order.deposit_amount,
      status: 10,
      status_text: '待接单',
      method: 'wechat_h5'
    }, '支付成功'));
  } catch (err) {
    next(err);
  }
});

// ============================================
// 订单列表
// ============================================

router.get('/orders', authUser, async (req, res, next) => {
  try {
    const userId = req.userId;
    const { status = 'all', page = 1, page_size = 20 } = req.query;

    let where = 'WHERE o.user_id = ?';
    let params = [userId];

    if (status && status !== 'all') {
      const statusMap = {
        pending: [10, 20, 30, 40, 50],
        processing: [60, 70],
        completed: [80],
        cancelled: [90, 100]
      };
      const statuses = statusMap[status] || [10];
      where += ` AND o.status IN (${statuses.join(',')})`;
    }

    const result = await paginate(
      `SELECT o.id, o.order_no, o.status, o.service_name, o.appointment_date, o.appointment_time,
       o.deposit_amount, o.total_amount, o.actual_amount, o.created_at,
       m.id as master_id, m.name as master_name, m.avatar as master_avatar, m.phone as master_phone,
       o.master_today_lat, o.master_today_lng
       FROM orders o LEFT JOIN masters m ON o.master_id = m.id ${where} ORDER BY o.created_at DESC`,
      params, page, page_size
    );

    // 格式化
    result.list = result.list.map(o => ({
      ...o,
      status_text: getOrderStatusText(o.status),
      master: o.master_id ? {
        id: o.master_id,
        name: o.master_name,
        avatar: o.master_avatar,
        phone: maskPhone(o.master_phone || '')
      } : null
    }));

    res.json(success(result));
  } catch (err) {
    next(err);
  }
});

// ============================================
// 订单详情
// ============================================

router.get('/orders/:order_id', authUser, async (req, res, next) => {
  try {
    const userId = req.userId;
    const orderId = req.params.order_id;

    const order = await queryOne(
      `SELECT o.*, m.id as master_id, m.name as master_name, m.avatar as master_avatar,
       m.phone as master_phone, m.today_lat, m.today_lng, m.checkin_at,
       u.nickname as user_name
       FROM orders o
       LEFT JOIN masters m ON o.master_id = m.id
       LEFT JOIN users u ON o.user_id = u.id
       WHERE o.id = ?`,
      [orderId]
    );

    if (!order || order.user_id !== userId) {
      return next(throwError('ORDER_NOT_FOUND'));
    }

    // 报价信息
    const quote = await queryOne('SELECT id, order_id, master_id, labor_amount, material_amount, total_amount, description, images, status, user_confirmed_at, created_at FROM quotes WHERE order_id = ? ORDER BY id DESC LIMIT 1', [orderId]);

    // 保修信息
    const warranty = await queryOne('SELECT id, order_id, warranty_no, master_id, user_id, service_parts, start_date, end_date, status, repair_count, created_at FROM warranties WHERE order_id = ?', [orderId]);

    // 订单日志
    const logs = await query(
      'SELECT action, actor_type, old_status, new_status, remark, created_at FROM order_logs WHERE order_id = ? ORDER BY created_at',
      [orderId]
    );

    const formattedLogs = logs.map(l => ({
      action: l.action,
      time: l.created_at,
      actor: l.actor_type === 1 ? '用户' : l.actor_type === 2 ? '师傅' : l.actor_type === 3 ? '系统' : '客服'
    }));

    res.json(success({
      ...order,
      status_text: getOrderStatusText(order.status),
      master: order.master_id ? {
        id: order.master_id,
        name: order.master_name,
        avatar: order.master_avatar,
        phone: maskPhone(order.master_phone || ''),
        today_lat: order.today_lat,
        today_lng: order.today_lng,
        checkin_at: order.checkin_at
      } : null,
      quote: quote ? {
        labor_amount: quote.labor_amount,
        material_amount: quote.material_amount,
        total_amount: quote.total_amount,
        description: quote.description,
        images: JSON.parse(quote.images || '[]'),
        status: quote.status,
        created_at: quote.created_at
      } : null,
      payment: {
        deposit_amount: order.deposit_amount,
        deposit_status: order.status >= 20 ? 'paid' : 'unpaid',
        labor_amount: order.labor_amount,
        material_amount: order.material_amount,
        total_amount: order.total_amount,
        paid_amount: order.deposit_amount,
        remaining: order.total_amount - order.deposit_amount
      },
      warranty: warranty ? {
        warranty_no: warranty.warranty_no,
        start_date: warranty.start_date,
        end_date: warranty.end_date,
        parts: warranty.service_parts
      } : null,
      logs: formattedLogs
    }));
  } catch (err) {
    next(err);
  }
});

// ============================================
// 确认/拒绝报价
// ============================================

router.post('/orders/:order_id/quote/confirm', authUser, async (req, res, next) => {
  try {
    const userId = req.userId;
    const orderId = req.params.order_id;
    const { action } = req.body;

    const order = await queryOne('SELECT id, user_id, status, total_amount, deposit_amount FROM orders WHERE id = ?', [orderId]);
    if (!order || order.user_id !== userId) {
      return next(throwError('ORDER_NOT_FOUND'));
    }

    if (order.status !== 50) {
      return next(throwError('ORDER_STATUS_INVALID'));
    }

    if (action === 'confirm') {
      // 用户确认报价，进入施工中
      await execute('UPDATE orders SET status = 60, quote_status = 2, quote_confirmed_at = NOW() WHERE id = ?', [orderId]);
      await execute('UPDATE quotes SET status = 1, user_confirmed_at = NOW() WHERE order_id = ? ORDER BY id DESC LIMIT 1', [orderId]);
      await execute('INSERT INTO order_logs (order_id, action, actor_type, actor_id, old_status, new_status, remark) VALUES (?, ?, ?, ?, ?, ?, ?)', [
        orderId, '确认报价', 1, userId, 50, 60, '用户同意报价，进入施工'
      ]);

      res.json(success({
        order_id: orderId,
        status: 60,
        status_text: '施工中'
      }, '已确认报价'));
    } else if (action === 'reject') {
      // 拒绝报价，回到待报价状态
      await execute('UPDATE orders SET status = 40, quote_status = 3 WHERE id = ?', [orderId]);
      await execute('UPDATE quotes SET status = 2 WHERE order_id = ? ORDER BY id DESC LIMIT 1', [orderId]);
      await execute('INSERT INTO order_logs (order_id, action, actor_type, actor_id, old_status, new_status, remark) VALUES (?, ?, ?, ?, ?, ?, ?)', [
        orderId, '拒绝报价', 1, userId, 50, 40, '用户拒绝报价，等待重新报价'
      ]);

      res.json(success({
        order_id: orderId,
        status: 40,
        status_text: '待报价',
        message: '已拒绝报价，等待师傅重新报价'
      }, '已拒绝报价'));
    } else {
      return next({ code: 9004, message: 'action必须为confirm或reject', httpStatus: 422 });
    }
  } catch (err) {
    next(err);
  }
});

// ============================================
// 验收
// ============================================

router.post('/orders/:order_id/acceptance', authUser, async (req, res, next) => {
  try {
    const userId = req.userId;
    const orderId = req.params.order_id;
    const { result, remark, images } = req.body;

    const order = await queryOne('SELECT id, user_id, status, total_amount, deposit_amount, master_id FROM orders WHERE id = ?', [orderId]);
    if (!order || order.user_id !== userId) {
      return next(throwError('ORDER_NOT_FOUND'));
    }

    if (order.status !== 70) {
      return next(throwError('ORDER_STATUS_INVALID'));
    }

    if (result === 'pass') {
      // 验收通过，进入已完成，等待支付尾款
      const remaining = order.total_amount - order.deposit_amount;
      await execute('UPDATE orders SET status = 80, completed_at = NOW() WHERE id = ?', [orderId]);
      await execute('INSERT INTO order_logs (order_id, action, actor_type, actor_id, old_status, new_status, remark) VALUES (?, ?, ?, ?, ?, ?, ?)', [
        orderId, '验收通过', 1, userId, 70, 80, remark || '用户验收通过'
      ]);

      // 生成保修卡
      const warrantyEnd = new Date();
      warrantyEnd.setDate(warrantyEnd.getDate() + 90);
      await execute('INSERT INTO warranties (order_id, warranty_no, master_id, user_id, service_parts, start_date, end_date) VALUES (?, ?, ?, ?, ?, CURDATE(), ?)', [
        orderId, `WSF-W-${orderId}`, order.master_id, userId, '维修项目', warrantyEnd
      ]);
      await execute('UPDATE orders SET warranty_status = 1, warranty_end = ? WHERE id = ?', [warrantyEnd, orderId]);

      res.json(success({
        order_id: orderId,
        status: 80,
        status_text: '已完成',
        need_pay_remaining: remaining > 0,
        remaining_amount: remaining > 0 ? remaining : 0,
        pay_info: remaining > 0 ? {
          prepay_id: `mock_${Date.now()}`,
          method: 'wechat_h5'
        } : null
      }, '验收通过'));
    } else if (result === 'fail') {
      // 验收不通过，回到施工中
      await execute('UPDATE orders SET status = 60 WHERE id = ?', [orderId]);
      await execute('INSERT INTO order_logs (order_id, action, actor_type, actor_id, old_status, new_status, remark) VALUES (?, ?, ?, ?, ?, ?, ?)', [
        orderId, '验收不通过', 1, userId, 70, 60, remark || '用户验收不通过，要求返工'
      ]);

      res.json(success({
        order_id: orderId,
        status: 60,
        status_text: '施工中',
        message: '验收不通过，师傅将返工'
      }));
    } else {
      return next({ code: 9004, message: 'result必须为pass或fail', httpStatus: 422 });
    }
  } catch (err) {
    next(err);
  }
});

// ============================================
// 支付尾款 (mock)
// ============================================

router.post('/orders/:order_id/pay-remaining', authUser, async (req, res, next) => {
  try {
    const userId = req.userId;
    const orderId = req.params.order_id;
    const { method, coupon_id } = req.body;

    const order = await queryOne('SELECT id, user_id, status, total_amount, deposit_amount FROM orders WHERE id = ?', [orderId]);
    if (!order || order.user_id !== userId) {
      return next(throwError('ORDER_NOT_FOUND'));
    }

    if (order.status !== 80) {
      return next(throwError('ORDER_STATUS_INVALID'));
    }

    const remaining = order.total_amount - order.deposit_amount;
    const commission = remaining * (parseFloat(process.env.COMMISSION_RATE) || 0.10);
    const masterIncome = remaining - commission;

    await transaction(async () => {
      // 支付成功，更新订单
      await execute('UPDATE orders SET status = 80, actual_amount = total_amount WHERE id = ?', [orderId]);
      // 记录财务流水
      await execute('INSERT INTO transactions (order_id, type, amount, platform_income, master_income, user_id, master_id, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', [
        orderId, 1, order.total_amount, commission, masterIncome, userId, order.master_id, 1
      ]);
      // 更新师傅收入
      await execute('UPDATE masters SET total_income = total_income + ?, balance = balance + ? WHERE id = ?', [
        masterIncome, masterIncome, order.master_id
      ]);
      // 更新用户统计
      await execute('UPDATE users SET total_orders = total_orders + 1, total_spent = total_spent + ? WHERE id = ?', [
        order.total_amount, userId
      ]);
    });

    // 保修信息
    const warranty = await queryOne('SELECT id, order_id, warranty_no, master_id, user_id, service_parts, start_date, end_date, status, repair_count, created_at FROM warranties WHERE order_id = ?', [orderId]);

    res.json(success({
      order_id: orderId,
      status: 80,
      paid_amount: remaining,
      total_paid: order.total_amount,
      warranty: warranty ? {
        warranty_no: warranty.warranty_no,
        start_date: warranty.start_date,
        end_date: warranty.end_date,
        parts: warranty.service_parts
      } : null
    }, '尾款支付成功'));
  } catch (err) {
    next(err);
  }
});

// ============================================
// 评价
// ============================================

router.post('/orders/:order_id/review', authUser, async (req, res, next) => {
  try {
    const userId = req.userId;
    const orderId = req.params.order_id;
    const { score, content, tags, images, is_anonymous } = req.body;

    const order = await queryOne('SELECT id, user_id, status, review_status, master_id FROM orders WHERE id = ?', [orderId]);
    if (!order || order.user_id !== userId) {
      return next(throwError('ORDER_NOT_FOUND'));
    }

    if (order.status !== 80) {
      return next(throwError('ORDER_STATUS_INVALID'));
    }

    if (order.review_status === 1) {
      return next({ code: 409, message: '已评价过', httpStatus: 409 });
    }

    await execute(
      'UPDATE orders SET review_status = 1, review_score = ?, review_content = ?, review_images = ? WHERE id = ?',
      [score, content || '', JSON.stringify(images || []), orderId]
    );

    // 更新师傅评分
    const masterOrders = await query('SELECT review_score FROM orders WHERE master_id = ? AND review_status = 1', [order.master_id]);
    const avgScore = masterOrders.reduce((sum, o) => sum + (o.review_score || 5), 0) / masterOrders.length;
    await execute('UPDATE masters SET rating = ? WHERE id = ?', [avgScore.toFixed(1), order.master_id]);

    res.json(success(null, '评价成功'));
  } catch (err) {
    next(err);
  }
});

// ============================================
// 取消订单
// ============================================

router.post('/orders/:order_id/cancel', authUser, async (req, res, next) => {
  try {
    const userId = req.userId;
    const orderId = req.params.order_id;
    const { reason } = req.body;

    const order = await queryOne('SELECT id, user_id, status, deposit_amount FROM orders WHERE id = ?', [orderId]);
    if (!order || order.user_id !== userId) {
      return next(throwError('ORDER_NOT_FOUND'));
    }

    // 规则：待接单(10)全退；已接单未签到(20)退50%；已签到(30+)不退
    let refundAmount = 0;
    if (order.status === 10) refundAmount = order.deposit_amount;
    else if (order.status === 20) refundAmount = order.deposit_amount * 0.5;

    if (order.status >= 30) {
      return next(throwError('CANCEL_TIME_EXPIRED'));
    }

    await execute('UPDATE orders SET status = 90, refund_status = ?, refund_amount = ?, refund_reason = ? WHERE id = ?', [
      refundAmount > 0 ? 2 : 0, refundAmount, reason || '', orderId
    ]);
    await execute('INSERT INTO order_logs (order_id, action, actor_type, actor_id, old_status, new_status, remark) VALUES (?, ?, ?, ?, ?, ?, ?)', [
      orderId, '取消订单', 1, userId, order.status, 90, reason || '用户取消'
    ]);

    res.json(success({
      order_id: orderId,
      status: 90,
      status_text: '已取消',
      refund_amount: refundAmount
    }, '订单已取消'));
  } catch (err) {
    next(err);
  }
});

// ============================================
// 申请退款
// ============================================

router.post('/orders/:order_id/refund', authUser, async (req, res, next) => {
  try {
    const userId = req.userId;
    const orderId = req.params.order_id;
    const { amount, reason, images } = req.body;

    const order = await queryOne('SELECT id, user_id, status, total_amount FROM orders WHERE id = ?', [orderId]);
    if (!order || order.user_id !== userId) {
      return next(throwError('ORDER_NOT_FOUND'));
    }

    if (order.status !== 80) {
      return next(throwError('ORDER_STATUS_INVALID'));
    }

    await execute('UPDATE orders SET refund_status = 1, refund_amount = ?, refund_reason = ? WHERE id = ?', [
      amount, reason || '', orderId
    ]);

    res.json(success({
      order_id: orderId,
      refund_status: 1,
      refund_status_text: '退款申请中',
      amount,
      message: '退款申请已提交，将在1-3个工作日处理'
    }));
  } catch (err) {
    next(err);
  }
});

// ============================================
// 优惠券
// ============================================

router.get('/coupons', authUser, async (req, res, next) => {
  try {
    const userId = req.userId;
    const { status = 'unused' } = req.query;

    let where = 'WHERE uc.user_id = ?';
    if (status === 'unused') where += ' AND uc.status = 0 AND uc.expire_at > NOW()';
    else if (status === 'used') where += ' AND uc.status = 1';
    else if (status === 'expired') where += ' AND (uc.status = 2 OR uc.expire_at <= NOW())';

    const coupons = await query(
      `SELECT uc.id, c.name, c.type, c.min_amount, c.discount_amount, c.discount_rate,
       uc.status, uc.expire_at, uc.created_at
       FROM user_coupons uc LEFT JOIN coupons c ON uc.coupon_id = c.id ${where}`,
      [userId]
    );

    res.json(success({ list: coupons }));
  } catch (err) {
    next(err);
  }
});

// ============================================
// 地址簿
// ============================================

router.get('/addresses', authUser, async (req, res, next) => {
  try {
    const addresses = await query('SELECT id, user_id, contact_name, contact_phone, address, lat, lng, is_default, tag, created_at, updated_at FROM addresses WHERE user_id = ? ORDER BY is_default DESC, created_at DESC', [req.userId]);
    res.json(success({ list: addresses }));
  } catch (err) {
    next(err);
  }
});

router.post('/addresses', authUser, async (req, res, next) => {
  try {
    const userId = req.userId;
    const { contact_name, contact_phone, address, lat, lng, is_default, tag } = req.body;

    if (is_default) {
      await execute('UPDATE addresses SET is_default = 0 WHERE user_id = ?', [userId]);
    }

    const result = await query('INSERT INTO addresses (user_id, contact_name, contact_phone, address, lat, lng, is_default, tag) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', [
      userId, contact_name, contact_phone, address, lat || null, lng || null, is_default ? 1 : 0, tag || ''
    ]);

    res.json(success({ address_id: result[0].insertId }));
  } catch (err) {
    next(err);
  }
});

// ============================================
// 个人中心
// ============================================

router.get('/profile', authUser, async (req, res, next) => {
  try {
    const user = await queryOne(
      'SELECT id, phone, nickname, avatar, email, gender, vip_level, total_orders, total_spent, credit_score FROM users WHERE id = ?',
      [req.userId]
    );
    res.json(success(user));
  } catch (err) {
    next(err);
  }
});

router.put('/profile', authUser, async (req, res, next) => {
  try {
    const { nickname, avatar, gender } = req.body;
    const updates = [];
    const params = [];

    if (nickname !== undefined) { updates.push('nickname = ?'); params.push(nickname); }
    if (avatar !== undefined) { updates.push('avatar = ?'); params.push(avatar); }
    if (gender !== undefined) { updates.push('gender = ?'); params.push(gender); }

    if (updates.length > 0) {
      params.push(req.userId);
      await execute(`UPDATE users SET ${updates.join(', ')} WHERE id = ?`, params);
    }

    res.json(success(null, '更新成功'));
  } catch (err) {
    next(err);
  }
});

// ============================================
// 投诉
// ============================================

router.post('/complaints', authUser, async (req, res, next) => {
  try {
    const userId = req.userId;
    const { order_id, type, content, images } = req.body;

    const order = await queryOne('SELECT id, master_id FROM orders WHERE id = ? AND user_id = ?', [order_id, userId]);
    if (!order) {
      return next(throwError('ORDER_NOT_FOUND'));
    }

    const code = `TS${Date.now().toString(36).toUpperCase()}`;
    const result = await query('INSERT INTO complaints (code, order_id, user_id, master_id, type, content, images) VALUES (?, ?, ?, ?, ?, ?, ?)', [
      code, order_id, userId, order.master_id, type, content, JSON.stringify(images || [])
    ]);

    res.json(success({ complaint_id: result[0].insertId, code }, '投诉已提交'));
  } catch (err) {
    next(err);
  }
});

// ============================================
// 师傅实时位置
// ============================================

router.get('/orders/:order_id/master-location', authUser, async (req, res, next) => {
  try {
    const userId = req.userId;
    const orderId = req.params.order_id;

    const order = await queryOne(
      'SELECT o.master_id, o.lat as order_lat, o.lng as order_lng FROM orders o WHERE o.id = ? AND o.user_id = ?',
      [orderId, userId]
    );
    if (!order) {
      return next(throwError('ORDER_NOT_FOUND'));
    }

    const master = await queryOne(
      'SELECT id, name, avatar, today_lat, today_lng, today_loc_updated, is_working FROM masters WHERE id = ?',
      [order.master_id]
    );

    if (!master || !master.today_lat) {
      return next(throwError('NO_AVAILABLE_MASTERS'));
    }

    const dist = haversineDistance(master.today_lat, master.today_lng, order.order_lat, order.order_lng);

    res.json(success({
      master_id: master.id,
      name: master.name,
      avatar: master.avatar,
      today_lat: master.today_lat,
      today_lng: master.today_lng,
      updated_at: master.today_loc_updated,
      eta: calculateETA(dist),
      distance: parseFloat(dist.toFixed(1)),
      order_lat: order.order_lat,
      order_lng: order.order_lng,
      is_working: master.is_working
    }));
  } catch (err) {
    next(err);
  }
});

module.exports = router;
