Component({
  data: {
    selected: 0,
    list: [
      {
        pagePath: '/pages/index/index',
        text: '首页'
      },
      {
        pagePath: '/pages/category/category',
        text: '分类'
      },
      {
        pagePath: '/pages/add/add',
        text: '添加'
      },
      {
        pagePath: '/pages/me/me',
        text: '我的'
      }
    ]
  },

  methods: {
    switchTab(e) {
      const { index, path } = e.currentTarget.dataset
      this.setData({ selected: index })
      wx.switchTab({
        url: path
      })
    }
  }
})
