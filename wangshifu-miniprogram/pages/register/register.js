// pages/register/register.js
const api = require('../../services/api');

Page({
  data: {
    phone: '',
    smsCode: '',
    password: '',
    confirmPassword: '',
    countdown: 0
  },

  onPhoneInput(e) {
    this.setData({ phone: e.detail.value });
  },

  onSmsCodeInput(e) {
    this.setData({ smsCode: e.detail.value });
  },

  onPasswordInput(e) {
    this.setData({ password: e.detail.value });
  },

  onConfirmPasswordInput(e) {
    this.setData({ confirmPassword: e.detail.value });
  },

  async onSendSms() {
    const { phone, countdown } = this.data;
    if (countdown > 0) return;

    if (!phone || phone.length !== 11) {
      wx.showToast({ title: '请输入正确的手机号', icon: 'none' });
      return;
    }

    try {
      await api.post('/auth/sms-code', { phone, type: 'register' });
      wx.showToast({ title: '验证码已发送', icon: 'success' });

      this.setData({ countdown: 60 });
      this.timer = setInterval(() => {
        const next = this.data.countdown - 1;
        if (next <= 0) {
          clearInterval(this.timer);
          this.setData({ countdown: 0 });
        } else {
          this.setData({ countdown: next });
        }
      }, 1000);
    } catch (err) {
      console.error('发送验证码失败:', err);
    }
  },

  async onRegister() {
    const { phone, smsCode, password, confirmPassword } = this.data;

    if (!phone || phone.length !== 11) {
      wx.showToast({ title: '请输入正确的手机号', icon: 'none' });
      return;
    }

    if (!smsCode || smsCode.length < 4) {
      wx.showToast({ title: '请输入短信验证码', icon: 'none' });
      return;
    }

    if (!password || password.length < 6) {
      wx.showToast({ title: '密码至少6位', icon: 'none' });
      return;
    }

    if (password !== confirmPassword) {
      wx.showToast({ title: '两次密码输入不一致', icon: 'none' });
      return;
    }

    wx.showLoading({ title: '注册中...' });

    try {
      const result = await api.post('/auth/register', { phone, password, sms_code: smsCode });

      wx.setStorageSync('token', result.token);
      wx.setStorageSync('userInfo', result.user_info);

      wx.showToast({ title: '注册成功', icon: 'success' });

      setTimeout(() => {
        wx.switchTab({ url: '/pages/index/index' });
      }, 1000);
    } catch (err) {
      console.error('注册失败:', err);
    } finally {
      wx.hideLoading();
    }
  },

  navigateToLogin() {
    wx.navigateBack();
  },

  onUnload() {
    if (this.timer) {
      clearInterval(this.timer);
    }
  }
});