// pages/masters/masters.js
const api = require('../../services/api');

Page({
  data: {
    masters: [],
    categories: [],
    sort: 'distance',
    categoryId: '',
    latitude: '',
    longitude: '',
    loading: true,
    page: 1,
    hasMore: true
  },

  onLoad() {
    this.loadCategories();
    this.getLocationAndLoad();
  },

  async getLocationAndLoad() {
    try {
      const loc = await api.getLocation();
      this.setData({
        latitude: loc.latitude,
        longitude: loc.longitude
      });
      this.fetchMasters();
    } catch (err) {
      console.error('获取位置失败:', err);
      wx.showToast({ title: '获取位置失败，请检查权限', icon: 'none' });
      this.setData({ loading: false });
    }
  },

  async loadCategories() {
    try {
      const categories = await api.get('/user/categories');
      this.setData({ categories: categories || [] });
    } catch (err) {
      console.error('获取品类失败:', err);
    }
  },

  async fetchMasters() {
    const { latitude, longitude, sort, categoryId, page } = this.data;
    if (!latitude || !longitude) return;

    this.setData({ loading: true });

    try {
      const params = {
        lat: latitude,
        lng: longitude,
        radius: 5,
        sort,
        page,
        page_size: 20
      };
      if (categoryId) {
        params.category_id = categoryId;
      }

      const data = await api.get('/user/masters/nearby', params);
      const list = data.list || [];

      this.setData({
        masters: page === 1 ? list : this.data.masters.concat(list),
        hasMore: list.length === 20,
        loading: false
      });
    } catch (err) {
      console.error('获取师傅列表失败:', err);
      this.setData({ loading: false });
    }
  },

  onSortChange(e) {
    const sort = e.currentTarget.dataset.sort;
    if (sort === this.data.sort) return;
    this.setData({ sort, page: 1, hasMore: true });
    this.fetchMasters();
  },

  onCategoryChange(e) {
    const id = e.currentTarget.dataset.id;
    const categoryId = id === this.data.categoryId ? '' : id;
    this.setData({ categoryId, page: 1, hasMore: true });
    this.fetchMasters();
  },

  onMasterTap(e) {
    const id = e.currentTarget.dataset.id;
    wx.navigateTo({ url: `/pages/master-detail/master-detail?id=${id}` });
  },

  onBookTap(e) {
    const id = e.currentTarget.dataset.id;
    wx.navigateTo({ url: `/pages/booking/booking?master_id=${id}` });
  },

  onReachBottom() {
    if (this.data.loading || !this.data.hasMore) return;
    this.setData({ page: this.data.page + 1 });
    this.fetchMasters();
  },

  onPullDownRefresh() {
    this.setData({ page: 1, hasMore: true });
    this.fetchMasters().finally(() => {
      wx.stopPullDownRefresh();
    });
  }
});