// pages/master-dashboard/master-dashboard.js
const api = require('../../services/api');

Page({
  data: {
    master: {},
    todayStats: {},
    monthStats: {},
    nearbyOrders: [],
    loading: false
  },

  onLoad() {
    this.loadDashboard();
  },

  onShow() {
    this.loadDashboard();
  },

  onPullDownRefresh() {
    this.loadDashboard().finally(() => {
      wx.stopPullDownRefresh();
    });
  },

  async loadDashboard() {
    this.setData({ loading: true });
    try {
      const data = await api.get('/master/dashboard');
      this.setData({
        master: data.master || {},
        todayStats: data.today_stats || {},
        monthStats: data.month_stats || {},
        nearbyOrders: data.nearby_orders || []
      });
    } catch (err) {
      console.error('加载工作台失败:', err);
      // 如果认证失败会跳转到登录
    } finally {
      this.setData({ loading: false });
    }
  },

  toggleWorkStatus(e) {
    const isWorking = e.detail.value;
    const status = isWorking ? 0 : 3; // 0=空闲, 3=收工
    this.updateMasterStatus(status);
  },

  async updateMasterStatus(status) {
    try {
      await api.post('/master/work-status', { status });
      wx.showToast({ title: status === 0 ? '开始接单' : '已收工', icon: 'success' });
      this.loadDashboard();
    } catch (err) {
      console.error('更新状态失败:', err);
    }
  },

  navigateToOrders() {
    wx.navigateTo({ url: '/pages/master-orders/master-orders' });
  },

  navigateToPendingOrders() {
    wx.navigateTo({ url: '/pages/master-orders/master-orders?status=pending' });
  },

  navigateToIncome() {
    wx.showToast({ title: '收入统计功能开发中', icon: 'none' });
  },

  async updateLocation() {
    try {
      const loc = await api.getLocation();
      await api.post('/master/location', {
        lat: loc.latitude,
        lng: loc.longitude,
        type: 'today'
      });
      wx.showToast({ title: '位置更新成功', icon: 'success' });
    } catch (err) {
      wx.showToast({ title: '更新位置失败', icon: 'none' });
    }
  },

  updateWorkStatus() {
    wx.showActionSheet({
      itemList: ['空闲中', '干活中', '取货中', '已收工'],
      success: (res) => {
        this.updateMasterStatus(res.tapIndex);
      }
    });
  },

  viewOrderDetail(e) {
    const orderId = e.currentTarget.dataset.id;
    wx.navigateTo({ url: `/pages/master-order-detail/master-order-detail?order_id=${orderId}` });
  },

  switchToUser() {
    wx.switchTab({ url: '/pages/index/index' });
  }
});
