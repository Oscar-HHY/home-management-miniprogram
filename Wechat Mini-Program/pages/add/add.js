Page({
  data: {
    entries: [
      {
        key: 'text',
        title: '文字快速添加',
        example: '试试：『下周三带妈做复查』',
        iconSrc: '/images/icon-pencil.svg'
      },
      {
        key: 'voice',
        title: '语音录入',
        example: '试试：『明天接孩子放学，记得带雨伞』',
        iconSrc: '/images/icon-mic.svg'
      },
      {
        key: 'image',
        title: '截图识别',
        example: '上传学校通知、缴费截图、体检报告',
        iconSrc: '/images/icon-camera.svg'
      }
    ]
  },

  onShow() {
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({ selected: 2 })
    }
  },

  onEntryTap(e) {
    const key = e.currentTarget.dataset.key
    if (key === 'text') {
      wx.navigateTo({
        url: '/pages/todo-text-add/todo-text-add'
      })
      return
    }

    wx.showToast({
      title: '阶段 5 接入',
      icon: 'none'
    })
  }
})
