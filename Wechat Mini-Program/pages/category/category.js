Page({
  data: {
    categories: [
      {
        key: 'parents',
        label: '父母健康'
      },
      {
        key: 'children',
        label: '孩子教育'
      },
      {
        key: 'bills',
        label: '缴费保险'
      },
      {
        key: 'docs',
        label: '证件资料'
      },
      {
        key: 'maintenance',
        label: '家庭维修'
      }
    ]
  },

  onShow() {
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({ selected: 1 })
    }
  }
})
