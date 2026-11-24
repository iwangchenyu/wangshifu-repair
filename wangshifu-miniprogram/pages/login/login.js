// pages/login/login.js
const api = require('../../services/api');
const app = getApp();

Page({
  data: {
    phone: '',
    password: ''
  },

  onPhoneInput(e) {
    this.setData({ phone: e.detail.value });
  },

  onPasswordInput(e) {
    this.setData({ password: e.detail.value });
  },

  async onLogin() {
    const { phone, password } = this.data;

    if (!phone || phone.length !== 11) {
      wx.showToast({ title: '请输入正确的手机号', icon: 'none' });
      return;
    }

    if (!password || password.length < 6) {
      wx.showToast({ title: '密码至少6位', icon: 'none' });
      return;
    }

    wx.showLoading({ title: '登录中...' });

    try {
      const result = await api.post('/auth/login', { phone, password });

      // 保存Token
      wx.setStorageSync('token', result.token);
      wx.setStorageSync('userInfo', result.user_info);

      app.globalData.isLogin = true;

      wx.showToast({ title: '登录成功', icon: 'success' });

      setTimeout(() => {
        wx.switchTab({ url: '/pages/index/index' });
      }, 1000);
    } catch (err) {
      console.error('登录失败:', err);
    } finally {
      wx.hideLoading();
    }
  },

  navigateToRegister() {
    wx.navigateTo({ url: '/pages/register/register' });
  }
});
