// pages/services/services.js
const api = require('../../services/api');

Page({
  data: {
    categories: [],
    services: [],
    selectedCategory: 1,
    currentCategoryName: '水电维修',
    loading: false
  },

  onLoad(options) {
    if (options.category_id) {
      this.setData({ selectedCategory: parseInt(options.category_id) });
    }
    this.loadCategories();
    this.loadServices();
  },

  async loadCategories() {
    try {
      const homeData = await api.get('/user/home');
      const categories = homeData.categories || [];
      const selected = this.data.selectedCategory;
      const current = categories.find(c => c.id === selected);
      this.setData({
        categories,
        currentCategoryName: current ? current.name : '全部服务'
      });
    } catch (err) {
      console.error('加载分类失败:', err);
    }
  },

  async loadServices() {
    this.setData({ loading: true });
    try {
      const result = await api.get('/user/services', {
        category_id: this.data.selectedCategory
      });
      this.setData({ services: result || [] });
    } catch (err) {
      console.error('加载服务失败:', err);
    } finally {
      this.setData({ loading: false });
    }
  },

  selectCategory(e) {
    const id = parseInt(e.currentTarget.dataset.id);
    const category = this.data.categories.find(c => c.id === id);
    this.setData({
      selectedCategory: id,
      currentCategoryName: category ? category.name : ''
    });
    this.loadServices();
  },

  navigateToDetail(e) {
    const serviceId = e.currentTarget.dataset.id;
    wx.navigateTo({
      url: `/pages/order-create/order-create?service_id=${serviceId}&category_id=${this.data.selectedCategory}`
    });
  },

  quickOrder(e) {
    const serviceId = e.currentTarget.dataset.id;
    wx.navigateTo({
      url: `/pages/order-create/order-create?service_id=${serviceId}&category_id=${this.data.selectedCategory}`
    });
  },

  onSearchInput(e) {
    // 搜索功能待实现
    console.log('搜索:', e.detail.value);
  }
});
