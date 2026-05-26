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

    wx.cloud.callFunction({
      name: 'login',
      success: (res) => {
        const data = res.result && res.result.data
        if (!data) {
          return
        }

        this.globalData.user = data.user
        this.globalData.openid = data.openid
        wx.setStorageSync('user', data.user)
        wx.setStorageSync('openid', data.openid)
      },
      fail: (err) => {
        console.error('login failed', err)
      }
    })
  },

  getCurrentUser() {
    return this.globalData.user
  },

  globalData: {
    userInfo: null,
    familyId: null,
    user: null,
    openid: null
  }
})
