const { categories } = require('../../utils/categories')

Page({
  data: {
    categories: categories.map((item) => ({
      ...item,
      totalCount: 0,
      pendingCount: 0,
      completedCount: 0
    }))
  },

  onShow() {
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({ selected: 1 })
    }
    this.loadCounts()
  },

  loadCounts() {
    wx.cloud.callFunction({
      name: 'todos',
      data: {
        action: 'list',
        filters: {}
      },
      success: (res) => {
        const result = res.result || {}
        if (result.code !== 0) {
          return
        }

        const counts = {}
        categories.forEach((item) => {
          counts[item.key] = {
            totalCount: 0,
            pendingCount: 0,
            completedCount: 0
          }
        })

        const todoList = result.data || []
        todoList.forEach((todo) => {
          if (!counts[todo.category]) {
            return
          }
          counts[todo.category].totalCount += 1
          if (todo.status === 'completed') {
            counts[todo.category].completedCount += 1
          } else {
            counts[todo.category].pendingCount += 1
          }
        })

        this.setData({
          categories: categories.map((item) => ({
            ...item,
            ...counts[item.key]
          }))
        })
      }
    })
  },

  onCategoryTap(e) {
    const key = e.currentTarget.dataset.key
    if (!key) {
      return
    }
    wx.navigateTo({
      url: `/pages/category-detail/category-detail?key=${key}`
    })
  }
})
