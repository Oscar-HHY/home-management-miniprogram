App({
  onLaunch() {
    if (!wx.cloud) {
      console.error('wx.cloud is undefined')
      return
    }

    wx.cloud.init({
      env: 'cloud1-d0gxrjpul5ffd6b68',
      traceUser: true
    })
  },

  globalData: {
    userInfo: null,
    familyId: null
  }
})
