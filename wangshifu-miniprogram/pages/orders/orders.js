// pages/orders/orders.js
const api = require('../../services/api');
const app = getApp();

Page({
  data: {
    orders: [],
    status: 'all',
    page: 1,
    pageSize: 20,
    loading: false,
    hasMore: true
  },

  onLoad() {
    this.checkLogin();
    this.loadOrders();
  },

  onShow() {
    this.checkLogin();
    this.loadOrders();
  },

  onPullDownRefresh() {
    this.setData({ page: 1, orders: [] });
    this.loadOrders().finally(() => {
      wx.stopPullDownRefresh();
    });
  },

  onReachBottom() {
    if (this.data.hasMore && !this.data.loading) {
      this.setData({ page: this.data.page + 1 });
      this.loadOrders();
    }
  },

  checkLogin() {
    const token = wx.getStorageSync('token');
    if (!token) {
      wx.navigateTo({ url: '/pages/login/login' });
      return false;
    }
    return true;
  },

  async loadOrders() {
    if (!this.checkLogin()) return;
    
    this.setData({ loading: true });
    try {
      const result = await api.get('/user/orders', {
        status: this.data.status,
        page: this.data.page,
        page_size: this.data.pageSize
      });

      const newOrders = result.list || [];
      const currentOrders = this.data.page === 1 ? newOrders : [...this.data.orders, ...newOrders];

      this.setData({
        orders: currentOrders,
        hasMore: newOrders.length >= this.data.pageSize
      });
    } catch (err) {
      console.error('加载订单失败:', err);
    } finally {
      this.setData({ loading: false });
    }
  },

  switchTab(e) {
    const status = e.currentTarget.dataset.status;
    this.setData({ status, page: 1, orders: [] });
    this.loadOrders();
  },

  navigateToDetail(e) {
    const orderId = e.currentTarget.dataset.id;
    wx.navigateTo({ url: `/pages/order-detail/order-detail?order_id=${orderId}` });
  },

  async confirmQuote(e) {
    const orderId = e.currentTarget.dataset.id;
    wx.showModal({
      title: '确认报价',
      content: '确认同意师傅的报价吗？',
      success: async (res) => {
        if (res.confirm) {
          try {
            await api.post(`/user/orders/${orderId}/quote/confirm`, { action: 'confirm' });
            wx.showToast({ title: '已确认', icon: 'success' });
            this.loadOrders();
          } catch (err) {
            console.error('确认报价失败:', err);
          }
        }
      }
    });
  },

  acceptOrder(e) {
    const orderId = e.currentTarget.dataset.id;
    wx.navigateTo({ url: `/pages/order-detail/order-detail?order_id=${orderId}&action=accept` });
  },

  reviewOrder(e) {
    const orderId = e.currentTarget.dataset.id;
    wx.navigateTo({ url: `/pages/review/review?order_id=${orderId}` });
  },

  cancelOrder(e) {
    const orderId = e.currentTarget.dataset.id;
    wx.showModal({
      title: '取消订单',
      content: '确定要取消该订单吗？',
      success: async (res) => {
        if (res.confirm) {
          try {
            await api.post(`/user/orders/${orderId}/cancel`, { reason: '用户主动取消' });
            wx.showToast({ title: '已取消', icon: 'success' });
            this.loadOrders();
          } catch (err) {
            console.error('取消失败:', err);
          }
        }
      }
    });
  }
});
