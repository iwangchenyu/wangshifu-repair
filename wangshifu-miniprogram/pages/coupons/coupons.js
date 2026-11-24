// pages/coupons/coupons.js
const api = require('../../services/api');

Page({
  data: {
    userCoupons: [],
    availableCoupons: [],
    activeTab: 1,
    loading: false
  },

  onLoad() {
    this.loadData();
  },

  onShow() {
    this.loadData();
  },

  async loadData() {
    this.setData({ loading: true });
    try {
      const [userRes, availRes] = await Promise.all([
        api.get('/user/coupons', { status: this.data.activeTab }),
        api.get('/common/coupons').catch(() => null)
      ]);
      this.setData({
        userCoupons: userRes || [],
        availableCoupons: availRes || [],
        loading: false
      });
    } catch (err) {
      this.setData({ loading: false });
    }
  },

  switchTab(e) {
    const tab = parseInt(e.currentTarget.dataset.tab);
    this.setData({ activeTab: tab });
    this.loadData();
  },

  async claimCoupon(e) {
    const id = e.currentTarget.dataset.id;
    wx.showLoading({ title: '领取中...' });
    try {
      await api.post(`/user/coupons/${id}/claim`);
      wx.showToast({ title: '领取成功', icon: 'success' });
      this.setData({ activeTab: 1 });
      this.loadData();
    } catch (err) {
      wx.showToast({ title: err.message || '领取失败', icon: 'none' });
    } finally {
      wx.hideLoading();
    }
  },

  formatDate(dateStr) {
    if (!dateStr) return '';
    return dateStr.split('T')[0].replace(/-/g, '.');
  }
});
