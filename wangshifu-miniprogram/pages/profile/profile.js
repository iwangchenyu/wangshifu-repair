// pages/profile/profile.js
const api = require('../../services/api');
const app = getApp();

Page({
  data: {
    userInfo: {},
    loading: false
  },

  onLoad() {
    this.loadUserInfo();
  },

  onShow() {
    this.loadUserInfo();
  },

  async loadUserInfo() {
    const cached = wx.getStorageSync('userInfo');
    if (cached) {
      this.setData({ userInfo: cached });
    }

    try {
      const userInfo = await api.get('/user/profile');
      this.setData({ userInfo });
      wx.setStorageSync('userInfo', userInfo);
    } catch (err) {
      console.error('获取用户信息失败:', err);
      // 如果未登录，token过期会跳转
    }
  },

  editProfile() {
    wx.showToast({ title: '编辑资料功能开发中', icon: 'none' });
  },

  navigateToOrders() {
    wx.switchTab({ url: '/pages/orders/orders' });
  },

  navigateToAddresses() {
    wx.navigateTo({ url: '/pages/addresses/addresses' });
  },

  navigateToCoupons() {
    wx.navigateTo({ url: '/pages/coupons/coupons' });
  },

  navigateToWarranty() {
    wx.showToast({ title: '保修记录功能开发中', icon: 'none' });
  },

  contactService() {
    wx.makePhoneCall({
      phoneNumber: '029-8888-XXXX',
      fail: () => wx.showToast({ title: '拨打失败', icon: 'none' })
    });
  },

  showAbout() {
    wx.showModal({
      title: '关于王师傅维修',
      content: '西安王师傅装修工程有限公司\n专业家庭维修服务平台\n服务城市：西安',
      showCancel: false
    });
  },

  switchToMaster() {
    wx.navigateTo({ url: '/pages/master-dashboard/master-dashboard' });
  },

  logout() {
    wx.showModal({
      title: '确认退出',
      content: '确定要退出登录吗？',
      success: (res) => {
        if (res.confirm) {
          wx.removeStorageSync('token');
          wx.removeStorageSync('userInfo');
          app.globalData.isLogin = false;
          wx.showToast({ title: '已退出', icon: 'success' });
          setTimeout(() => {
            wx.reLaunch({ url: '/pages/login/login' });
          }, 1000);
        }
      }
    });
  }
});
