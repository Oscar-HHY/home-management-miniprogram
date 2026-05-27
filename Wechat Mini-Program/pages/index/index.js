const { byKey } = require('../../utils/categories')

function getDateKey(offset = 0) {
  const date = new Date()
  date.setDate(date.getDate() + offset)
  return date.toISOString().slice(0, 10)
}

Page({
  data: {
    user: null,
    family: null,
    todayTodos: [],
    upcomingTodos: [],
    stats: {
      todayCount: 0,
      upcomingCount: 0,
      overdueCount: 0,
      completedThisWeek: 0
    },
    hasFamily: false,
    greeting: '',
    categoriesMap: byKey
  },

  onShow() {
    const app = getApp()
    const user = app.globalData.user || wx.getStorageSync('user') || {}
    const hasFamily = !!user.currentFamilyId
    const hour = new Date().getHours()
    let greeting = '晚上好'
    if (hour < 12) {
      greeting = '早上好'
    } else if (hour < 14) {
      greeting = '中午好'
    } else if (hour < 19) {
      greeting = '下午好'
    }

    this.setData({
      user,
      family: user.currentFamilyId ? { _id: user.currentFamilyId } : null,
      hasFamily,
      greeting
    })

    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({ selected: 0 })
    }

    if (hasFamily) {
      this.loadHomeData()
    }
  },

  loadHomeData() {
    const today = getDateKey()
    const tomorrow = getDateKey(1)
    const next3Days = getDateKey(3)

    wx.cloud.callFunction({
      name: 'todos',
      data: {
        action: 'todayStats'
      },
      success: (res) => {
        const result = res.result || {}
        if (result.code === 0) {
          this.setData({
            stats: {
              todayCount: 0,
              upcomingCount: 0,
              overdueCount: 0,
              completedThisWeek: 0,
              ...(result.data || {})
            }
          })
        }
      }
    })

    wx.cloud.callFunction({
      name: 'todos',
      data: {
        action: 'list',
        filters: {
          dueDateFrom: today,
          dueDateTo: today,
          status: 'pending'
        }
      },
      success: (res) => {
        const result = res.result || {}
        if (result.code === 0) {
          this.setData({
            todayTodos: result.data || []
          })
        }
      }
    })

    wx.cloud.callFunction({
      name: 'todos',
      data: {
        action: 'list',
        filters: {
          dueDateFrom: tomorrow,
          dueDateTo: next3Days,
          status: 'pending'
        }
      },
      success: (res) => {
        const result = res.result || {}
        if (result.code === 0) {
          this.setData({
            upcomingTodos: (result.data || []).slice(0, 3)
          })
        }
      }
    })
  },

  onTodoTap(e) {
    const id = e.currentTarget.dataset.id
    if (!id) {
      return
    }
    wx.navigateTo({
      url: `/pages/todo-detail/todo-detail?id=${id}`
    })
  },

  onToggleComplete(e) {
    const id = e.currentTarget.dataset.id
    if (!id) {
      return
    }
    wx.cloud.callFunction({
      name: 'todos',
      data: {
        action: 'toggleComplete',
        _id: id
      },
      success: () => {
        this.loadHomeData()
      }
    })
  },

  onViewToday() {
    wx.navigateTo({
      url: '/pages/category-detail/category-detail?filter=today'
    })
  },

  goToMe() {
    wx.switchTab({
      url: '/pages/me/me'
    })
  }
})
