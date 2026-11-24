// pages/service-detail/service-detail.js
const api = require('../../services/api');

Page({
  data: {
    serviceId: '',
    service: {
      process: [],
      faq: []
    },
    loading: true
  },

  onLoad(options) {
    const id = options.id || '';
    this.setData({ serviceId: id });
    if (id) {
      this.fetchServiceDetail(id);
    } else {
      wx.showToast({ title: '缺少服务ID', icon: 'none' });
      this.setData({ loading: false });
    }
  },

  async fetchServiceDetail(id) {
    wx.showLoading({ title: '加载中...' });
    try {
      const data = await api.get(`/user/services/${id}`);
      // 初始化FAQ展开状态
      if (data.faq) {
        data.faq = data.faq.map(item => ({ ...item, open: false }));
      }
      this.setData({
        service: data,
        loading: false
      });
    } catch (err) {
      console.error('获取服务详情失败:', err);
      this.setData({ loading: false });
    } finally {
      wx.hideLoading();
    }
  },

  toggleFaq(e) {
    const index = e.currentTarget.dataset.index;
    const faq = this.data.service.faq;
    faq[index].open = !faq[index].open;
    this.setData({ 'service.faq': faq });
  },

  onBook() {
    const { serviceId } = this.data;
    wx.navigateTo({
      url: `/pages/booking/booking?service_id=${serviceId}`
    });
  }
});