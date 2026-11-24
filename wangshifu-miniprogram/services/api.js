/**
 * API服务层
 * 统一处理请求、认证、错误处理
 */
// 小程序不支持相对路径，必须使用已在后台配置的合法域名。
// 正式站证书修复后，将此处切换为 https://xiu.iwangshifu.com/api/v1
const API_BASE = 'https://xiu.laoshifu.cn/api/v1';

/**
 * 获取存储的Token
 */
function getToken() {
  return wx.getStorageSync('token') || '';
}

/**
 * 统一请求封装
 */
function request(options) {
  return new Promise((resolve, reject) => {
    const token = getToken();
    const header = {
      'Content-Type': 'application/json',
      ...options.header
    };
    
    if (token) {
      header['Authorization'] = `Bearer ${token}`;
    }

    wx.request({
      url: `${API_BASE}${options.url}`,
      method: options.method || 'GET',
      data: options.data || {},
      header,
      timeout: 30000,
      success: (res) => {
        if (res.statusCode >= 200 && res.statusCode < 300) {
          const data = res.data;
          if (data.code === 0) {
            resolve(data.data);
          } else {
            // 业务错误
            wx.showToast({
              title: data.message || '请求失败',
              icon: 'none'
            });
            reject(data);
          }
        } else if (res.statusCode === 401) {
          // Token过期，清除登录态
          wx.removeStorageSync('token');
          wx.removeStorageSync('userInfo');
          wx.showToast({
            title: '登录已过期，请重新登录',
            icon: 'none'
          });
          // 跳转到登录页
          setTimeout(() => {
            wx.navigateTo({ url: '/pages/login/login' });
          }, 1500);
          reject(res);
        } else {
          wx.showToast({
            title: `服务器错误 (${res.statusCode})`,
            icon: 'none'
          });
          reject(res);
        }
      },
      fail: (err) => {
        wx.showToast({
          title: '网络请求失败',
          icon: 'none'
        });
        reject(err);
      }
    });
  });
}

/**
 * GET请求
 */
function get(url, params = {}) {
  // 构建查询字符串
  const queryString = Object.keys(params)
    .filter(key => params[key] !== undefined && params[key] !== null)
    .map(key => `${encodeURIComponent(key)}=${encodeURIComponent(params[key])}`)
    .join('&');
  
  const fullUrl = queryString ? `${url}?${queryString}` : url;
  return request({ url: fullUrl, method: 'GET' });
}

/**
 * POST请求
 */
function post(url, data = {}) {
  return request({ url, method: 'POST', data });
}

/**
 * PUT请求
 */
function put(url, data = {}) {
  return request({ url, method: 'PUT', data });
}

/**
 * DELETE请求
 */
function del(url, data = {}) {
  return request({ url, method: 'DELETE', data });
}

/**
 * 上传文件
 */
function upload(url, filePath, name = 'file') {
  return new Promise((resolve, reject) => {
    const token = getToken();
    wx.uploadFile({
      url: `${API_BASE}${url}`,
      filePath,
      name,
      header: token ? { 'Authorization': `Bearer ${token}` } : {},
      success: (res) => {
        try {
          const data = JSON.parse(res.data);
          if (data.code === 0) {
            resolve(data.data);
          } else {
            wx.showToast({ title: data.message || '上传失败', icon: 'none' });
            reject(data);
          }
        } catch (e) {
          reject(e);
        }
      },
      fail: reject
    });
  });
}

/**
 * 微信支付
 */
function requestPayment(payInfo) {
  return new Promise((resolve, reject) => {
    wx.requestPayment({
      timeStamp: payInfo.timeStamp || String(Date.now()),
      nonceStr: payInfo.nonceStr || '',
      package: payInfo.prepay_id || '',
      signType: 'RSA',
      paySign: payInfo.paySign || '',
      success: resolve,
      fail: (err) => {
        wx.showToast({ title: '支付失败', icon: 'none' });
        reject(err);
      }
    });
  });
}

/**
 * 获取地理位置
 */
function getLocation() {
  return new Promise((resolve, reject) => {
    wx.getLocation({
      type: 'gcj02',
      success: resolve,
      fail: (err) => {
        wx.showToast({ title: '获取位置失败', icon: 'none' });
        reject(err);
      }
    });
  });
}

module.exports = {
  API_BASE,
  getToken,
  request,
  get,
  post,
  put,
  del,
  upload,
  requestPayment,
  getLocation
};
