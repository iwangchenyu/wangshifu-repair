// pages/addresses/addresses.js
const api = require('../../services/api');

Page({
  data: {
    addresses: [],
    loading: false,
    showForm: false,
    editingId: null,
    formData: {
      contact_name: '',
      contact_phone: '',
      address: '',
      tag: '家',
      is_default: false
    },
    tagOptions: ['家', '公司', '学校', '其他']
  },

  onLoad() {
    this.loadAddresses();
  },

  onShow() {
    this.loadAddresses();
  },

  async loadAddresses() {
    this.setData({ loading: true });
    try {
      const result = await api.get('/user/addresses');
      this.setData({ addresses: result || [], loading: false });
    } catch (err) {
      this.setData({ loading: false });
      wx.showToast({ title: '获取地址失败', icon: 'none' });
    }
  },

  toggleForm() {
    this.setData({
      showForm: !this.data.showForm,
      editingId: null,
      formData: { contact_name: '', contact_phone: '', address: '', tag: '家', is_default: false }
    });
  },

  onFormInput(e) {
    const { field } = e.currentTarget.dataset;
    this.setData({ [`formData.${field}`]: e.detail.value });
  },

  onTagSelect(e) {
    const tag = e.currentTarget.dataset.tag;
    this.setData({ 'formData.tag': tag });
  },

  onDefaultChange(e) {
    this.setData({ 'formData.is_default': e.detail.value });
  },

  editAddress(e) {
    const id = e.currentTarget.dataset.id;
    const addr = this.data.addresses.find(a => a.id === id);
    if (!addr) return;
    this.setData({
      showForm: true,
      editingId: id,
      formData: {
        contact_name: addr.contact_name,
        contact_phone: addr.contact_phone,
        address: addr.address,
        tag: addr.tag || '家',
        is_default: addr.is_default === 1
      }
    });
  },

  async saveAddress() {
    const { formData, editingId } = this.data;
    if (!formData.contact_name || !formData.contact_phone || !formData.address) {
      wx.showToast({ title: '请填写完整信息', icon: 'none' });
      return;
    }
    if (!/^1[3-9]\d{9}$/.test(formData.contact_phone)) {
      wx.showToast({ title: '手机号格式不正确', icon: 'none' });
      return;
    }
    wx.showLoading({ title: '保存中...' });
    try {
      const payload = { ...formData, is_default: formData.is_default ? 1 : 0 };
      if (editingId) {
        await api.put(`/user/addresses/${editingId}`, payload);
      } else {
        await api.post('/user/addresses', payload);
      }
      wx.showToast({ title: '保存成功', icon: 'success' });
      this.setData({ showForm: false, editingId: null });
      this.loadAddresses();
    } catch (err) {
      wx.showToast({ title: err.message || '保存失败', icon: 'none' });
    } finally {
      wx.hideLoading();
    }
  },

  async deleteAddress(e) {
    const id = e.currentTarget.dataset.id;
    wx.showModal({
      title: '确认删除',
      content: '确定删除这个地址吗？',
      success: async (res) => {
        if (res.confirm) {
          try {
            await api.del(`/user/addresses/${id}`);
            wx.showToast({ title: '已删除', icon: 'success' });
            this.loadAddresses();
          } catch (err) {
            wx.showToast({ title: '删除失败', icon: 'none' });
          }
        }
      }
    });
  },

  async setDefault(e) {
    const id = e.currentTarget.dataset.id;
    try {
      await api.post(`/user/addresses/${id}/default`);
      this.loadAddresses();
    } catch (err) {
      wx.showToast({ title: '设置失败', icon: 'none' });
    }
  }
});
