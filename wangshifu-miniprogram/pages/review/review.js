// pages/review/review.js
const api = require('../../services/api');

Page({
  data: {
    orderId: null,
    order: null,
    score: 5,
    content: '',
    images: [],
    maxImages: 6,
    submitting: false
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
      if (order.status !== 80) {
        wx.showModal({
          title: '提示',
          content: '该订单当前状态不可评价',
          showCancel: false,
          success: () => wx.navigateBack()
        });
      }
    } catch (err) {
      wx.showToast({ title: '获取订单失败', icon: 'none' });
    }
  },

  onScoreChange(e) {
    const score = parseInt(e.currentTarget.dataset.score);
    this.setData({ score });
  },

  onContentInput(e) {
    this.setData({ content: e.detail.value });
  },

  chooseImage() {
    if (this.data.images.length >= this.data.maxImages) {
      wx.showToast({ title: '最多上传6张图片', icon: 'none' });
      return;
    }
    wx.chooseMedia({
      count: this.data.maxImages - this.data.images.length,
      mediaType: ['image'],
      success: (res) => {
        const newImages = res.tempFiles.map(f => f.tempFilePath);
        this.setData({ images: [...this.data.images, ...newImages] });
      }
    });
  },

  removeImage(e) {
    const index = e.currentTarget.dataset.index;
    const images = this.data.images.filter((_, i) => i !== index);
    this.setData({ images });
  },

  async submitReview() {
    const { score, content, images, orderId } = this.data;
    if (score === 0) {
      wx.showToast({ title: '请选择评分', icon: 'none' });
      return;
    }
    if (content.trim().length < 5) {
      wx.showToast({ title: '评价内容至少5个字', icon: 'none' });
      return;
    }
    this.setData({ submitting: true });
    try {
      await api.post(`/user/orders/${orderId}/review`, {
        score,
        content: content.trim(),
        images: images.length > 0 ? images : undefined
      });
      wx.showToast({ title: '评价成功', icon: 'success' });
      setTimeout(() => {
        wx.navigateBack();
      }, 1500);
    } catch (err) {
      wx.showToast({ title: err.message || '提交失败', icon: 'none' });
    } finally {
      this.setData({ submitting: false });
    }
  }
});
