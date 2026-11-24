// pages/index/index.js
const api = require('../../services/api');
const app = getApp();

Page({
  data: {
    banners: [
      { id: 1, image: 'https://cdn.wangshifu.com/banner1.jpg', link: '/activity/1' }
    ],
    categories: [],
    hotServices: [],
    nearbyMasters: [],
    couponsAvailable: 0,
    location: null,
    loading: false
  },

  onLoad() {
    this.loadHomeData();
  },

  onShow() {
    // 每次显示刷新数据
    this.loadHomeData();
  },

  onPullDownRefresh() {
    this.loadHomeData().finally(() => {
      wx.stopPullDownRefresh();
    });
  },

  async loadHomeData() {
    this.setData({ loading: true });
    try {
      // 获取地理位置
      let lat = 34.2647;
      let lng = 108.9398;
      try {
        const loc = await api.getLocation();
        lat = loc.latitude;
        lng = loc.longitude;
        this.setData({ location: { lat, lng } });
      } catch (e) {
        console.log('获取位置失败，使用默认坐标');
      }

      // 加载首页数据
      const homeData = await api.get('/user/home', { lat, lng, radius: 5 });
      
      this.setData({
        categories: homeData.categories || [],
        hotServices: homeData.hot_services || [],
        nearbyMasters: homeData.nearby_masters || [],
        couponsAvailable: homeData.coupons_available || 0
      });
    } catch (err) {
      console.error('加载首页数据失败:', err);
      wx.showToast({ title: '加载失败', icon: 'none' });
    } finally {
      this.setData({ loading: false });
    }
  },

  // 导航到服务列表
  navigateToServices() {
    wx.navigateTo({ url: '/pages/services/services' });
  },

  // 导航到服务详情
  navigateToServiceDetail(e) {
    const categoryId = e.currentTarget.dataset.id;
    wx.navigateTo({ url: `/pages/services/services?category_id=${categoryId}` });
  },

  // 导航到师傅列表
  navigateToMasters() {
    const { location } = this.data;
    const params = location ? `?lat=${location.lat}&lng=${location.lng}` : '';
    wx.navigateTo({ url: `/pages/masters/masters${params}` });
  },

  // 导航到师傅详情
  navigateToMasterDetail(e) {
    const masterId = e.currentTarget.dataset.id;
    wx.navigateTo({ url: `/pages/masters/masters?master_id=${masterId}` });
  },

  // 搜索
  navigateToSearch() {
    wx.showToast({ title: '搜索功能开发中', icon: 'none' });
  },

  // 优惠券
  navigateToCoupons() {
    wx.showToast({ title: '优惠券功能开发中', icon: 'none' });
  }
});
