/**
 * Mock数据种子脚本
 * 生成测试用户、师傅、订单、评价等数据用于开发调试
 * 用法: npm run seed
 */
require('dotenv').config();
const bcrypt = require('bcryptjs');
const { pool, query, execute } = require('../config/database');

// ============================================
// 辅助函数
// ============================================

function random(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randomFloat(min, max, decimals = 2) {
  return parseFloat((Math.random() * (max - min) + min).toFixed(decimals));
}

function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function generatePhone(prefix = '138') {
  return prefix + String(random(10000000, 99999999));
}

function generateOrderNo(index) {
  const date = new Date();
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  const seq = String(index).padStart(3, '0');
  return `WSF${y}${m}${d}${seq}`;
}

// 西安雁塔区附近坐标
const XIAN_CENTER = { lat: 34.2647, lng: 108.9398 };

function randomCoord() {
  // 随机偏移 0-5km
  const offsetLat = (Math.random() - 0.5) * 0.1;
  const offsetLng = (Math.random() - 0.5) * 0.1;
  return {
    lat: parseFloat((XIAN_CENTER.lat + offsetLat).toFixed(6)),
    lng: parseFloat((XIAN_CENTER.lng + offsetLng).toFixed(6))
  };
}

// ============================================
// 清除旧数据
// ============================================

async function clearData() {
  console.log('[Seed] 清除旧测试数据...');
  const tables = [
    'order_logs', 'quotes', 'warranties', 'complaints', 'appeals',
    'transactions', 'messages', 'master_parts', 'user_coupons',
    'orders', 'master_skills', 'schedules', 'leaves',
    'addresses', 'users', 'masters', 'admins'
  ];
  for (const table of tables) {
    try {
      await execute(`DELETE FROM ${table} WHERE 1=1`);
      if (table !== 'order_logs') {
        await execute(`ALTER TABLE ${table} AUTO_INCREMENT = 1`);
      }
    } catch (e) {
      console.warn(`[Seed] 清除 ${table} 失败:`, e.message);
    }
  }
  console.log('[Seed] 清除完成');
}

// ============================================
// 生成用户
// ============================================

async function seedUsers() {
  console.log('[Seed] 生成测试用户...');
  const count = 20;
  const passwordHash = await bcrypt.hash('123456', 10);

  for (let i = 1; i <= count; i++) {
    const phone = generatePhone(i % 2 === 0 ? '138' : '139');
    const totalOrders = random(0, 10);
    const totalSpent = randomFloat(0, 2000);
    const creditScore = random(80, 100);

    await execute(
      'INSERT INTO users (phone, password_hash, nickname, avatar, gender, total_orders, total_spent, credit_score) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [phone, passwordHash, `用户${i}`, `https://cdn.wangshifu.com/avatar/user_${i}.jpg`, i % 3 === 0 ? 2 : 1, totalOrders, totalSpent, creditScore]
    );
  }

  // 创建一个固定测试账号
  await execute(
    'INSERT INTO users (phone, password_hash, nickname, total_orders, total_spent, credit_score) VALUES (?, ?, ?, ?, ?, ?)',
    ['13800138000', passwordHash, '王测试', 5, 750.00, 95]
  );

  console.log(`[Seed] 用户生成完成: ${count + 1}个`);
}

// ============================================
// 生成师傅
// ============================================

async function seedMasters() {
  console.log('[Seed] 生成测试师傅...');
  const count = 15;
  const passwordHash = await bcrypt.hash('123456', 10);

  const names = ['张', '李', '王', '刘', '陈', '杨', '赵', '黄', '周', '吴', '徐', '孙', '马', '朱', '胡'];
  const skills = [
    { category_id: 1, items: ['水龙头维修', '水管更换', '电路检修', '开关插座安装'] },
    { category_id: 2, items: ['马桶疏通', '下水道疏通', '地漏疏通'] },
    { category_id: 3, items: ['马桶安装', '花洒维修', '浴室柜安装'] },
    { category_id: 4, items: ['卫生间防水', '厨房防水', '漏水检测'] },
    { category_id: 5, items: ['门窗维修', '门锁更换', '合页更换'] },
    { category_id: 6, items: ['墙面修补', '瓷砖维修', '地板维修'] },
    { category_id: 7, items: ['吊顶维修', '石膏板修补'] },
    { category_id: 8, items: ['家具组装', '柜门维修'] },
    { category_id: 9, items: ['灯具安装', '热水器安装', '油烟机安装'] }
  ];

  for (let i = 1; i <= count; i++) {
    const name = names[i - 1] + '师傅';
    const phone = generatePhone('150');
    const level = i <= 3 ? 4 : i <= 6 ? 3 : i <= 10 ? 2 : 1;
    const status = i <= 12 ? 1 : 0; // 2个待审核
    const isWorking = i <= 10 ? 1 : 0;
    const totalOrders = random(50, 500);
    const totalIncome = randomFloat(5000, 50000);
    const balance = randomFloat(500, 5000);
    const rating = randomFloat(4.5, 5.0, 1);
    const coord = randomCoord();
    const commissionRate = level === 4 ? 0.10 : level === 3 ? 0.12 : level === 2 ? 0.13 : 0.15;

    const masterId = (await query(
      'INSERT INTO masters (phone, password_hash, real_name, name, avatar, level, status, rating, total_orders, monthly_orders, total_income, balance, commission_rate, home_address, home_lat, home_lng, today_lat, today_lng, service_area, is_working, verified_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [phone, passwordHash, name, name, `https://cdn.wangshifu.com/avatar/master_${i}.jpg`, level, status, rating, totalOrders, random(10, 100), totalIncome, balance, commissionRate, `雁塔区${i}号街道`, coord.lat, coord.lng, isWorking ? coord.lat : null, isWorking ? coord.lng : null, 5, isWorking, status === 1 ? new Date(Date.now() - random(100, 1000) * 86400000) : null]
    ))[0].insertId;

    // 师傅技能
    const numSkills = random(2, 4);
    const selectedSkills = [];
    while (selectedSkills.length < numSkills) {
      const skill = pick(skills);
      if (!selectedSkills.includes(skill.category_id)) {
        selectedSkills.push(skill.category_id);
        for (const item of skill.items) {
          await execute('INSERT INTO master_skills (master_id, category_id, skill_name, is_verified) VALUES (?, ?, ?, ?)', [
            masterId, skill.category_id, item, 1
          ]);
        }
      }
    }

    // 排班
    for (let d = 1; d <= 7; d++) {
      await execute('INSERT INTO schedules (master_id, day_of_week, is_working) VALUES (?, ?, ?)', [
        masterId, d, d === 7 ? 0 : 1
      ]);
    }
  }

  console.log(`[Seed] 师傅生成完成: ${count}个`);
}

// ============================================
// 生成服务子项目
// ============================================

async function seedServices() {
  console.log('[Seed] 生成服务子项目...');

  const services = [
    // 水电维修
    [1, '水龙头漏水维修', '更换阀芯/密封圈/整体更换', 80.00],
    [1, '水管破裂维修', 'PPR/铜管/铁管焊接修补', 120.00],
    [1, '电路跳闸检修', '检测短路/漏电/过载原因', 100.00],
    [1, '开关插座安装', '单控/双控/多控开关', 50.00],
    [1, '灯具安装维修', '吸顶灯/吊灯/筒灯', 60.00],
    // 管道疏通
    [2, '马桶疏通', '机械/高压疏通', 100.00],
    [2, '下水道疏通', '厨房/卫生间下水道', 80.00],
    [2, '地漏疏通', '更换地漏/疏通', 60.00],
    // 卫浴洁具
    [3, '马桶安装维修', '安装/拆卸/维修', 150.00],
    [3, '花洒维修更换', '淋浴花洒/龙头', 100.00],
    [3, '浴室柜安装', '挂墙式/落地式', 120.00],
    // 防水补漏
    [4, '卫生间防水', '免砸砖/重做防水', 500.00],
    [4, '厨房防水', '台面/地面防水', 300.00],
    // 门窗维修
    [5, '门窗维修', '门窗开关不畅/密封', 80.00],
    [5, '门锁更换', '球形锁/执手锁/智能锁', 100.00],
    // 墙面地面
    [6, '墙面修补', '裂缝/掉皮/发霉修补', 200.00],
    [6, '瓷砖维修', '空鼓/脱落/更换', 150.00],
    // 吊顶维修
    [7, '吊顶维修', '石膏板/铝扣板维修', 180.00],
    // 家具维修
    [8, '家具组装', '柜类/床类/桌椅', 100.00],
    [8, '柜门维修', '合页/滑轨/拉手更换', 60.00],
    // 安装服务
    [9, '灯具安装', '各类灯具安装', 50.00],
    [9, '热水器安装', '电热水器/燃气热水器', 200.00],
    [9, '油烟机安装', '中式/欧式/侧吸式', 150.00]
  ];

  for (let i = 0; i < services.length; i++) {
    const [catId, name, desc, price] = services[i];
    await execute('INSERT INTO services (category_id, name, `desc`, base_price, sort_order) VALUES (?, ?, ?, ?, ?)', [
      catId, name, desc, price, i + 1
    ]);
  }

  console.log(`[Seed] 服务子项目生成完成: ${services.length}个`);
}

// ============================================
// 生成地址簿
// ============================================

async function seedAddresses() {
  console.log('[Seed] 生成地址簿...');
  const users = await query('SELECT id FROM users');
  const addresses = [
    '雁塔区科技路38号阳光小区3栋502',
    '雁塔区丈八北路18号万象国际2栋1201',
    '碑林区南大街66号长安小区5栋301',
    '新城区东大街88号金花国际1栋1502',
    '未央区凤城五路168号雅荷花园6栋702'
  ];

  for (const user of users.slice(0, 10)) {
    const addr = pick(addresses);
    const coord = randomCoord();
    await execute('INSERT INTO addresses (user_id, contact_name, contact_phone, address, lat, lng, is_default, tag) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', [
      user.id, `联系人${user.id}`, generatePhone('137'), addr, coord.lat, coord.lng, 1, '家'
    ]);
  }

  console.log(`[Seed] 地址簿生成完成: ${Math.min(users.length, 10)}个`);
}

// ============================================
// 生成订单
// ============================================

async function seedOrders() {
  console.log('[Seed] 生成测试订单...');
  const users = await query('SELECT id FROM users');
  const masters = await query('SELECT id, status, rating, today_lat, today_lng FROM masters WHERE status = 1');
  const services = await query('SELECT id, category_id, name FROM services');
  const addresses = await query('SELECT * FROM addresses');

  const orderCount = 50;
  const statuses = [10, 20, 30, 40, 50, 60, 70, 80, 90, 100];
  const statusWeights = [8, 5, 3, 2, 2, 3, 2, 10, 2, 1]; // 权重：已完成最多

  function weightedStatus() {
    const total = statusWeights.reduce((a, b) => a + b, 0);
    let r = random(1, total);
    for (let i = 0; i < statuses.length; i++) {
      r -= statusWeights[i];
      if (r <= 0) return statuses[i];
    }
    return 80;
  }

  for (let i = 1; i <= orderCount; i++) {
    const user = pick(users);
    const service = pick(services);
    const master = pick(masters);
    const addr = pick(addresses) || { address: '雁塔区科技路38号', lat: XIAN_CENTER.lat, lng: XIAN_CENTER.lng };
    const status = weightedStatus();
    const deposit = 30.00;
    const totalAmount = randomFloat(80, 500);
    const labor = randomFloat(50, totalAmount - 30);
    const material = totalAmount - labor - deposit;
    const commission = totalAmount * 0.10;
    const masterIncome = totalAmount - commission;

    const orderNo = generateOrderNo(i);
    const createdAt = new Date(Date.now() - random(0, 30) * 86400000);

    const orderId = (await query(
      'INSERT INTO orders (order_no, user_id, master_id, category_id, service_id, service_name, status, address, lat, lng, contact_name, contact_phone, appointment_date, appointment_time, problem_desc, deposit_amount, labor_amount, material_amount, total_amount, actual_amount, platform_commission, master_income, review_status, review_score, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [
        orderNo, user.id, master.id, service.category_id, service.id, service.name, status,
        addr.address, addr.lat, addr.lng, '王先生', generatePhone('136'),
        new Date(createdAt.getTime() + 86400000).toISOString().split('T')[0],
        pick(['08:00-10:00', '10:00-12:00', '14:00-16:00', '16:00-18:00', '18:00-20:00']),
        pick(['漏水严重', '开关失灵', '管道堵塞', '需要安装', '墙面开裂']),
        deposit, labor, material, totalAmount,
        status >= 80 ? totalAmount : deposit,
        status >= 80 ? commission : 0,
        status >= 80 ? masterIncome : 0,
        status === 80 ? 1 : 0,
        status === 80 ? random(4, 5) : 0,
        createdAt
      ]
    ))[0].insertId;

    // 订单日志
    const actions = [
      { status: 10, action: '创建订单', actor: 1 },
      { status: 20, action: '师傅接单', actor: 2 },
      { status: 30, action: '师傅签到', actor: 2 },
      { status: 40, action: '到达待报价', actor: 2 },
      { status: 50, action: '提交报价', actor: 2 },
      { status: 60, action: '确认报价-施工', actor: 1 },
      { status: 70, action: '完工提交', actor: 2 },
      { status: 80, action: '验收通过', actor: 1 }
    ];

    for (const a of actions) {
      if (a.status <= status && status < 90) {
        await execute('INSERT INTO order_logs (order_id, action, actor_type, actor_id, old_status, new_status, remark) VALUES (?, ?, ?, ?, ?, ?, ?)', [
          orderId, a.action, a.actor, a.actor === 1 ? user.id : master.id,
          a.status === 10 ? null : actions[actions.indexOf(a) - 1]?.status || 10,
          a.status, ''
        ]);
      }
    }

    if (status === 90 || status === 100) {
      await execute('INSERT INTO order_logs (order_id, action, actor_type, actor_id, old_status, new_status, remark) VALUES (?, ?, ?, ?, ?, ?, ?)', [
        orderId, status === 90 ? '取消订单' : '退款', 1, user.id, 10, status, '用户取消'
      ]);
    }

    // 保修卡（已完成订单）
    if (status === 80) {
      const warrantyEnd = new Date(createdAt.getTime() + 90 * 86400000);
      await execute('INSERT INTO warranties (order_id, warranty_no, master_id, user_id, service_parts, start_date, end_date) VALUES (?, ?, ?, ?, ?, ?, ?)', [
        orderId, `WSF-W-${orderId}`, master.id, user.id, service.name,
        createdAt.toISOString().split('T')[0], warrantyEnd.toISOString().split('T')[0]
      ]);
      await execute('UPDATE orders SET warranty_status = 1, warranty_end = ? WHERE id = ?', [warrantyEnd, orderId]);
    }

    // 评价（已完成且review_status=1）
    if (status === 80) {
      await execute('UPDATE orders SET review_content = ?, review_images = ? WHERE id = ?', [
        pick(['维修很专业', '师傅准时到达', '价格合理', '服务态度好', '修得很彻底']),
        '[]', orderId
      ]);
    }

    // 财务流水
    if (status === 80) {
      await execute('INSERT INTO transactions (order_id, type, amount, platform_income, master_income, user_id, master_id, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', [
        orderId, 1, totalAmount, commission, masterIncome, user.id, master.id, 1
      ]);
    }
  }

  console.log(`[Seed] 订单生成完成: ${orderCount}个`);
}

// ============================================
// 生成配件
// ============================================

async function seedParts() {
  console.log('[Seed] 生成配件数据...');
  const parts = [
    [1, '陶瓷阀芯', '35mm', 30.00, '九牧'],
    [1, '密封圈', '通用型', 10.00, '潜水艇'],
    [1, 'PPR水管', 'DN20', 25.00, '伟星'],
    [2, '疏通弹簧', '3米', 15.00, '疏通王'],
    [3, '马桶密封圈', '通用型', 20.00, '潜水艇'],
    [5, '门锁体', '通用型', 45.00, '名门'],
    [6, '补墙膏', '1kg', 35.00, '立邦'],
    [9, '膨胀螺丝', 'M8', 5.00, '通用']
  ];

  for (const [catId, name, spec, price, supplier] of parts) {
    await execute('INSERT INTO parts (name, category_id, spec, unit_price, supplier) VALUES (?, ?, ?, ?, ?)', [
      name, catId || null, spec, price, supplier
    ]);
  }

  // 给师傅分配库存
  const masters = await query('SELECT id FROM masters WHERE status = 1');
  const partsList = await query('SELECT id FROM parts');
  for (const master of masters) {
    const numParts = random(2, 5);
    const selected = [];
    while (selected.length < numParts) {
      const p = pick(partsList);
      if (!selected.includes(p.id)) {
        selected.push(p.id);
        await execute('INSERT INTO master_parts (master_id, part_id, quantity, min_alert) VALUES (?, ?, ?, ?)', [
          master.id, p.id, random(5, 50), random(3, 10)
        ]);
      }
    }
  }

  console.log(`[Seed] 配件生成完成: ${parts.length}种`);
}

// ============================================
// 生成优惠券
// ============================================

async function seedCoupons() {
  console.log('[Seed] 生成优惠券...');
  const coupons = [
    ['新用户立减20', 'NEWUSER20', 1, 50, 20, 100, '2026-09-01', '2026-12-31'],
    ['满100减30', 'MAN10030', 1, 100, 30, 200, '2026-09-01', '2026-10-31'],
    ['国庆特惠9折', 'GUOQING90', 2, 0, 0, 0.9, 500, '2026-09-28', '2026-10-08'],
    ['免上门费', 'FREE30', 3, 0, 30, 0, 50, '2026-09-01', '2026-12-31']
  ];

  for (const [name, code, type, min, discount, rate, count, start, end] of coupons) {
    await execute('INSERT INTO coupons (name, code, type, min_amount, discount_amount, discount_rate, total_count, start_date, end_date) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)', [
      name, code, type, min, discount, rate, count, start, end
    ]);
  }

  console.log(`[Seed] 优惠券生成完成: ${coupons.length}张`);
}

// ============================================
// 生成投诉
// ============================================

async function seedComplaints() {
  console.log('[Seed] 生成投诉数据...');
  const orders = await query('SELECT id, user_id, master_id FROM orders WHERE status = 80 LIMIT 3');

  for (const order of orders) {
    await execute('INSERT INTO complaints (code, order_id, user_id, master_id, type, content) VALUES (?, ?, ?, ?, ?, ?)', [
      `TS${Date.now()}${order.id}`, order.id, order.user_id, order.master_id,
      pick(['服务态度差', '维修效果不佳', '乱收费', '未按时到达']),
      '用户投诉内容描述...'
    ]);
  }

  console.log(`[Seed] 投诉生成完成: ${orders.length}条`);
}

// ============================================
// 生成消息
// ============================================

async function seedMessages() {
  console.log('[Seed] 生成消息通知...');
  const users = await query('SELECT id FROM users LIMIT 5');

  for (const user of users) {
    await execute('INSERT INTO messages (user_id, type, title, content) VALUES (?, ?, ?, ?)', [
      user.id, 1, '欢迎加入王师傅维修', '感谢您使用王师傅维修平台，祝您生活愉快！'
    ]);
    await execute('INSERT INTO messages (user_id, type, title, content) VALUES (?, ?, ?, ?)', [
      user.id, 2, '订单状态更新', '您的订单已被师傅接单，请保持电话畅通。'
    ]);
  }

  console.log(`[Seed] 消息生成完成: ${users.length * 2}条`);
}

// ============================================
// 主函数
// ============================================

async function seed() {
  console.log('============================================');
  console.log('  王师傅维修平台 - Mock数据种子');
  console.log('============================================');

  try {
    await clearData();
    await seedUsers();
    await seedMasters();
    await seedServices();
    await seedAddresses();
    await seedOrders();
    await seedParts();
    await seedCoupons();
    await seedComplaints();
    await seedMessages();

    console.log('============================================');
    console.log('  Mock数据生成全部完成！');
    console.log('  测试账号:');
    console.log('    用户: 13800138000 / 123456');
    console.log('    师傅: 登录后使用师傅端');
    console.log('    后台: admin / admin123');
    console.log('============================================');
  } catch (err) {
    console.error('[Seed] 生成失败:', err);
    process.exit(1);
  } finally {
    pool.end();
  }
}

seed();
