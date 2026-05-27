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
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({ selected: 0 })
    }
  },

  goToMe() {
    wx.switchTab({
      url: '/pages/me/me'
    })
  }
})
