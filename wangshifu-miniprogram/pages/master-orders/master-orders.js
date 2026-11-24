// pages/master-orders/master-orders.js
const api = require('../../services/api');

Page({
  data: {
    orders: [],
    status: 'all',
    page: 1,
    pageSize: 20,
    loading: false,
    hasMore: true
  },

  onLoad(options) {
    if (options.status) {
      this.setData({ status: options.status });
    }
    this.loadOrders();
  },

  onShow() {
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

  async loadOrders() {
    this.setData({ loading: true });
    try {
      const result = await api.get('/master/orders', {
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

  viewDetail(e) {
    const orderId = e.currentTarget.dataset.id;
    wx.navigateTo({ url: `/pages/master-order-detail/master-order-detail?order_id=${orderId}` });
  },

  async acceptOrder(e) {
    const orderId = e.currentTarget.dataset.id;
    try {
      await api.post(`/master/orders/${orderId}/accept`);
      wx.showToast({ title: '接单成功', icon: 'success' });
      this.loadOrders();
    } catch (err) {
      console.error('接单失败:', err);
    }
  },

  rejectOrder(e) {
    const orderId = e.currentTarget.dataset.id;
    wx.showModal({
      title: '拒绝接单',
      content: '确定要拒绝此订单吗？',
      success: async (res) => {
        if (res.confirm) {
          try {
            await api.post(`/master/orders/${orderId}/reject`, { reason: '时间冲突' });
            wx.showToast({ title: '已拒绝', icon: 'success' });
            this.loadOrders();
          } catch (err) {
            console.error('拒绝失败:', err);
          }
        }
      }
    });
  },

  submitQuote(e) {
    const orderId = e.currentTarget.dataset.id;
    wx.navigateTo({ url: `/pages/master-order-detail/master-order-detail?order_id=${orderId}&action=quote` });
  },

  completeOrder(e) {
    const orderId = e.currentTarget.dataset.id;
    wx.showModal({
      title: '确认完工',
      content: '确认该订单已经完工了吗？',
      success: async (res) => {
        if (res.confirm) {
          try {
            await api.post(`/master/orders/${orderId}/complete`);
            wx.showToast({ title: '完工提交成功', icon: 'success' });
            this.loadOrders();
          } catch (err) {
            console.error('完工失败:', err);
          }
        }
      }
    });
  }
});
