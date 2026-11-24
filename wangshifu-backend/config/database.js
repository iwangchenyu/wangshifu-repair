/**
 * 数据库连接配置
 * 使用mysql2/promise支持async/await
 */
require('dotenv').config();
const mysql = require('mysql2/promise');

const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT) || 3306,
  database: process.env.DB_NAME || 'wangshifu_repair',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  waitForConnections: true,
  connectionLimit: parseInt(process.env.DB_POOL_MAX) || 20,
  queueLimit: 0,
  charset: 'utf8mb4',
  timezone: '+08:00',
  dateStrings: true,
  enableKeepAlive: true,
  keepAliveInitialDelay: 10000
};

// 创建连接池
const pool = mysql.createPool(dbConfig);

/**
 * 获取数据库连接（用于事务）
 */
async function getConnection() {
  return await pool.getConnection();
}

/**
 * 执行查询
 * @param {string} sql - SQL语句
 * @param {Array} params - 参数数组
 */
async function query(sql, params = []) {
  try {
    const [rows] = await pool.execute(sql, params);
    return rows;
  } catch (err) {
    console.error('[DB Query Error]', sql, params, err.message);
    throw err;
  }
}

/**
 * 执行单行查询
 */
async function queryOne(sql, params = []) {
  const rows = await query(sql, params);
  return rows[0] || null;
}

/**
 * 执行插入并返回insertId
 */
async function insert(sql, params = []) {
  const [result] = await pool.execute(sql, params);
  return result.insertId;
}

/**
 * 执行更新/删除
 */
async function execute(sql, params = []) {
  const [result] = await pool.execute(sql, params);
  return result.affectedRows;
}

/**
 * 分页查询
 */
async function paginate(sql, params = [], page = 1, pageSize = 20) {
  const offset = (page - 1) * pageSize;
  const countSql = `SELECT COUNT(*) as total FROM (${sql}) as t`;
  
  const [countResult] = await pool.execute(countSql, params);
  const total = countResult[0].total;
  
  const dataSql = `${sql} LIMIT ? OFFSET ?`;
  const dataParams = [...params, pageSize, offset];
  const [rows] = await pool.execute(dataSql, dataParams);
  
  return {
    list: rows,
    total,
    page: parseInt(page),
    page_size: parseInt(pageSize),
    total_pages: Math.ceil(total / pageSize)
  };
}

/**
 * 事务封装
 */
async function transaction(callback) {
  const conn = await getConnection();
  try {
    await conn.beginTransaction();
    const result = await callback(conn);
    await conn.commit();
    return result;
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

/**
 * 测试数据库连接
 */
async function testConnection() {
  try {
    const [rows] = await pool.execute('SELECT 1 as connected');
    console.log('[DB] 数据库连接成功');
    return true;
  } catch (err) {
    console.error('[DB] 数据库连接失败:', err.message);
    return false;
  }
}

/**
 * 生成订单号
 */
function generateOrderNo() {
  const prefix = 'WSF';
  const date = new Date();
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  const seq = String(Math.floor(Math.random() * 900) + 100);
  return `${prefix}${y}${m}${d}${seq}`;
}

/**
 * 生成保修编号
 */
function generateWarrantyNo(orderId) {
  return `WSF-W-${orderId}`;
}

module.exports = {
  pool,
  getConnection,
  query,
  queryOne,
  insert,
  execute,
  paginate,
  transaction,
  testConnection,
  generateOrderNo,
  generateWarrantyNo
};
