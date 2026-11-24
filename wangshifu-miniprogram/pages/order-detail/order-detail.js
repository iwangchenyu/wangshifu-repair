// pages/order-detail/order-detail.js
const api = require('../../services/api');

Page({
  data: {
    orderId: '',
    order: {
      status: 'pending',
      status_text: '待接单',
      master: null,
      quote: null,
      payment: null,
      warranty: null,
      logs: [],
      actions: []
    },
    statusMap: {
      pending: { title: '待接单', desc: '订单已提交，等待师傅接单', icon: '⏳' },
      accepted: { title: '已接单', desc: '师傅已接单，准备上门服务', icon: '📋' },
      arrived: { title: '已上门', desc: '师傅已到达服务地点', icon: '🚪' },
      quoted: { title: '待确认报价', desc: '师傅已提交报价，请确认', icon: '💰' },
      confirmed: { title: '报价已确认', desc: '报价已确认，开始维修', icon: '✅' },
      working: { title: '维修中', desc: '师傅正在为您维修', icon: '🔧' },
      completed: { title: '已完成', desc: '服务已完成，欢迎评价', icon: '🎉' },
      cancelled: { title: '已取消', desc: '订单已取消', icon: '❌' },
      paid: { title: '已支付', desc: '支付完成，服务进行中', icon: '💳' }
    }
  },

  onLoad(options) {
    const id = options.id || '';
    this.setData({ orderId: id });
    if (id) {
      this.fetchOrderDetail(id);
    } else {
      wx.showToast({ title: '缺少订单ID', icon: 'none' });
    }
  },

  async fetchOrderDetail(id) {
    wx.showLoading({ title: '加载中...' });
    try {
      const data = await api.get(`/user/orders/${id}`);
      this.setData({ order: data });
    } catch (err) {
      console.error('获取订单详情失败:', err);
    } finally {
      wx.hideLoading();
    }
  },

  onCallMaster() {
    const phone = this.data.order.master?.phone;
    if (phone) {
      wx.makePhoneCall({ phoneNumber: phone });
    }
  },

  async onAction(e) {
    const action = e.currentTarget.dataset.action;
    const { orderId, order } = this.data;

    switch (action) {
      case 'cancel': {
        wx.showModal({
          title: '确认取消',
          content: '取消后订单将关闭，是否继续？',
          success: async (res) => {
            if (res.confirm) {
              try {
                await api.post(`/user/orders/${orderId}/cancel`);
                wx.showToast({ title: '已取消', icon: 'success' });
                this.fetchOrderDetail(orderId);
              } catch (err) {
                console.error('取消订单失败:', err);
              }
            }
          }
        });
        break;
      }
      case 'confirm_quote': {
        try {
          await api.post(`/user/orders/${orderId}/confirm-quote`);
          wx.showToast({ title: '报价已确认', icon: 'success' });
          this.fetchOrderDetail(orderId);
        } catch (err) {
          console.error('确认报价失败:', err);
        }
        break;
      }
      case 'pay': {
        wx.navigateTo({
          url: `/pages/payment/payment?order_id=${orderId}`
        });
        break;
      }
      case 'review': {
        wx.navigateTo({
          url: `/pages/review/review?order_id=${orderId}`
        });
        break;
      }
      case 'reorder': {
        wx.navigateTo({
          url: `/pages/booking/booking?service_id=${order.service_id}`
        });
        break;
      }
      default:
        wx.showToast({ title: '功能开发中', icon: 'none' });
    }
  }
});