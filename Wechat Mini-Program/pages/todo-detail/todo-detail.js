const { categories, byKey } = require('../../utils/categories')

function getDateKey(offset = 0) {
  const date = new Date()
  date.setDate(date.getDate() + offset)
  return date.toISOString().slice(0, 10)
}

function formatDateTime(value) {
  if (!value) {
    return ''
  }
  const date = new Date(value)
  const pad = (num) => String(num).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`
}

function getStatus(todo) {
  if (!todo) {
    return {
      text: '',
      kind: 'normal'
    }
  }
  if (todo.status === 'completed') {
    return {
      text: '已完成',
      kind: 'completed'
    }
  }
  const today = getDateKey()
  if (todo.dueDate === today) {
    return {
      text: '今天',
      kind: 'today'
    }
  }
  if (todo.dueDate && todo.dueDate < today) {
    return {
      text: '已逾期',
      kind: 'overdue'
    }
  }
  return {
    text: '进行中',
    kind: 'normal'
  }
}

Page({
  data: {
    id: '',
    todo: null,
    creator: null,
    memberUsers: [],
    memberNames: '未设置',
    editMode: false,
    editFields: {},
    editCategoryLabel: '',
    loading: true,
    categoriesMap: byKey,
    statusText: '',
    statusKind: 'normal',
    sourceText: '手动添加',
    activityLog: []
  },

  onLoad(options) {
    this.setData({
      id: options.id || ''
    })
    this.loadTodo()
  },

  onShow() {
    if (this.data.id) {
      this.loadTodo()
    }
  },

  loadTodo() {
    if (!this.data.id) {
      return
    }
    this.setData({ loading: true })
    wx.cloud.callFunction({
      name: 'todos',
      data: {
        action: 'detail',
        _id: this.data.id
      },
      success: (res) => {
        const result = res.result || {}
        if (result.code !== 0) {
          wx.showToast({
            title: result.msg || '加载失败',
            icon: 'none'
          })
          return
        }

        const todo = result.data || {}
        const status = getStatus(todo)
        const creator = todo.creator || null
        const memberUsers = todo.memberUsers || []
        const userMap = {}
        if (creator) {
          userMap[creator.openid] = creator
        }
        memberUsers.forEach((user) => {
          userMap[user.openid] = user
        })
        const activityLog = (todo.activityLog || []).map((item) => {
          const user = userMap[item.openid] || creator || {}
          const actionMap = {
            create: '创建',
            update: '更新',
            toggleComplete: '切换完成状态'
          }
          return {
            ...item,
            name: user.nickname || '家人',
            actionText: actionMap[item.action] || item.action || '操作',
            timeText: formatDateTime(item.at)
          }
        })

        this.setData({
          todo,
          creator,
          memberUsers,
          memberNames: memberUsers.map((user) => user.nickname || '家人').join('、') || '未设置',
          statusText: status.text,
          statusKind: status.kind,
          sourceText: todo.source === 'text' ? '文字快速添加' : '手动添加',
          activityLog,
          loading: false
        })
      },
      fail: () => {
        wx.showToast({
          title: '加载失败',
          icon: 'none'
        })
        this.setData({ loading: false })
      }
    })
  },

  onToggleComplete() {
    if (!this.data.todo) {
      return
    }
    wx.cloud.callFunction({
      name: 'todos',
      data: {
        action: 'toggleComplete',
        _id: this.data.todo._id
      },
      success: (res) => {
        const result = (res && res.result) || {}
        this.loadTodo()
        if (result.code === 0 && result.data) {
          wx.showToast({
            title: result.data.status === 'completed' ? '已完成' : '已撤销',
            icon: 'success'
          })
        }
      }
    })
  },

  onEnterEdit() {
    const todo = this.data.todo || {}
    this.setData({
      editMode: true,
      editFields: {
        title: todo.title || '',
        category: todo.category || 'parents',
        dueDate: todo.dueDate || '',
        location: todo.location || '',
        notes: todo.notes || ''
      },
      editCategoryLabel: byKey[todo.category] ? byKey[todo.category].label : byKey.parents.label
    })
  },

  onCancelEdit() {
    this.setData({
      editMode: false,
      editFields: {}
    })
  },

  onSaveEdit() {
    const fields = this.data.editFields
    if (!(fields.title || '').trim()) {
      wx.showToast({
        title: '标题不能为空',
        icon: 'none'
      })
      return
    }
    wx.cloud.callFunction({
      name: 'todos',
      data: {
        action: 'update',
        _id: this.data.todo._id,
        fields: {
          title: fields.title,
          category: fields.category,
          dueDate: fields.dueDate,
          location: fields.location,
          notes: fields.notes
        }
      },
      success: (res) => {
        const result = res.result || {}
        if (result.code !== 0) {
          wx.showToast({
            title: result.msg || '保存失败',
            icon: 'none'
          })
          return
        }
        this.setData({
          editMode: false,
          editFields: {}
        })
        this.loadTodo()
      }
    })
  },

  onDelete() {
    wx.showModal({
      title: '删除待办',
      content: '确定删除这条待办吗？',
      confirmColor: '#BA1A1A',
      success: (modalRes) => {
        if (!modalRes.confirm) {
          return
        }
        wx.cloud.callFunction({
          name: 'todos',
          data: {
            action: 'delete',
            _id: this.data.todo._id
          },
          success: () => {
            wx.navigateBack()
          }
        })
      }
    })
  },

  onTitleInput(e) {
    this.setData({
      'editFields.title': e.detail.value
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
          'editFields.category': item.key,
          editCategoryLabel: item.label
        })
      }
    })
  },

  onDueDateChange(e) {
    this.setData({
      'editFields.dueDate': e.detail.value
    })
  },

  onLocationInput(e) {
    this.setData({
      'editFields.location': e.detail.value
    })
  },

  onNotesInput(e) {
    this.setData({
      'editFields.notes': e.detail.value
    })
  }
})
