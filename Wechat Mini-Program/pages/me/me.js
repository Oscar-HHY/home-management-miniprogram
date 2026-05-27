Page({
  data: {
    user: null,
    family: null,
    members: [],
    loading: true,
    showCreateModal: false,
    showJoinModal: false,
    createFamilyName: '',
    joinInviteCode: ''
  },

  onShow() {
    const app = getApp()
    const user = app.getCurrentUser ? app.getCurrentUser() : app.globalData.user
    this.setData({
      user: user || wx.getStorageSync('user') || null,
      loading: true
    })
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({ selected: 3 })
    }
    this.loadFamilyInfo()
  },

  loadFamilyInfo() {
    wx.cloud.callFunction({
      name: 'family',
      data: {
        action: 'info'
      },
      success: (res) => {
        const result = res.result || {}
        const data = result.data || {}
        const app = getApp()
        const user = app.globalData.user || this.data.user || {}
        const nextUser = {
          ...user,
          currentFamilyId: data.family ? data.family._id : null
        }

        app.globalData.user = nextUser
        wx.setStorageSync('user', nextUser)
        this.setData({
          user: nextUser,
          family: data.family || null,
          members: data.members || [],
          loading: false
        })
      },
      fail: (err) => {
        console.error('family info failed', err)
        this.setData({ loading: false })
      }
    })
  },

  onChooseAvatar(e) {
    const avatarUrl = e.detail.avatarUrl
    const openid = getApp().globalData.openid || wx.getStorageSync('openid')
    if (!avatarUrl || !openid) {
      return
    }

    wx.cloud.uploadFile({
      cloudPath: `avatars/${openid}.jpg`,
      filePath: avatarUrl,
      success: (uploadRes) => {
        this.updateAvatar(uploadRes.fileID)
      },
      fail: (err) => {
        console.error('upload avatar failed', err)
        wx.showToast({
          title: '上传失败',
          icon: 'none'
        })
      }
    })
  },

  updateAvatar(fileID) {
    wx.cloud.callFunction({
      name: 'family',
      data: {
        action: 'updateAvatar',
        avatarUrl: fileID
      },
      success: () => {
        const app = getApp()
        const user = {
          ...(this.data.user || {}),
          avatar: fileID
        }
        app.globalData.user = user
        wx.setStorageSync('user', user)
        this.setData({ user })
      },
      fail: (err) => {
        console.error('update avatar failed', err)
      }
    })
  },

  onNicknameInput(e) {
    const nickname = (e.detail.value || '').trim()
    wx.cloud.callFunction({
      name: 'family',
      data: {
        action: 'updateNickname',
        nickname
      },
      success: () => {
        const app = getApp()
        const user = {
          ...(this.data.user || {}),
          nickname
        }
        app.globalData.user = user
        wx.setStorageSync('user', user)
        this.setData({ user })
      },
      fail: (err) => {
        console.error('update nickname failed', err)
      }
    })
  },

  onCreateFamilyTap() {
    this.setData({ showCreateModal: true })
  },

  onCreateFamilyNameInput(e) {
    this.setData({ createFamilyName: e.detail.value })
  },

  onCancelCreate() {
    this.setData({
      showCreateModal: false,
      createFamilyName: ''
    })
  },

  onConfirmCreate() {
    const name = this.data.createFamilyName.trim()
    if (!name) {
      wx.showToast({
        title: '请输入家庭名称',
        icon: 'none'
      })
      return
    }

    wx.cloud.callFunction({
      name: 'family',
      data: {
        action: 'create',
        name
      },
      success: (res) => {
        const result = res.result || {}
        if (result.code !== 0) {
          wx.showToast({
            title: result.msg || '创建失败',
            icon: 'none'
          })
          return
        }

        this.setData({
          showCreateModal: false,
          createFamilyName: ''
        })
        this.loadFamilyInfo()
      },
      fail: (err) => {
        console.error('create family failed', err)
      }
    })
  },

  onJoinFamilyTap() {
    this.setData({ showJoinModal: true })
  },

  onJoinInviteCodeInput(e) {
    this.setData({ joinInviteCode: e.detail.value.toUpperCase() })
  },

  onCancelJoin() {
    this.setData({
      showJoinModal: false,
      joinInviteCode: ''
    })
  },

  onConfirmJoin() {
    const inviteCode = this.data.joinInviteCode.trim().toUpperCase()
    if (!inviteCode) {
      wx.showToast({
        title: '请输入邀请码',
        icon: 'none'
      })
      return
    }

    wx.cloud.callFunction({
      name: 'family',
      data: {
        action: 'join',
        inviteCode
      },
      success: (res) => {
        const result = res.result || {}
        if (result.code !== 0) {
          wx.showToast({
            title: result.msg || '加入失败',
            icon: 'none'
          })
          return
        }

        this.setData({
          showJoinModal: false,
          joinInviteCode: ''
        })
        this.loadFamilyInfo()
      },
      fail: (err) => {
        console.error('join family failed', err)
      }
    })
  },

  onLeaveFamily() {
    wx.showModal({
      title: '退出家庭',
      content: '确定要退出当前家庭吗？',
      success: (modalRes) => {
        if (!modalRes.confirm) {
          return
        }

        wx.cloud.callFunction({
          name: 'family',
          data: {
            action: 'leave'
          },
          success: () => {
            const app = getApp()
            const user = {
              ...(this.data.user || {}),
              currentFamilyId: null
            }
            app.globalData.user = user
            wx.setStorageSync('user', user)
            this.setData({
              user,
              family: null,
              members: []
            })
          },
          fail: (err) => {
            console.error('leave family failed', err)
          }
        })
      }
    })
  },

  onCopyInviteCode() {
    if (!this.data.family || !this.data.family.inviteCode) {
      return
    }

    wx.setClipboardData({
      data: this.data.family.inviteCode,
      success: () => {
        wx.showToast({
          title: '已复制',
          icon: 'success'
        })
      }
    })
  }
})
