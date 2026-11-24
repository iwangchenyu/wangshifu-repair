// pages/payment/payment.js
const api = require('../../services/api');

Page({
  data: {
    orderId: null,
    order: null,
    loading: false,
    paying: false
  },

  onLoad(options) {
    const orderId = options.order_id;
    if (!orderId) {
      wx.showToast({ title: '订单ID无效', icon: 'none' });
      wx.navigateBack();
      return;
    }
    this.setData({ orderId });
    this.loadOrder();
  },

  async loadOrder() {
    try {
      const order = await api.get(`/user/orders/${this.data.orderId}`);
      this.setData({ order });
    } catch (err) {
      wx.showToast({ title: '获取订单失败', icon: 'none' });
    }
  },

  async payDeposit() {
    if (this.data.paying) return;
    this.setData({ paying: true });
    try {
      // 调用统一下单
      const payRes = await api.post('/pay/unified-order', {
        order_id: this.data.orderId,
        amount: this.data.order?.deposit_amount || 30,
        description: `维修定金 - 订单${this.data.order?.order_no}`
      });

      if (!payRes.prepay_id) {
        // 微信配置未就绪，降级提示
        wx.showModal({
          title: '提示',
          content: '微信支付配置尚未完成，请在「微信公众平台 → 开发管理」中配置商户信息。当前为演示模式。',
          showCancel: false,
          success: () => {
            // 模拟支付成功
            wx.showToast({ title: '支付成功(演示)', icon: 'success' });
            setTimeout(() => {
              wx.redirectTo({ url: `/pages/order-detail/order-detail?order_id=${this.data.orderId}` });
            }, 1500);
          }
        });
        return;
      }

      // 调起微信支付
      await api.requestPayment({
        timeStamp: payRes.timeStamp,
        nonceStr: payRes.nonceStr,
        prepay_id: payRes.prepay_id,
        paySign: payRes.paySign
      });

      wx.showToast({ title: '支付成功', icon: 'success' });
      setTimeout(() => {
        wx.redirectTo({ url: `/pages/order-detail/order-detail?order_id=${this.data.orderId}` });
      }, 1500);
    } catch (err) {
      wx.showToast({ title: '支付失败或取消', icon: 'none' });
    } finally {
      this.setData({ paying: false });
    }
  },

  async payBalance() {
    if (this.data.paying) return;
    this.setData({ paying: true });
    try {
      const payRes = await api.post('/pay/unified-order', {
        order_id: this.data.orderId,
        amount: this.data.order?.actual_amount || this.data.order?.total_amount,
        description: `维修尾款 - 订单${this.data.order?.order_no}`
      });

      if (!payRes.prepay_id) {
        wx.showModal({
          title: '提示',
          content: '微信支付配置尚未完成。当前为演示模式。',
          showCancel: false,
          success: () => {
            wx.showToast({ title: '支付成功(演示)', icon: 'success' });
            setTimeout(() => {
              wx.redirectTo({ url: `/pages/order-detail/order-detail?order_id=${this.data.orderId}` });
            }, 1500);
          }
        });
        return;
      }

      await api.requestPayment({
        timeStamp: payRes.timeStamp,
        nonceStr: payRes.nonceStr,
        prepay_id: payRes.prepay_id,
        paySign: payRes.paySign
      });

      wx.showToast({ title: '支付成功', icon: 'success' });
      setTimeout(() => {
        wx.redirectTo({ url: `/pages/order-detail/order-detail?order_id=${this.data.orderId}` });
      }, 1500);
    } catch (err) {
      wx.showToast({ title: '支付失败或取消', icon: 'none' });
    } finally {
      this.setData({ paying: false });
    }
  },

  cancelOrder() {
    wx.showModal({
      title: '取消订单',
      content: '确定要取消该订单吗？定金将原路退回。',
      success: async (res) => {
        if (res.confirm) {
          try {
            await api.post(`/user/orders/${this.data.orderId}/cancel`);
            wx.showToast({ title: '已取消', icon: 'success' });
            setTimeout(() => {
              wx.switchTab({ url: '/pages/orders/orders' });
            }, 1000);
          } catch (err) {
            wx.showToast({ title: '取消失败', icon: 'none' });
          }
        }
      }
    });
  }
});
