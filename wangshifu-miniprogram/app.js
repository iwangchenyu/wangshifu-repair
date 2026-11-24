//app.js
App({
  onLaunch: function () {
    // 检查登录状态
    const token = wx.getStorageSync('token');
    if (token) {
      // 验证token有效性（简化）
      this.globalData.isLogin = true;
    }

    // 获取系统信息
    wx.getSystemInfo({
      success: (res) => {
        this.globalData.systemInfo = res;
      }
    });
  },

  globalData: {
    isLogin: false,
    userInfo: null,
    systemInfo: null,
    apiBase: 'https://xiu.iwangshifu.com/api/v1'
  }
});
