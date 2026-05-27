const { categories, byKey } = require('../../utils/categories')

function getDateKey(offset = 0) {
  const date = new Date()
  date.setDate(date.getDate() + offset)
  return date.toISOString().slice(0, 10)
}

Page({
  data: {
    text: '',
    quickDate: '',
    categoryKey: 'parents',
    categoryLabel: byKey.parents.label,
    canSubmit: false,
    loading: false
  },

  onLoad(options) {
    const categoryKey = options.categoryKey || options.key
    if (byKey[categoryKey]) {
      this.setData({
        categoryKey,
        categoryLabel: byKey[categoryKey].label
      })
    }
  },

  onTextInput(e) {
    const text = e.detail.value || ''
    this.setData({
      text,
      canSubmit: !!text.trim()
    })
  },

  onPickQuickDate(e) {
    this.setData({
      quickDate: e.currentTarget.dataset.key || ''
    })
  },

  onPickCategory() {
    wx.showActionSheet({
      itemList: categories.map((item) => item.label),
      success: (res) => {
        const item = categories[res.tapIndex]
        if (!item) {
          return
        }
        this.setData({
          categoryKey: item.key,
          categoryLabel: item.label
        })
      }
    })
  },

  onSubmit() {
    const text = this.data.text.trim()
    if (!text || this.data.loading) {
      wx.showToast({
        title: '请输入待办内容',
        icon: 'none'
      })
      return
    }

    let dueDate = ''
    if (this.data.quickDate === 'today') {
      dueDate = getDateKey()
    } else if (this.data.quickDate === 'tomorrow') {
      dueDate = getDateKey(1)
    } else if (this.data.quickDate === 'nextWeek') {
      dueDate = getDateKey(7)
    }

    this.setData({ loading: true })
    wx.cloud.callFunction({
      name: 'todos',
      data: {
        action: 'create',
        todo: {
          title: text,
          category: this.data.categoryKey,
          dueDate,
          source: 'text'
        }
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

        wx.redirectTo({
          url: `/pages/todo-detail/todo-detail?id=${result.data._id}`
        })
      },
      fail: () => {
        wx.showToast({
          title: '创建失败',
          icon: 'none'
        })
      },
      complete: () => {
        this.setData({ loading: false })
      }
    })
  }
})
