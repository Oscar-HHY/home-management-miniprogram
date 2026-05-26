Page({
  data: {
    todayTodos: [],
    upcomingTodos: [],
    stats: {},
    hasFamily: false
  },

  onLoad() {
  },

  onShow() {
    const app = getApp()
    const user = app.globalData.user || wx.getStorageSync('user') || {}
    this.setData({
      hasFamily: !!user.currentFamilyId
    })
  },

  goToMe() {
    wx.switchTab({
      url: '/pages/me/me'
    })
  }
})
