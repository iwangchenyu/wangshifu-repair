/**
 * 辅助工具函数
 */

/**
 * Haversine公式计算两点距离（公里）
 */
function haversineDistance(lat1, lng1, lat2, lng2) {
  const R = 6371; // 地球半径(km)
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a = Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function toRad(deg) {
  return deg * (Math.PI / 180);
}

/**
 * 格式化距离
 */
function formatDistance(km) {
  if (km < 1) {
    return `${Math.round(km * 1000)}m`;
  }
  return `${km.toFixed(1)}km`;
}

/**
 * 计算预计到达时间（ETA）
 * 假设平均速度30km/h在城市
 */
function calculateETA(distanceKm) {
  // 平均速度30km/h + 5分钟起步时间
  const minutes = Math.round(distanceKm * 2) + 5;
  return minutes;
}

/**
 * 脱敏手机号
 */
function maskPhone(phone) {
  if (!phone || phone.length < 7) return phone;
  return phone.replace(/(\d{3})\d{4}(\d{4})/, '$1****$2');
}

/**
 * 格式化日期时间
 */
function formatDateTime(date) {
  if (!date) return '';
  const d = new Date(date);
  return d.toISOString().replace('T', ' ').substring(0, 19);
}

/**
 * 获取状态文本
 */
function getOrderStatusText(status) {
  const map = {
    10: '待接单',
    20: '已接单',
    30: '已签到',
    40: '待报价',
    50: '已报价',
    60: '施工中',
    70: '待验收',
    80: '已完成',
    90: '已取消',
    100: '已退款'
  };
  return map[status] || '未知';
}

/**
 * 获取师傅等级名称
 */
function getMasterLevelName(level) {
  const map = { 1: '认证师傅', 2: '铜牌师傅', 3: '银牌师傅', 4: '金牌师傅' };
  return map[level] || '未知';
}

/**
 * 生成唯一编号
 */
function generateUniqueCode(prefix, length = 8) {
  const timestamp = Date.now().toString(36).toUpperCase();
  const random = Math.random().toString(36).substring(2, 2 + length).toUpperCase();
  return `${prefix}-${timestamp}${random}`;
}

/**
 * 生成UUID
 */
function generateUUID() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
}

/**
 * 安全脱敏身份证号
 */
function maskIdCard(idCard) {
  if (!idCard || idCard.length < 8) return idCard;
  return idCard.substring(0, 4) + '****' + idCard.substring(idCard.length - 4);
}

module.exports = {
  haversineDistance,
  formatDistance,
  calculateETA,
  maskPhone,
  formatDateTime,
  getOrderStatusText,
  getMasterLevelName,
  generateUniqueCode,
  generateUUID,
  maskIdCard
};
