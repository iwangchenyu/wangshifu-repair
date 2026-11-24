/**
 * PC后台管理路由
 * /api/v1/admin
 * 覆盖数据概览/订单/师傅/用户/报价监控/保修/投诉/财务/营销/配件/权限/日志/设置/导出
 */
const express = require('express');
const { query, queryOne, execute, paginate } = require('../config/database');
const { success, throwError } = require('../utils/response');
const { authAdmin, requireRole } = require('../middleware/auth');
const { getOrderStatusText, getMasterLevelName, maskPhone } = require('../utils/helpers');

const router = express.Router();

// 所有路由需要管理员认证
router.use(authAdmin);

// ============================================
// 数据概览 (Dashboard)
// ============================================

router.get('/dashboard', async (req, res, next) => {
  try {
    // 今日数据
    const today = await queryOne(`
      SELECT
        (SELECT COUNT(*) FROM orders WHERE DATE(created_at) = CURDATE()) as new_orders,
        (SELECT COUNT(*) FROM orders WHERE status = 80 AND DATE(completed_at) = CURDATE()) as completed_orders,
        (SELECT COALESCE(SUM(actual_amount), 0) FROM orders WHERE status = 80 AND DATE(completed_at) = CURDATE()) as revenue,
        (SELECT COUNT(*) FROM users WHERE DATE(created_at) = CURDATE()) as new_users,
        (SELECT COUNT(DISTINCT master_id) FROM orders WHERE DATE(created_at) = CURDATE()) as active_masters,
        (SELECT COUNT(*) FROM complaints WHERE status = 0) as complaints
    `);

    // 本周
    const week = await queryOne(`
      SELECT COUNT(*) as total_orders, COALESCE(SUM(actual_amount), 0) as revenue
      FROM orders WHERE status = 80 AND created_at >= DATE_SUB(CURDATE(), INTERVAL 7 DAY)
    `);

    // 本月
    const month = await queryOne(`
      SELECT COUNT(*) as total_orders, COALESCE(SUM(actual_amount), 0) as revenue
      FROM orders WHERE status = 80 AND MONTH(created_at) = MONTH(CURDATE()) AND YEAR(created_at) = YEAR(CURDATE())
    `);

    // 订单趋势 (最近7天)
    const trend = await query(`
      SELECT DATE(created_at) as date, COUNT(*) as count
      FROM orders WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL 7 DAY)
      GROUP BY DATE(created_at) ORDER BY date
    `);

    // 品类分布
    const categoryDist = await query(`
      SELECT c.name as category, COUNT(*) as count,
        ROUND(COUNT(*) * 100.0 / (SELECT COUNT(*) FROM orders WHERE status = 80), 1) as percentage
      FROM orders o JOIN categories c ON o.category_id = c.id
      WHERE o.status = 80 AND MONTH(o.created_at) = MONTH(CURDATE())
      GROUP BY c.id, c.name ORDER BY count DESC
    `);

    res.json(success({
      today,
      week,
      month,
      charts: {
        orders_trend: trend,
        category_distribution: categoryDist
      }
    }));
  } catch (err) {
    next(err);
  }
});

// ============================================
// 订单管理
// ============================================

router.get('/orders', async (req, res, next) => {
  try {
    const { status, keyword, date_from, date_to, category_id, page = 1, page_size = 20 } = req.query;

    let where = 'WHERE 1=1';
    let params = [];

    if (status) { where += ' AND o.status = ?'; params.push(status); }
    if (date_from) { where += ' AND DATE(o.created_at) >= ?'; params.push(date_from); }
    if (date_to) { where += ' AND DATE(o.created_at) <= ?'; params.push(date_to); }
    if (category_id) { where += ' AND o.category_id = ?'; params.push(category_id); }
    if (keyword) {
      where += ' AND (o.order_no LIKE ? OR u.nickname LIKE ? OR m.name LIKE ? OR o.contact_phone LIKE ?)';
      params.push(`%${keyword}%`, `%${keyword}%`, `%${keyword}%`, `%${keyword}%`);
    }

    const result = await paginate(`
      SELECT o.id, o.order_no, o.status, o.service_name, o.address, o.deposit_amount,
        o.total_amount, o.actual_amount, o.created_at, o.appointment_date, o.appointment_time,
        u.nickname as user_name, u.phone as user_phone,
        m.name as master_name, m.phone as master_phone
      FROM orders o
      LEFT JOIN users u ON o.user_id = u.id
      LEFT JOIN masters m ON o.master_id = m.id
      ${where} ORDER BY o.created_at DESC
    `, params, page, page_size);

    result.list = result.list.map(o => ({
      ...o,
      status_text: getOrderStatusText(o.status),
      user_phone: maskPhone(o.user_phone || ''),
      master_phone: maskPhone(o.master_phone || '')
    }));

    res.json(success(result));
  } catch (err) {
    next(err);
  }
});

router.get('/orders/:order_id', async (req, res, next) => {
  try {
    const order = await queryOne(`
      SELECT o.*, u.nickname as user_name, u.phone as user_phone,
        m.name as master_name, m.phone as master_phone, m.level as master_level,
        c.name as category_name
      FROM orders o
      LEFT JOIN users u ON o.user_id = u.id
      LEFT JOIN masters m ON o.master_id = m.id
      LEFT JOIN categories c ON o.category_id = c.id
      WHERE o.id = ?
    `, [req.params.order_id]);

    if (!order) return next(throwError('ORDER_NOT_FOUND'));

    // 报价记录
    const quotes = await query('SELECT id, order_id, master_id, labor_amount, material_amount, total_amount, description, images, status, user_confirmed_at, created_at FROM quotes WHERE order_id = ? ORDER BY created_at DESC', [order.id]);
    // 日志
    const logs = await query('SELECT id, order_id, action, actor_type, actor_id, old_status, new_status, remark, created_at FROM order_logs WHERE order_id = ? ORDER BY created_at', [order.id]);

    res.json(success({
      ...order,
      status_text: getOrderStatusText(order.status),
      user_phone: maskPhone(order.user_phone || ''),
      master_phone: maskPhone(order.master_phone || ''),
      master_level_name: getMasterLevelName(order.master_level),
      quotes,
      logs
    }));
  } catch (err) {
    next(err);
  }
});

router.post('/orders/:order_id/assign', async (req, res, next) => {
  try {
    const { master_id, remark } = req.body;
    const orderId = req.params.order_id;

    const order = await queryOne('SELECT status FROM orders WHERE id = ?', [orderId]);
    if (!order) return next(throwError('ORDER_NOT_FOUND'));
    if (order.status !== 10) return next(throwError('ORDER_STATUS_INVALID'));

    await execute('UPDATE orders SET master_id = ?, status = 20 WHERE id = ?', [master_id, orderId]);
    await execute('INSERT INTO order_logs (order_id, action, actor_type, actor_id, old_status, new_status, remark) VALUES (?, ?, ?, ?, ?, ?, ?)', [
      orderId, '后台派单', 3, req.adminId, 10, 20, remark || '后台手动分配'
    ]);

    res.json(success({ order_id: orderId, status: 20, status_text: '已接单' }));
  } catch (err) {
    next(err);
  }
});

router.get('/orders/export', async (req, res, next) => {
  try {
    const { status, date_from, date_to, format = 'csv' } = req.query;

    let where = 'WHERE 1=1';
    let params = [];
    if (status) { where += ' AND status = ?'; params.push(status); }
    if (date_from) { where += ' AND DATE(created_at) >= ?'; params.push(date_from); }
    if (date_to) { where += ' AND DATE(created_at) <= ?'; params.push(date_to); }

    const orders = await query(`SELECT order_no, status, service_name, address, total_amount, actual_amount, created_at FROM orders ${where} ORDER BY created_at DESC`, params);

    if (format === 'csv') {
      const headers = ['订单号', '状态', '服务名称', '地址', '总金额', '实付金额', '创建时间'];
      const rows = orders.map(o => [
        o.order_no, getOrderStatusText(o.status), o.service_name, o.address, o.total_amount, o.actual_amount, o.created_at
      ]);
      const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', 'attachment; filename=orders.csv');
      res.send('\uFEFF' + csv); // BOM for Excel
    } else {
      // excel 返回JSON让前端处理
      res.json(success({ data: orders, count: orders.length }));
    }
  } catch (err) {
    next(err);
  }
});

// ============================================
// 师傅管理
// ============================================

router.get('/masters', async (req, res, next) => {
  try {
    const { status, level, keyword, page = 1, page_size = 20 } = req.query;
    let where = 'WHERE 1=1';
    let params = [];

    if (status !== undefined) { where += ' AND status = ?'; params.push(status); }
    if (level) { where += ' AND level = ?'; params.push(level); }
    if (keyword) {
      where += ' AND (name LIKE ? OR phone LIKE ?)';
      params.push(`%${keyword}%`, `%${keyword}%`);
    }

    const result = await paginate(`
      SELECT id, phone, real_name, name, avatar, level, status, rating, total_orders,
        total_income, balance, home_address, service_area, is_working, created_at, verified_at
      FROM masters ${where} ORDER BY created_at DESC
    `, params, page, page_size);

    result.list = result.list.map(m => ({
      ...m,
      level_name: getMasterLevelName(m.level),
      phone: maskPhone(m.phone)
    }));

    res.json(success(result));
  } catch (err) {
    next(err);
  }
});

router.get('/masters/:master_id', async (req, res, next) => {
  try {
    const master = await queryOne(`
      SELECT m.id, m.phone, m.real_name, m.avatar, m.level, m.status, m.rating,
             m.total_orders, m.monthly_orders, m.total_income, m.balance, m.commission_rate,
             m.home_address, m.home_lat, m.home_lng, m.today_lat, m.today_lng, m.today_loc_updated,
             m.service_area, m.work_start, m.work_end, m.is_working,
             m.created_at, m.updated_at, m.verified_at,
             COUNT(o.id) as order_count
      FROM masters m LEFT JOIN orders o ON m.id = o.master_id
      WHERE m.id = ? AND m.deleted_at IS NULL
      GROUP BY m.id
    `, [req.params.master_id]);

    if (!master) return next(throwError('NO_AVAILABLE_MASTERS'));

    const skills = await query('SELECT ms.id, ms.master_id, ms.category_id, ms.skill_name, ms.is_verified, ms.verified_at, c.name as category FROM master_skills ms LEFT JOIN categories c ON ms.category_id = c.id WHERE ms.master_id = ?', [master.id]);
    const schedule = await query('SELECT id, master_id, day_of_week, is_working, created_at, updated_at FROM schedules WHERE master_id = ?', [master.id]);

    res.json(success({ ...master, phone: maskPhone(master.phone), level_name: getMasterLevelName(master.level), skills, schedule }));
  } catch (err) {
    next(err);
  }
});

router.post('/masters/:master_id/audit', async (req, res, next) => {
  try {
    const { action, level = 1, remark } = req.body;
    const masterId = req.params.master_id;

    if (action === 'approve') {
      await execute('UPDATE masters SET status = 1, level = ?, verified_at = NOW() WHERE id = ?', [level, masterId]);
      res.json(success({ master_id: masterId, status: 1, status_text: '在职', message: '审核通过' }));
    } else {
      await execute('UPDATE masters SET status = 3 WHERE id = ?', [masterId]);
      res.json(success({ master_id: masterId, status: 3, status_text: '停用', message: '审核未通过' }));
    }
  } catch (err) {
    next(err);
  }
});

router.put('/masters/:master_id/status', async (req, res, next) => {
  try {
    const { status, reason } = req.body;
    await execute('UPDATE masters SET status = ? WHERE id = ?', [status, req.params.master_id]);
    res.json(success({ master_id: req.params.master_id, status, reason }));
  } catch (err) {
    next(err);
  }
});

router.get('/masters/locations', async (req, res, next) => {
  try {
    const { area } = req.query;
    const masters = await query(`
      SELECT id, real_name, phone, level, is_working, today_lat, today_lng,
        today_loc_updated, home_lat, home_lng,
        (SELECT COUNT(*) FROM orders WHERE master_id = masters.id AND status IN (60,70)) as current_orders
      FROM masters WHERE status = 1
    `);

    res.json(success({
      list: masters.map(m => ({
        ...m,
        phone: maskPhone(m.phone),
        level_name: getMasterLevelName(m.level),
        distance_from_home: (m.today_lat && m.home_lat) ?
          Math.sqrt((m.today_lat - m.home_lat)**2 + (m.today_lng - m.home_lng)**2) * 111 : null
      }))
    }));
  } catch (err) {
    next(err);
  }
});

// ============================================
// 用户管理
// ============================================

router.get('/users', async (req, res, next) => {
  try {
    const { keyword, status, page = 1, page_size = 20 } = req.query;
    let where = 'WHERE 1=1';
    let params = [];

    if (status !== undefined) { where += ' AND status = ?'; params.push(status); }
    if (keyword) { where += ' AND (nickname LIKE ? OR phone LIKE ?)'; params.push(`%${keyword}%`, `%${keyword}%`); }

    const result = await paginate(`
      SELECT id, phone, nickname, avatar, gender, status, total_orders, total_spent, credit_score, created_at
      FROM users ${where} ORDER BY created_at DESC
    `, params, page, page_size);

    result.list = result.list.map(u => ({ ...u, phone: maskPhone(u.phone) }));
    res.json(success(result));
  } catch (err) {
    next(err);
  }
});

router.get('/users/:user_id', async (req, res, next) => {
  try {
    const user = await queryOne(`
      SELECT id, phone, nickname, avatar, email, gender, status, vip_level,
             total_orders, total_spent, credit_score, created_at, updated_at, last_login_at
      FROM users WHERE id = ? AND deleted_at IS NULL
    `, [req.params.user_id]);
    if (!user) return next(throwError('ACCOUNT_DISABLED'));
    res.json(success({ ...user, phone: maskPhone(user.phone) }));
  } catch (err) {
    next(err);
  }
});

router.put('/users/:user_id/status', async (req, res, next) => {
  try {
    const { status, reason } = req.body;
    await execute('UPDATE users SET status = ? WHERE id = ?', [status, req.params.user_id]);
    res.json(success({ user_id: req.params.user_id, status, reason }));
  } catch (err) {
    next(err);
  }
});

// ============================================
// 报价监控
// ============================================

router.get('/quote-monitor', async (req, res, next) => {
  try {
    const { status, date_from, date_to, page = 1, page_size = 20 } = req.query;
    let where = 'WHERE 1=1';
    let params = [];

    if (status) { where += ' AND q.status = ?'; params.push(status); }
    if (date_from) { where += ' AND DATE(q.created_at) >= ?'; params.push(date_from); }
    if (date_to) { where += ' AND DATE(q.created_at) <= ?'; params.push(date_to); }

    const result = await paginate(`
      SELECT q.id, o.id as order_id, o.order_no, o.service_name, o.base_price,
        q.total_amount as quote_amount, q.status as quote_status, q.created_at,
        m.name as master_name, u.nickname as user_name
      FROM quotes q
      JOIN orders o ON q.order_id = o.id
      LEFT JOIN masters m ON q.master_id = m.id
      LEFT JOIN users u ON o.user_id = u.id
      ${where} ORDER BY q.created_at DESC
    `, params, page, page_size);

    // 计算偏离率
    result.list = result.list.map(q => ({
      ...q,
      deviation: q.base_price > 0 ? `${((q.quote_amount - q.base_price) / q.base_price * 100).toFixed(1)}%` : 'N/A'
    }));

    // 统计
    const stats = await queryOne(`
      SELECT COUNT(*) as total_quotes, AVG(total_amount) as avg_amount
      FROM quotes q JOIN orders o ON q.order_id = o.id ${where}
    `, params);

    res.json(success({ list: result.list, total: result.total, stats }));
  } catch (err) {
    next(err);
  }
});

// ============================================
// 保修管理
// ============================================

router.get('/warranties', async (req, res, next) => {
  try {
    const { status, page = 1, page_size = 20 } = req.query;
    let where = 'WHERE 1=1';
    let params = [];
    if (status) { where += ' AND w.status = ?'; params.push(status); }

    const result = await paginate(`
      SELECT w.*, o.order_no, m.name as master_name, u.nickname as user_name
      FROM warranties w
      JOIN orders o ON w.order_id = o.id
      LEFT JOIN masters m ON w.master_id = m.id
      LEFT JOIN users u ON w.user_id = u.id
      ${where} ORDER BY w.created_at DESC
    `, params, page, page_size);

    result.list = result.list.map(w => ({
      ...w,
      status_text: w.status === 1 ? '保修中' : w.status === 2 ? '保修过期' : '已返修'
    }));

    res.json(success(result));
  } catch (err) {
    next(err);
  }
});

// ============================================
// 投诉管理
// ============================================

router.get('/complaints', async (req, res, next) => {
  try {
    const { status, page = 1, page_size = 20 } = req.query;
    let where = 'WHERE 1=1';
    let params = [];
    if (status !== undefined) { where += ' AND c.status = ?'; params.push(status); }

    const result = await paginate(`
      SELECT c.*, o.order_no, m.name as master_name, u.nickname as user_name
      FROM complaints c
      JOIN orders o ON c.order_id = o.id
      LEFT JOIN masters m ON c.master_id = m.id
      LEFT JOIN users u ON c.user_id = u.id
      ${where} ORDER BY c.created_at DESC
    `, params, page, page_size);

    result.list = result.list.map(c => ({
      ...c,
      status_text: c.status === 0 ? '待处理' : c.status === 1 ? '处理中' : '已完结'
    }));

    res.json(success(result));
  } catch (err) {
    next(err);
  }
});

router.post('/complaints/:complaint_id/handle', async (req, res, next) => {
  try {
    const { result: handleResult, status } = req.body;
    await execute('UPDATE complaints SET status = ?, handle_result = ?, handle_at = NOW(), handler_id = ? WHERE id = ?', [
      status, handleResult, req.adminId, req.params.complaint_id
    ]);
    res.json(success({ complaint_id: req.params.complaint_id, status }));
  } catch (err) {
    next(err);
  }
});

// ============================================
// 财务管理
// ============================================

router.get('/finance/overview', async (req, res, next) => {
  try {
    const { period = 'month' } = req.query;
    let dateFilter;
    if (period === 'today') dateFilter = 'DATE(created_at) = CURDATE()';
    else if (period === 'week') dateFilter = 'created_at >= DATE_SUB(CURDATE(), INTERVAL 7 DAY)';
    else if (period === 'month') dateFilter = 'MONTH(created_at) = MONTH(CURDATE()) AND YEAR(created_at) = YEAR(CURDATE())';
    else if (period === 'year') dateFilter = 'YEAR(created_at) = YEAR(CURDATE())';
    else dateFilter = '1=1';

    const overview = await queryOne(`
      SELECT
        COALESCE(SUM(actual_amount), 0) as total_revenue,
        COALESCE(SUM(platform_commission), 0) as platform_commission,
        COALESCE(SUM(master_income), 0) as master_payout,
        COALESCE(SUM(refund_amount), 0) as refunds
      FROM orders WHERE status = 80 AND ${dateFilter}
    `);

    res.json(success({
      period,
      ...overview,
      net_profit: overview.total_revenue - overview.master_payout - overview.refunds
    }));
  } catch (err) {
    next(err);
  }
});

router.get('/finance/transactions', async (req, res, next) => {
  try {
    const { type, date_from, date_to, page = 1, page_size = 20 } = req.query;
    let where = 'WHERE 1=1';
    let params = [];
    if (type) { where += ' AND type = ?'; params.push(type); }
    if (date_from) { where += ' AND DATE(created_at) >= ?'; params.push(date_from); }
    if (date_to) { where += ' AND DATE(created_at) <= ?'; params.push(date_to); }

    const result = await paginate(`
      SELECT id, order_id, type, amount, platform_income, master_income, user_id, master_id, status, remark, created_at FROM transactions ${where} ORDER BY created_at DESC
    `, params, page, page_size);

    const typeMap = { 1: '服务收入', 2: '师傅结算', 3: '退款', 4: '提现', 5: '充值' };
    result.list = result.list.map(t => ({ ...t, type_text: typeMap[t.type] || '其他' }));

    res.json(success(result));
  } catch (err) {
    next(err);
  }
});

router.get('/finance/withdrawals', async (req, res, next) => {
  try {
    const { status = 'pending', page = 1, page_size = 20 } = req.query;
    const result = await paginate(`
      SELECT t.*, m.name as master_name, m.phone as master_phone
      FROM transactions t
      JOIN masters m ON t.master_id = m.id
      WHERE t.type = 4 AND t.status = ?
      ORDER BY t.created_at DESC
    `, [status], page, page_size);

    res.json(success(result));
  } catch (err) {
    next(err);
  }
});

router.post('/finance/withdrawals/:withdraw_id/audit', async (req, res, next) => {
  try {
    const { action, remark } = req.body;
    const status = action === 'approve' ? 1 : 2;
    await execute('UPDATE transactions SET status = ?, remark = CONCAT(remark, " | 审核:", ?) WHERE id = ?', [
      status, remark || (action === 'approve' ? '通过' : '拒绝'), req.params.withdraw_id
    ]);
    res.json(success({ withdraw_id: req.params.withdraw_id, status }));
  } catch (err) {
    next(err);
  }
});

// ============================================
// 营销管理 (优惠券)
// ============================================

router.get('/coupons', async (req, res, next) => {
  try {
    const coupons = await query('SELECT id, code, name, type, min_amount, discount_amount, discount_rate, total_count, used_count, start_date, end_date, is_active, created_at FROM coupons ORDER BY created_at DESC');
    const typeMap = { 1: '满减', 2: '折扣', 3: '免上门费' };
    res.json(success({ list: coupons.map(c => ({ ...c, type_text: typeMap[c.type] })) }));
  } catch (err) {
    next(err);
  }
});

router.post('/coupons', async (req, res, next) => {
  try {
    const { name, code, type, min_amount, discount_amount, discount_rate, total_count, start_date, end_date } = req.body;
    const result = await query('INSERT INTO coupons (name, code, type, min_amount, discount_amount, discount_rate, total_count, start_date, end_date) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)', [
      name, code, type, min_amount, discount_amount, discount_rate || 1, total_count, start_date, end_date
    ]);
    res.json(success({ coupon_id: result[0].insertId }));
  } catch (err) {
    next(err);
  }
});

router.put('/coupons/:coupon_id', async (req, res, next) => {
  try {
    const { name, is_active } = req.body;
    const updates = [];
    const params = [];
    if (name !== undefined) { updates.push('name = ?'); params.push(name); }
    if (is_active !== undefined) { updates.push('is_active = ?'); params.push(is_active); }
    params.push(req.params.coupon_id);
    if (updates.length) await execute(`UPDATE coupons SET ${updates.join(', ')} WHERE id = ?`, params);
    res.json(success(null, '更新成功'));
  } catch (err) {
    next(err);
  }
});

router.delete('/coupons/:coupon_id', async (req, res, next) => {
  try {
    await execute('DELETE FROM coupons WHERE id = ?', [req.params.coupon_id]);
    res.json(success(null, '删除成功'));
  } catch (err) {
    next(err);
  }
});

// ============================================
// 配件管理
// ============================================

router.get('/parts', async (req, res, next) => {
  try {
    const parts = await query('SELECT p.*, c.name as category_name FROM parts p LEFT JOIN categories c ON p.category_id = c.id ORDER BY p.created_at DESC');
    res.json(success({ list: parts }));
  } catch (err) {
    next(err);
  }
});

router.post('/parts', async (req, res, next) => {
  try {
    const { name, category_id, spec, unit_price, supplier } = req.body;
    const result = await query('INSERT INTO parts (name, category_id, spec, unit_price, supplier) VALUES (?, ?, ?, ?, ?)', [
      name, category_id || null, spec || '', unit_price || 0, supplier || ''
    ]);
    res.json(success({ part_id: result[0].insertId }));
  } catch (err) {
    next(err);
  }
});

router.put('/parts/:part_id', async (req, res, next) => {
  try {
    const { name, unit_price, is_active } = req.body;
    const updates = [];
    const params = [];
    if (name !== undefined) { updates.push('name = ?'); params.push(name); }
    if (unit_price !== undefined) { updates.push('unit_price = ?'); params.push(unit_price); }
    if (is_active !== undefined) { updates.push('is_active = ?'); params.push(is_active); }
    params.push(req.params.part_id);
    if (updates.length) await execute(`UPDATE parts SET ${updates.join(', ')} WHERE id = ?`, params);
    res.json(success(null, '更新成功'));
  } catch (err) {
    next(err);
  }
});

router.delete('/parts/:part_id', async (req, res, next) => {
  try {
    await execute('DELETE FROM parts WHERE id = ?', [req.params.part_id]);
    res.json(success(null, '删除成功'));
  } catch (err) {
    next(err);
  }
});

// ============================================
// 内容管理 (Banner/通知)
// ============================================

// 简化：用settings表存储banner配置
router.get('/content/banners', async (req, res, next) => {
  try {
    const banners = [{ id: 1, image: 'https://cdn.wangshifu.com/banner1.jpg', link: '/activity/1', sort: 1 }];
    res.json(success({ list: banners }));
  } catch (err) {
    next(err);
  }
});

router.post('/content/notifications', async (req, res, next) => {
  try {
    const { type, title, content } = req.body;
    // 简化：广播给所有用户
    if (type === 'all' || type === 'users') {
      const users = await query('SELECT id FROM users WHERE status = 1');
      for (const u of users) {
        await execute('INSERT INTO messages (user_id, type, title, content) VALUES (?, 1, ?, ?)', [u.id, title, content]);
      }
    }
    if (type === 'all' || type === 'masters') {
      const masters = await query('SELECT id FROM masters WHERE status = 1');
      for (const m of masters) {
        await execute('INSERT INTO messages (master_id, type, title, content) VALUES (?, 1, ?, ?)', [m.id, title, content]);
      }
    }
    res.json(success(null, '通知发送成功'));
  } catch (err) {
    next(err);
  }
});

// ============================================
// 权限管理
// ============================================

router.get('/roles', async (req, res, next) => {
  try {
    res.json(success({
      list: [
        { id: 1, name: '超级管理员', permissions: ['*'], description: '全部权限' },
        { id: 2, name: '运营', permissions: ['orders:view', 'masters:view', 'users:view', 'content:manage'], description: '订单/师傅/用户/内容管理' },
        { id: 3, name: '财务', permissions: ['finance:view', 'finance:audit', 'transactions:view'], description: '财务相关' },
        { id: 4, name: '客服', permissions: ['orders:view', 'complaints:handle', 'users:view'], description: '订单/投诉/用户' }
      ]
    }));
  } catch (err) {
    next(err);
  }
});

router.get('/admins', async (req, res, next) => {
  try {
    const admins = await query('SELECT id, username, real_name, role, status, last_login_at, created_at FROM admins ORDER BY created_at DESC');
    res.json(success({ list: admins }));
  } catch (err) {
    next(err);
  }
});

router.post('/admins', async (req, res, next) => {
  try {
    const { username, password, real_name, role } = req.body;
    const hash = await require('bcryptjs').hash(password, 10);
    const result = await query('INSERT INTO admins (username, password_hash, real_name, role) VALUES (?, ?, ?, ?)', [
      username, hash, real_name || '', role || 'operator'
    ]);
    res.json(success({ admin_id: result[0].insertId }));
  } catch (err) {
    next(err);
  }
});

router.put('/admins/:admin_id/status', async (req, res, next) => {
  try {
    const { status } = req.body;
    await execute('UPDATE admins SET status = ? WHERE id = ?', [status, req.params.admin_id]);
    res.json(success({ admin_id: req.params.admin_id, status }));
  } catch (err) {
    next(err);
  }
});

// ============================================
// 操作日志
// ============================================

router.get('/logs', async (req, res, next) => {
  try {
    const { admin_id, action, date_from, date_to, page = 1, page_size = 20 } = req.query;
    let where = 'WHERE 1=1';
    let params = [];

    if (admin_id) { where += ' AND admin_id = ?'; params.push(admin_id); }
    if (action) { where += ' AND action = ?'; params.push(action); }
    if (date_from) { where += ' AND DATE(created_at) >= ?'; params.push(date_from); }
    if (date_to) { where += ' AND DATE(created_at) <= ?'; params.push(date_to); }

    const result = await paginate(`
      SELECT al.*, a.username, a.real_name
      FROM admin_logs al
      LEFT JOIN admins a ON al.admin_id = a.id
      ${where} ORDER BY al.created_at DESC
    `, params, page, page_size);

    res.json(success(result));
  } catch (err) {
    next(err);
  }
});

// ============================================
// 系统设置
// ============================================

router.get('/settings', async (req, res, next) => {
  try {
    const settings = await query('SELECT \`key\`, value, description FROM settings');
    const result = {};
    settings.forEach(s => { result[s.key] = s.value; });
    res.json(success(result));
  } catch (err) {
    next(err);
  }
});

router.put('/settings', async (req, res, next) => {
  try {
    const updates = req.body;
    for (const [key, value] of Object.entries(updates)) {
      await execute('UPDATE settings SET value = ? WHERE \`key\` = ?', [String(value), key]);
    }
    res.json(success(null, '设置更新成功'));
  } catch (err) {
    next(err);
  }
});

// ============================================
// 数据导出
// ============================================

router.post('/export', async (req, res, next) => {
  try {
    const { type, date_from, date_to } = req.body;
    const taskId = `export_${Date.now()}`;

    // 简化：直接同步导出
    let data = [];
    let headers = [];

    if (type === 'orders') {
      headers = ['订单号', '状态', '服务', '金额', '创建时间'];
      data = await query(`
        SELECT order_no, status, service_name, actual_amount, created_at
        FROM orders WHERE DATE(created_at) BETWEEN ? AND ?
      `, [date_from, date_to]);
    } else if (type === 'users') {
      headers = ['ID', '手机号', '昵称', '订单数', '消费额'];
      data = await query('SELECT id, phone, nickname, total_orders, total_spent FROM users');
    } else if (type === 'masters') {
      headers = ['ID', '姓名', '等级', '接单数', '收入'];
      data = await query('SELECT id, name, level, total_orders, total_income FROM masters');
    }

    // 生成CSV
    const csv = [headers.join(','), ...data.map(row => Object.values(row).join(','))].join('\n');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename=${type}_export.csv`);
    res.send('\uFEFF' + csv);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
