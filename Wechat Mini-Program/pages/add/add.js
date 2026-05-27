Page({
  onShow() {
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({ selected: 2 })
    }
  },

  onTextAdd() {
    wx.showToast({
      title: 'V1 暂未实现',
      icon: 'none'
    })
  },

  onVoiceAdd() {
    wx.showToast({
      title: 'V1 暂未实现',
      icon: 'none'
    })
  },

  onImageAdd() {
    wx.showToast({
      title: 'V1 暂未实现',
      icon: 'none'
    })
  }
})
