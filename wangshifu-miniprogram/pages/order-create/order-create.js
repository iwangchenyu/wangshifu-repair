// pages/order-create/order-create.js
const api = require('../../services/api');
const app = getApp();

Page({
  data: {
    serviceId: null,
    categoryId: null,
    serviceName: '',
    addresses: [],
    selectedAddress: null,
    appointmentDate: '',
    appointmentTime: '',
    timeSlotIndex: 0,
    timeSlots: ['08:00-10:00', '10:00-12:00', '12:00-14:00', '14:00-16:00', '16:00-18:00', '18:00-20:00'],
    problemDesc: '',
    selectedMaster: null,
    today: '',
    loading: false
  },

  onLoad(options) {
    // 设置今天日期
    const today = new Date();
    const dateStr = today.toISOString().split('T')[0];
    
    this.setData({
      serviceId: options.service_id || null,
      categoryId: options.category_id || null,
      serviceName: options.service_name || '',
      appointmentDate: dateStr,
      today: dateStr
    });

    this.loadAddresses();
    this.loadServiceName();
  },

  async loadAddresses() {
    try {
      const result = await api.get('/user/addresses');
      const addresses = result.list || [];
      const defaultAddr = addresses.find(a => a.is_default === 1);
      this.setData({
        addresses,
        selectedAddress: defaultAddr || addresses[0] || null
      });
    } catch (err) {
      console.error('加载地址失败:', err);
    }
  },

  async loadServiceName() {
    if (this.data.serviceId && !this.data.serviceName) {
      try {
        const service = await api.get(`/user/services/${this.data.serviceId}`);
        this.setData({ serviceName: service.name });
      } catch (err) {
        console.error('加载服务详情失败:', err);
      }
    }
  },

  onDateChange(e) {
    this.setData({ appointmentDate: e.detail.value });
  },

  onTimeChange(e) {
    this.setData({ timeSlotIndex: e.detail.value });
  },

  onProblemInput(e) {
    this.setData({ problemDesc: e.detail.value });
  },

  selectAddress() {
    // 简化：使用地址列表第一个
    if (this.data.addresses.length > 0) {
      wx.showActionSheet({
        itemList: this.data.addresses.map(a => a.address),
        success: (res) => {
          this.setData({ selectedAddress: this.data.addresses[res.tapIndex] });
        }
      });
    } else {
      wx.showToast({ title: '请先添加地址', icon: 'none' });
    }
  },

  selectMaster() {
    wx.navigateTo({
      url: `/pages/masters/masters?lat=${this.data.selectedAddress?.lat || 34.2647}&lng=${this.data.selectedAddress?.lng || 108.9398}&select=true`
    });
  },

  async submitOrder() {
    const { serviceId, categoryId, selectedAddress, appointmentDate, timeSlots, timeSlotIndex, problemDesc, selectedMaster, serviceName } = this.data;

    if (!selectedAddress) {
      wx.showToast({ title: '请选择服务地址', icon: 'none' });
      return;
    }

    if (!serviceName && !serviceId) {
      wx.showToast({ title: '请选择服务', icon: 'none' });
      return;
    }

    wx.showLoading({ title: '提交中...' });

    try {
      const result = await api.post('/user/orders', {
        service_id: serviceId ? parseInt(serviceId) : null,
        service_name: serviceName,
        category_id: categoryId ? parseInt(categoryId) : 1,
        address_id: selectedAddress.id,
        address: selectedAddress.address,
        lat: selectedAddress.lat,
        lng: selectedAddress.lng,
        contact_name: selectedAddress.contact_name,
        contact_phone: selectedAddress.contact_phone,
        appointment_date: appointmentDate,
        appointment_time: timeSlots[timeSlotIndex],
        problem_desc: problemDesc,
        master_id: selectedMaster ? selectedMaster.id : null
      });

      wx.showToast({ title: '下单成功', icon: 'success' });

      // 跳转到支付页
      setTimeout(() => {
        wx.redirectTo({
          url: `/pages/payment/payment?order_id=${result.order_id}`
        });
      }, 1000);
    } catch (err) {
      console.error('下单失败:', err);
      wx.showToast({ title: err.message || '下单失败', icon: 'none' });
    } finally {
      wx.hideLoading();
    }
  }
});
