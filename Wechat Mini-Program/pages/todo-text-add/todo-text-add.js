const { categories, byKey } = require('../../utils/categories')

const quickDatePrefixes = {
  today: '今天',
  tomorrow: '明天',
  nextWeek: '下周'
}

function getFallbackParsed(text) {
  return {
    title: text.slice(0, 20),
    category: 'parents',
    dueDate: '',
    location: '',
    notes: '',
    peopleHint: ''
  }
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

    const quickDatePrefix = quickDatePrefixes[this.data.quickDate] || ''
    const prefixedText = quickDatePrefix ? `${quickDatePrefix} ${text}` : text

    this.setData({ loading: true })
    wx.cloud.callFunction({
      name: 'aiParse',
      data: {
        text: prefixedText
      },
      success: (res) => {
        const result = res.result || {}
        if (result.code !== 0) {
          wx.showToast({
            title: 'AI 暂不可用，请手动整理',
            icon: 'none'
          })
          getApp().globalData.aiParseInput = {
            text,
            parseText: prefixedText,
            parsed: result.data || getFallbackParsed(text)
          }
          wx.navigateTo({
            url: '/pages/ai-confirm/ai-confirm'
          })
          return
        }

        getApp().globalData.aiParseInput = {
          text,
          parseText: prefixedText,
          parsed: result.data
        }
        wx.navigateTo({
          url: '/pages/ai-confirm/ai-confirm'
        })
      },
      fail: () => {
        wx.showToast({
          title: 'AI 暂不可用，请手动整理',
          icon: 'none'
        })
        getApp().globalData.aiParseInput = {
          text,
          parseText: prefixedText,
          parsed: getFallbackParsed(text)
        }
        wx.navigateTo({
          url: '/pages/ai-confirm/ai-confirm'
        })
      },
      complete: () => {
        this.setData({ loading: false })
      }
    })
  }
})
