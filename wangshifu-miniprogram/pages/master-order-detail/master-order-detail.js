// pages/master-order-detail/master-order-detail.js
const api = require('../../services/api');

Page({
  data: {
    orderId: null,
    order: {},
    action: '',
    quote: {
      labor: '',
      material: '',
      description: ''
    },
    loading: false
  },

  onLoad(options) {
    this.setData({
      orderId: options.order_id,
      action: options.action || ''
    });
    this.loadOrderDetail();
  },

  async loadOrderDetail() {
    this.setData({ loading: true });
    try {
      const orders = await api.get('/master/orders');
      const order = orders.list.find(o => o.id == this.data.orderId);
      if (order) {
        this.setData({ order });
      }
    } catch (err) {
      console.error('加载订单详情失败:', err);
    } finally {
      this.setData({ loading: false });
    }
  },

  async acceptOrder() {
    try {
      await api.post(`/master/orders/${this.data.orderId}/accept`);
      wx.showToast({ title: '接单成功', icon: 'success' });
      setTimeout(() => wx.navigateBack(), 1000);
    } catch (err) {
      console.error('接单失败:', err);
    }
  },

  rejectOrder() {
    wx.showModal({
      title: '拒绝接单',
      content: '确定要拒绝此订单吗？',
      success: async (res) => {
        if (res.confirm) {
          try {
            await api.post(`/master/orders/${this.data.orderId}/reject`, { reason: '时间冲突' });
            wx.showToast({ title: '已拒绝', icon: 'success' });
            setTimeout(() => wx.navigateBack(), 1000);
          } catch (err) {
            console.error('拒绝失败:', err);
          }
        }
      }
    });
  },

  async checkIn() {
    try {
      const loc = await api.getLocation();
      await api.post(`/master/orders/${this.data.orderId}/checkin`, {
        lat: loc.latitude,
        lng: loc.longitude
      });
      wx.showToast({ title: '签到成功', icon: 'success' });
      this.loadOrderDetail();
    } catch (err) {
      wx.showToast({ title: '签到失败', icon: 'none' });
    }
  },

  onLaborInput(e) {
    this.setData({ 'quote.labor': e.detail.value });
  },

  onMaterialInput(e) {
    this.setData({ 'quote.material': e.detail.value });
  },

  onDescInput(e) {
    this.setData({ 'quote.description': e.detail.value });
  },

  async submitQuote() {
    const { labor, material, description } = this.data.quote;
    if (!labor || !material) {
      wx.showToast({ title: '请输入人工费和配件费', icon: 'none' });
      return;
    }

    const laborAmount = parseFloat(labor);
    const materialAmount = parseFloat(material);
    const total = laborAmount + materialAmount;

    try {
      await api.post(`/master/orders/${this.data.orderId}/quote`, {
        labor_amount: laborAmount,
        material_amount: materialAmount,
        total_amount: total,
        description: description || ''
      });
      wx.showToast({ title: '报价提交成功', icon: 'success' });
      setTimeout(() => wx.navigateBack(), 1000);
    } catch (err) {
      console.error('报价失败:', err);
    }
  },

  async completeOrder() {
    wx.showModal({
      title: '确认完工',
      content: '确认该订单已经完工了吗？',
      success: async (res) => {
        if (res.confirm) {
          try {
            await api.post(`/master/orders/${this.data.orderId}/complete`);
            wx.showToast({ title: '完工提交成功', icon: 'success' });
            this.loadOrderDetail();
          } catch (err) {
            console.error('完工失败:', err);
          }
        }
      }
    });
  }
});
