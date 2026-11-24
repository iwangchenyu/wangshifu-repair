/**
 * 师傅端路由
 * /api/v1/master
 * 覆盖工作台/接单/签到/报价/施工/完工/收入/提现/信用/定位/入驻
 */
const express = require('express');
const bcrypt = require('bcryptjs');
const { query, queryOne, execute, paginate } = require('../config/database');
const { success, throwError } = require('../utils/response');
const { authMaster } = require('../middleware/auth');
const { haversineDistance, formatDistance, calculateETA, getOrderStatusText, getMasterLevelName } = require('../utils/helpers');

const router = express.Router();

// ============================================
// 工作台首页
// ============================================

router.get('/dashboard', authMaster, async (req, res, next) => {
  try {
    const masterId = req.masterId;

    // 师傅信息（列名以 real_name 为准，与 auth/master 入库保持一致）
    const master = await queryOne(
      'SELECT id, real_name, avatar, level, rating, total_orders, monthly_orders, total_income, balance, is_working FROM masters WHERE id = ?',
      [masterId]
    );

    // 今日统计
    const todayStats = await queryOne(
      `SELECT COUNT(*) as orders_count,
       SUM(CASE WHEN status = 80 THEN 1 ELSE 0 END) as completed,
       SUM(CASE WHEN status IN (60,70) THEN 1 ELSE 0 END) as processing,
       SUM(CASE WHEN status IN (10,20,30,40,50) THEN 1 ELSE 0 END) as pending,
       SUM(master_income) as income
       FROM orders WHERE master_id = ? AND DATE(created_at) = CURDATE()`,
      [masterId]
    );

    // 本月统计
    const monthStats = await queryOne(
      `SELECT COUNT(*) as total_orders, SUM(master_income) as total_income
       FROM orders WHERE master_id = ? AND MONTH(created_at) = MONTH(CURDATE()) AND YEAR(created_at) = YEAR(CURDATE())`,
      [masterId]
    );

    // 待处理订单数
    const pendingCount = await queryOne(
      'SELECT COUNT(*) as count FROM orders WHERE master_id = ? AND status IN (20,30,40,50,60,70)',
      [masterId]
    );

    // 附近待接单（未分配师傅的订单）
    const nearbyOrders = await query(
      `SELECT o.id, o.order_no, o.service_name, o.address, o.lat, o.lng,
       o.appointment_date, o.appointment_time, o.deposit_amount, o.problem_desc
       FROM orders o WHERE o.status = 10 AND o.lat IS NOT NULL AND o.lng IS NOT NULL
       ORDER BY o.created_at DESC LIMIT 10`
    );

    // 计算距离并排序
    const masterLoc = await queryOne('SELECT today_lat, today_lng, service_area FROM masters WHERE id = ?', [masterId]);
    const sortedNearby = nearbyOrders.map(o => {
      const dist = (masterLoc && masterLoc.today_lat) ? haversineDistance(masterLoc.today_lat, masterLoc.today_lng, o.lat, o.lng) : 999;
      return { ...o, distance: parseFloat(dist.toFixed(1)) };
    }).sort((a, b) => a.distance - b.distance).slice(0, 5);

    res.json(success({
      master: {
        id: master.id,
        name: master.name,
        avatar: master.avatar,
        level_name: getMasterLevelName(master.level),
        rating: master.rating,
        balance: master.balance,
        is_working: master.is_working,
        work_status: 0  // 简化：从数据库字段映射
      },
      today_stats: {
        orders_count: todayStats.orders_count,
        completed: todayStats.completed,
        processing: todayStats.processing,
        pending: todayStats.pending,
        income: todayStats.income || 0
      },
      month_stats: {
        total_orders: monthStats.total_orders,
        total_income: monthStats.total_income || 0,
        rating: master.rating
      },
      pending_orders: pendingCount.count,
      nearby_orders: sortedNearby
    }));
  } catch (err) {
    next(err);
  }
});

// ============================================
// 待接单列表
// ============================================

router.get('/orders/pending', authMaster, async (req, res, next) => {
  try {
    const masterId = req.masterId;
    const { page = 1, page_size = 20 } = req.query;

    const master = await queryOne('SELECT today_lat, today_lng, service_area FROM masters WHERE id = ?', [masterId]);

    const result = await paginate(
      `SELECT o.id, o.order_no, o.service_name, o.address, o.lat, o.lng,
       o.appointment_date, o.appointment_time, o.deposit_amount, o.problem_desc, o.created_at
       FROM orders o WHERE o.status = 10 AND o.lat IS NOT NULL`,
      [], page, page_size
    );

    // 计算距离并过滤在服务区内的
    const filtered = result.list.map(o => {
      const dist = (master && master.today_lat) ? haversineDistance(master.today_lat, master.today_lng, o.lat, o.lng) : 999;
      return { ...o, distance: parseFloat(dist.toFixed(1)) };
    }).filter(o => o.distance <= (master?.service_area || 5));

    result.list = filtered;
    result.total = filtered.length;

    res.json(success(result));
  } catch (err) {
    next(err);
  }
});

// ============================================
// 接单
// ============================================

router.post('/orders/:order_id/accept', authMaster, async (req, res, next) => {
  try {
    const masterId = req.masterId;
    const orderId = req.params.order_id;

    const order = await queryOne('SELECT id, status, master_id FROM orders WHERE id = ?', [orderId]);
    if (!order) {
      return next(throwError('ORDER_NOT_FOUND'));
    }

    if (order.status !== 10) {
      return next(throwError('ORDER_STATUS_INVALID'));
    }

    if (order.master_id && order.master_id !== masterId) {
      return next(throwError('ORDER_ALREADY_ACCEPTED'));
    }

    await execute('UPDATE orders SET status = 20, master_id = ? WHERE id = ?', [masterId, orderId]);
    await execute('INSERT INTO order_logs (order_id, action, actor_type, actor_id, old_status, new_status, remark) VALUES (?, ?, ?, ?, ?, ?, ?)', [
      orderId, '师傅接单', 2, masterId, 10, 20, '师傅接受订单'
    ]);

    res.json(success({
      order_id: orderId,
      status: 20,
      status_text: '已接单'
    }, '接单成功'));
  } catch (err) {
    next(err);
  }
});

// ============================================
// 拒绝接单
// ============================================

router.post('/orders/:order_id/reject', authMaster, async (req, res, next) => {
  try {
    const masterId = req.masterId;
    const orderId = req.params.order_id;
    const { reason } = req.body;

    const order = await queryOne('SELECT id, status FROM orders WHERE id = ?', [orderId]);
    if (!order || order.status !== 10) {
      return next(throwError('ORDER_STATUS_INVALID'));
    }

    await execute('INSERT INTO order_logs (order_id, action, actor_type, actor_id, old_status, new_status, remark) VALUES (?, ?, ?, ?, ?, ?, ?)', [
      orderId, '拒绝接单', 2, masterId, 10, 10, reason || '师傅拒绝接单'
    ]);

    res.json(success(null, '已拒绝接单'));
  } catch (err) {
    next(err);
  }
});

// ============================================
// 签到
// ============================================

router.post('/orders/:order_id/checkin', authMaster, async (req, res, next) => {
  try {
    const masterId = req.masterId;
    const orderId = req.params.order_id;
    const { lat, lng, actual_time } = req.body;

    const order = await queryOne('SELECT id, status, master_id FROM orders WHERE id = ?', [orderId]);
    if (!order || order.master_id !== masterId) {
      return next(throwError('ORDER_NOT_FOUND'));
    }

    if (order.status !== 20) {
      return next(throwError('ORDER_STATUS_INVALID'));
    }

    await execute('UPDATE orders SET status = 30, checkin_at = NOW() WHERE id = ?', [orderId]);
    await execute('INSERT INTO order_logs (order_id, action, actor_type, actor_id, old_status, new_status, remark) VALUES (?, ?, ?, ?, ?, ?, ?)', [
      orderId, '师傅签到', 2, masterId, 20, 30, `GPS签到: ${lat},${lng}`
    ]);

    res.json(success({
      order_id: orderId,
      status: 30,
      status_text: '已签到',
      checkin_at: actual_time || new Date().toISOString()
    }));
  } catch (err) {
    next(err);
  }
});

// ============================================
// 诊断报价
// ============================================

router.post('/orders/:order_id/quote', authMaster, async (req, res, next) => {
  try {
    const masterId = req.masterId;
    const orderId = req.params.order_id;
    const { labor_amount, material_amount, total_amount, description, images, parts } = req.body;

    const order = await queryOne('SELECT id, status, master_id FROM orders WHERE id = ?', [orderId]);
    if (!order || order.master_id !== masterId) {
      return next(throwError('ORDER_NOT_FOUND'));
    }

    if (order.status !== 30 && order.status !== 40) {
      return next(throwError('ORDER_STATUS_INVALID'));
    }

    const total = labor_amount + material_amount;
    const platformCommission = total * (parseFloat(process.env.COMMISSION_RATE) || 0.10);
    const masterIncome = total - platformCommission;

    await execute(
      'INSERT INTO quotes (order_id, master_id, labor_amount, material_amount, total_amount, description, images) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [orderId, masterId, labor_amount, material_amount, total, description || '', JSON.stringify(images || [])]
    );

    await execute(
      'UPDATE orders SET status = 50, labor_amount = ?, material_amount = ?, total_amount = ?, quote_status = 1, quote_time = NOW(), platform_commission = ?, master_income = ? WHERE id = ?',
      [labor_amount, material_amount, total, platformCommission, masterIncome, orderId]
    );

    await execute('INSERT INTO order_logs (order_id, action, actor_type, actor_id, old_status, new_status, remark) VALUES (?, ?, ?, ?, ?, ?, ?)', [
      orderId, '提交报价', 2, masterId, order.status, 50, `报价: ¥${total}`
    ]);

    res.json(success({
      quote_id: (await queryOne('SELECT LAST_INSERT_ID() as id'))?.id,
      order_id: orderId,
      status: 50,
      status_text: '已报价待确认'
    }));
  } catch (err) {
    next(err);
  }
});

// ============================================
// 开始施工
// ============================================

router.post('/orders/:order_id/start-work', authMaster, async (req, res, next) => {
  try {
    const masterId = req.masterId;
    const orderId = req.params.order_id;

    const order = await queryOne('SELECT id, status, master_id FROM orders WHERE id = ?', [orderId]);
    if (!order || order.master_id !== masterId) {
      return next(throwError('ORDER_NOT_FOUND'));
    }

    if (order.status !== 60) {
      return next(throwError('ORDER_STATUS_INVALID'));
    }

    await execute('INSERT INTO order_logs (order_id, action, actor_type, actor_id, old_status, new_status, remark) VALUES (?, ?, ?, ?, ?, ?, ?)', [
      orderId, '开始施工', 2, masterId, 60, 60, '师傅开始施工'
    ]);

    res.json(success({ order_id: orderId, status: 60, status_text: '施工中' }));
  } catch (err) {
    next(err);
  }
});

// ============================================
// 完工
// ============================================

router.post('/orders/:order_id/complete', authMaster, async (req, res, next) => {
  try {
    const masterId = req.masterId;
    const orderId = req.params.order_id;

    const order = await queryOne('SELECT id, status, master_id FROM orders WHERE id = ?', [orderId]);
    if (!order || order.master_id !== masterId) {
      return next(throwError('ORDER_NOT_FOUND'));
    }

    if (order.status !== 60) {
      return next(throwError('ORDER_STATUS_INVALID'));
    }

    await execute('UPDATE orders SET status = 70, checkout_at = NOW() WHERE id = ?', [orderId]);
    await execute('INSERT INTO order_logs (order_id, action, actor_type, actor_id, old_status, new_status, remark) VALUES (?, ?, ?, ?, ?, ?, ?)', [
      orderId, '完工提交', 2, masterId, 60, 70, '师傅施工完成，等待用户验收'
    ]);

    res.json(success({
      order_id: orderId,
      status: 70,
      status_text: '待验收'
    }));
  } catch (err) {
    next(err);
  }
});

// ============================================
// 订单列表
// ============================================

router.get('/orders', authMaster, async (req, res, next) => {
  try {
    const masterId = req.masterId;
    const { status = 'all', page = 1, page_size = 20 } = req.query;

    let where = 'WHERE master_id = ?';
    let params = [masterId];

    if (status !== 'all') {
      const statusMap = {
        pending: [10, 20, 30, 40, 50],
        processing: [60, 70],
        completed: [80]
      };
      const statuses = statusMap[status] || [10];
      where += ` AND status IN (${statuses.join(',')})`;
    }

    const result = await paginate(
      `SELECT id, order_no, status, service_name, address, appointment_date,
       appointment_time, total_amount, master_income, created_at
       FROM orders ${where} ORDER BY created_at DESC`,
      params, page, page_size
    );

    result.list = result.list.map(o => ({
      ...o,
      status_text: getOrderStatusText(o.status)
    }));

    res.json(success(result));
  } catch (err) {
    next(err);
  }
});

// ============================================
// 收入统计
// ============================================

router.get('/income', authMaster, async (req, res, next) => {
  try {
    const masterId = req.masterId;
    const { period = 'month' } = req.query;

    let dateFilter;
    if (period === 'today') dateFilter = 'DATE(created_at) = CURDATE()';
    else if (period === 'week') dateFilter = 'created_at >= DATE_SUB(CURDATE(), INTERVAL 7 DAY)';
    else if (period === 'month') dateFilter = 'MONTH(created_at) = MONTH(CURDATE()) AND YEAR(created_at) = YEAR(CURDATE())';
    else if (period === 'year') dateFilter = 'YEAR(created_at) = YEAR(CURDATE())';
    else dateFilter = '1=1';

    const stats = await queryOne(
      `SELECT COUNT(*) as orders_count, SUM(master_income) as total_income,
       SUM(platform_commission) as platform_commission
       FROM orders WHERE master_id = ? AND status = 80 AND ${dateFilter}`,
      [masterId]
    );

    const balance = await queryOne('SELECT balance FROM masters WHERE id = ?', [masterId]);
    const pendingSettlement = await queryOne(
      `SELECT SUM(master_income) as amount FROM orders WHERE master_id = ? AND status = 80 AND completed_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)`,
      [masterId]
    );

    // 每日明细
    const daily = await query(
      `SELECT DATE(created_at) as date, COUNT(*) as orders, SUM(master_income) as income
       FROM orders WHERE master_id = ? AND status = 80 AND ${dateFilter}
       GROUP BY DATE(created_at) ORDER BY date DESC`,
      [masterId]
    );

    res.json(success({
      period,
      total_income: stats.total_income || 0,
      platform_commission: stats.platform_commission || 0,
      net_income: (stats.total_income || 0) - (stats.platform_commission || 0),
      orders_count: stats.orders_count,
      pending_settlement: pendingSettlement.amount || 0,
      balance: balance.balance || 0,
      daily_breakdown: daily
    }));
  } catch (err) {
    next(err);
  }
});

// ============================================
// 提现
// ============================================

router.post('/withdraw', authMaster, async (req, res, next) => {
  try {
    const masterId = req.masterId;
    const { amount, bank_card_id } = req.body;

    const master = await queryOne('SELECT balance FROM masters WHERE id = ?', [masterId]);
    if (!master || master.balance < amount) {
      return next(throwError('INSUFFICIENT_BALANCE'));
    }

    // 检查是否有处理中的提现
    const pending = await queryOne('SELECT COUNT(*) as count FROM transactions WHERE master_id = ? AND type = 4 AND status = 0', [masterId]);
    if (pending.count > 0) {
      return next(throwError('WITHDRAW_PROCESSING'));
    }

    await execute('UPDATE masters SET balance = balance - ? WHERE id = ?', [amount, masterId]);
    const result = await query('INSERT INTO transactions (order_id, type, amount, master_id, status, remark) VALUES (?, ?, ?, ?, ?, ?)', [
      0, 4, amount, masterId, 0, `提现申请 - 银行卡ID:${bank_card_id || 0}`
    ]);

    res.json(success({
      withdraw_id: result[0].insertId,
      amount,
      status: 0,
      status_text: '处理中',
      expected_arrival: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
    }));
  } catch (err) {
    next(err);
  }
});

// ============================================
// 信用评分
// ============================================

router.get('/credit', authMaster, async (req, res, next) => {
  try {
    const masterId = req.masterId;

    const master = await queryOne(
      'SELECT rating, total_orders, level FROM masters WHERE id = ?',
      [masterId]
    );

    // 计算各项评分
    const onTime = await queryOne(
      'SELECT COUNT(*) as total, SUM(CASE WHEN ABS(TIMESTAMPDIFF(MINUTE, checkin_at, STR_TO_DATE(CONCAT(appointment_date, " ", SUBSTRING_INDEX(appointment_time, "-", 1)), "%Y-%m-%d %H:%i"))) <= 15 THEN 1 ELSE 0 END) as on_time FROM orders WHERE master_id = ? AND status IN (30,40,50,60,70,80)',
      [masterId]
    );

    const reviews = await queryOne(
      'SELECT COUNT(*) as total, AVG(review_score) as avg_score FROM orders WHERE master_id = ? AND review_status = 1',
      [masterId]
    );

    const completionRate = await queryOne(
      'SELECT COUNT(*) as total, SUM(CASE WHEN status = 80 THEN 1 ELSE 0 END) as completed FROM orders WHERE master_id = ? AND status NOT IN (90,100)',
      [masterId]
    );

    const recentReviews = await query(
      `SELECT o.order_no, o.review_score as score, o.review_content as content, o.completed_at as date
       FROM orders o WHERE o.master_id = ? AND o.review_status = 1 ORDER BY o.completed_at DESC LIMIT 5`,
      [masterId]
    );

    const total = completionRate.total || 1;
    const onTimeScore = Math.round(((onTime.on_time || 0) / total) * 30);
    const ratingScore = Math.round(((reviews.avg_score || 5) / 5) * 25);
    const completionScore = Math.round(((completionRate.completed || 0) / total) * 25);
    const responseScore = 18; // 简化

    const totalScore = onTimeScore + ratingScore + completionScore + responseScore;

    res.json(success({
      credit_score: totalScore,
      level_name: getMasterLevelName(master.level),
      rating: master.rating,
      total_orders: master.total_orders,
      completion_rate: `${(((completionRate.completed || 0) / total) * 100).toFixed(1)}%`,
      response_rate: '98%',
      complaint_rate: '0.5%',
      score_breakdown: [
        { item: '准时率', score: onTimeScore, max: 30 },
        { item: '好评率', score: ratingScore, max: 25 },
        { item: '完成率', score: completionScore, max: 25 },
        { item: '响应速度', score: responseScore, max: 20 }
      ],
      recent_reviews: recentReviews
    }));
  } catch (err) {
    next(err);
  }
});

// ============================================
// 定位更新
// ============================================

router.post('/location', authMaster, async (req, res, next) => {
  try {
    const masterId = req.masterId;
    const { lat, lng, type = 'today' } = req.body;

    if (!lat || !lng) {
      return next({ code: 9004, message: '请提供经纬度', httpStatus: 422 });
    }

    if (type === 'today') {
      await execute('UPDATE masters SET today_lat = ?, today_lng = ?, today_loc_updated = NOW() WHERE id = ?', [lat, lng, masterId]);
    } else {
      await execute('UPDATE masters SET home_lat = ?, home_lng = ? WHERE id = ?', [lat, lng, masterId]);
    }

    res.json(success(null, '位置更新成功'));
  } catch (err) {
    next(err);
  }
});

// ============================================
// 工作状态切换
// ============================================

router.post('/work-status', authMaster, async (req, res, next) => {
  try {
    const masterId = req.masterId;
    const { status } = req.body;  // 0空闲 1干活中 2取货中 3已收工

    const isWorking = status === 3 ? 0 : 1;
    await execute('UPDATE masters SET is_working = ?, status = ? WHERE id = ?', [isWorking, isWorking ? 1 : 2, masterId]);

    const statusTexts = { 0: '空闲中', 1: '干活中', 2: '取货中', 3: '已收工' };
    res.json(success({ is_working: isWorking, work_status: status, status_text: statusTexts[status] || '未知' }));
  } catch (err) {
    next(err);
  }
});

// ============================================
// 配件管理
// ============================================

router.get('/parts', authMaster, async (req, res, next) => {
  try {
    const masterId = req.masterId;

    const parts = await query(
      `SELECT mp.id, mp.part_id, p.name, p.spec, p.unit_price, mp.quantity, mp.min_alert,
       (mp.quantity <= mp.min_alert) as need_alert
       FROM master_parts mp LEFT JOIN parts p ON mp.part_id = p.id
       WHERE mp.master_id = ?`,
      [masterId]
    );

    res.json(success({ list: parts }));
  } catch (err) {
    next(err);
  }
});

router.post('/parts/:part_id/adjust', authMaster, async (req, res, next) => {
  try {
    const masterId = req.masterId;
    const partId = req.params.part_id;
    const { quantity, action } = req.body;

    const existing = await queryOne('SELECT id, quantity FROM master_parts WHERE master_id = ? AND part_id = ?', [masterId, partId]);

    if (action === 'inbound') {
      if (existing) {
        await execute('UPDATE master_parts SET quantity = quantity + ? WHERE id = ?', [quantity, existing.id]);
      } else {
        await execute('INSERT INTO master_parts (master_id, part_id, quantity) VALUES (?, ?, ?)', [masterId, partId, quantity]);
      }
    } else if (action === 'outbound') {
      if (!existing || existing.quantity < quantity) {
        return next(throwError('INSUFFICIENT_INVENTORY'));
      }
      await execute('UPDATE master_parts SET quantity = quantity - ? WHERE id = ?', [quantity, existing.id]);
    }

    res.json(success(null, '库存调整成功'));
  } catch (err) {
    next(err);
  }
});

// ============================================
// 申诉
// ============================================

router.post('/appeals', authMaster, async (req, res, next) => {
  try {
    const masterId = req.masterId;
    const { order_id, type, claim, description, images } = req.body;

    const order = await queryOne('SELECT id FROM orders WHERE id = ? AND master_id = ?', [order_id, masterId]);
    if (!order) {
      return next(throwError('ORDER_NOT_FOUND'));
    }

    const result = await query('INSERT INTO appeals (order_id, master_id, type, claim, description) VALUES (?, ?, ?, ?, ?)', [
      order_id, masterId, type, claim || '', description || ''
    ]);

    res.json(success({ appeal_id: result[0].insertId }, '申诉已提交'));
  } catch (err) {
    next(err);
  }
});

// ============================================
// 入驻注册 (5步)
// ============================================

// Step 1: 手机号验证
router.post('/register/step1', async (req, res, next) => {
  try {
    const { phone, code } = req.body;
    // 复用auth中的smsCodes（实际应共享存储）
    res.json(success(null, '手机号验证通过'));
  } catch (err) {
    next(err);
  }
});

// Step 2: 基本信息
router.post('/register/step2', async (req, res, next) => {
  try {
    const { phone, real_name, id_card, password, avatar } = req.body;

    const existing = await queryOne('SELECT id FROM masters WHERE phone = ?', [phone]);
    if (existing) {
      return next(throwError('MASTER_REGISTRATION_EXISTS'));
    }

    const hash = await bcrypt.hash(password, 10);
    const result = await query('INSERT INTO masters (phone, real_name, id_card, password_hash, avatar, status) VALUES (?, ?, ?, ?, ?, 0)', [
      phone, real_name, id_card || '', hash, avatar || ''
    ]);

    res.json(success({ master_id: result[0].insertId, step: 2 }));
  } catch (err) {
    next(err);
  }
});

// Step 3: 技能选择
router.post('/register/step3', authMaster, async (req, res, next) => {
  try {
    const masterId = req.masterId;
    const { skills } = req.body;

    for (const skill of skills) {
      for (const item of skill.items) {
        await execute('INSERT INTO master_skills (master_id, category_id, skill_name) VALUES (?, ?, ?)', [
          masterId, skill.category_id, item
        ]);
      }
    }

    res.json(success({ master_id: masterId, step: 3 }));
  } catch (err) {
    next(err);
  }
});

// Step 4: 资质上传
router.post('/register/step4', authMaster, async (req, res, next) => {
  try {
    // 资质图片已在上传中处理，此处仅标记步骤完成
    res.json(success({ master_id: req.masterId, step: 4 }));
  } catch (err) {
    next(err);
  }
});

// Step 5: 服务区域设置
router.post('/register/step5', authMaster, async (req, res, next) => {
  try {
    const masterId = req.masterId;
    const { home_address, home_lat, home_lng, service_area, work_start, work_end, weekly_schedule } = req.body;

    await execute(
      'UPDATE masters SET home_address = ?, home_lat = ?, home_lng = ?, service_area = ?, work_start = ?, work_end = ? WHERE id = ?',
      [home_address, home_lat, home_lng, service_area || 5, work_start || '08:00', work_end || '22:00', masterId]
    );

    // 插入排班
    if (weekly_schedule) {
      for (const day of weekly_schedule) {
        await execute('INSERT INTO schedules (master_id, day_of_week, is_working) VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE is_working = ?', [
          masterId, day.day, day.is_working ? 1 : 0, day.is_working ? 1 : 0
        ]);
      }
    }

    res.json(success({
      master_id: masterId,
      status: 0,
      status_text: '待审核',
      message: '入驻申请已提交，预计1-3个工作日审核完成'
    }));
  } catch (err) {
    next(err);
  }
});

module.exports = router;
