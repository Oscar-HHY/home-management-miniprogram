const { categories, byKey } = require('../../utils/categories')
const { getAvatarDisplay } = require('../../utils/avatar')

function getDateKey(offset = 0) {
  const date = new Date()
  date.setDate(date.getDate() + offset)
  return date.toISOString().slice(0, 10)
}

function getTodoState(todo) {
  if (todo.status === 'completed') {
    return {
      text: '已完成',
      kind: 'done'
    }
  }
  const today = getDateKey()
  const tomorrow = getDateKey(1)
  if (todo.dueDate === today) {
    return {
      text: '今天',
      kind: 'today'
    }
  }
  if (todo.dueDate === tomorrow) {
    return {
      text: '明天',
      kind: 'tomorrow'
    }
  }
  if (todo.dueDate && todo.dueDate < today) {
    return {
      text: '已逾期',
      kind: 'overdue'
    }
  }
  return {
    text: todo.dueDate || '未设置',
    kind: 'normal'
  }
}

Page({
  data: {
    categoryKey: '',
    category: null,
    todos: [],
    counts: {
      total: 0,
      pending: 0,
      completed: 0
    },
    filterKey: 'all',
    members: [],
    filters: [
      {
        key: 'all',
        label: '全部'
      },
      {
        key: 'today',
        label: '今日'
      },
      {
        key: 'week',
        label: '本周'
      },
      {
        key: 'overdue',
        label: '已逾期'
      },
      {
        key: 'done',
        label: '已完成'
      }
    ]
  },

  onLoad(options) {
    const categoryKey = options.key || ''
    const category = byKey[categoryKey] || null
    const filterKey = options.filter || 'all'
    this.setData({
      categoryKey,
      category,
      filterKey
    })
    wx.setNavigationBarTitle({
      title: category ? category.label : '分类'
    })
    this.loadTodos()
  },

  onShow() {
    this.loadTodos()
  },

  loadTodos() {
    this.loadMembers(() => {
      this.loadCounts()
      this.loadFilteredTodos()
    })
  },

  loadMembers(done) {
    wx.cloud.callFunction({
      name: 'family',
      data: {
        action: 'info'
      },
      success: (res) => {
        const result = res.result || {}
        const data = result.data || {}
        this.setData({
          members: data.members || []
        })
      },
      complete: () => {
        if (typeof done === 'function') {
          done()
        }
      }
    })
  },

  getBaseFilters() {
    const filters = {}
    if (this.data.categoryKey) {
      filters.category = this.data.categoryKey
    }
    return filters
  },

  getCurrentFilters() {
    const today = getDateKey()
    const filters = this.getBaseFilters()
    if (this.data.filterKey === 'today') {
      filters.dueDateFrom = today
      filters.dueDateTo = today
      filters.status = 'pending'
    } else if (this.data.filterKey === 'week') {
      filters.dueDateFrom = today
      filters.dueDateTo = getDateKey(7)
      filters.status = 'pending'
    } else if (this.data.filterKey === 'overdue') {
      filters.dueDateTo = getDateKey(-1)
      filters.status = 'pending'
    } else if (this.data.filterKey === 'done') {
      filters.status = 'completed'
    }
    return filters
  },

  loadCounts() {
    wx.cloud.callFunction({
      name: 'todos',
      data: {
        action: 'list',
        filters: this.getBaseFilters()
      },
      success: (res) => {
        const result = res.result || {}
        if (result.code !== 0) {
          return
        }
        const todos = result.data || []
        this.setData({
          counts: {
            total: todos.length,
            pending: todos.filter((item) => item.status !== 'completed').length,
            completed: todos.filter((item) => item.status === 'completed').length
          }
        })
      }
    })
  },

  loadFilteredTodos() {
    wx.cloud.callFunction({
      name: 'todos',
      data: {
        action: 'list',
        filters: this.getCurrentFilters()
      },
      success: (res) => {
        const result = res.result || {}
        if (result.code !== 0) {
          return
        }
        this.setData({
          todos: this.enrichTodos(result.data || [])
        })
      }
    })
  },

  enrichTodos(todos) {
    const memberMap = {}
    this.data.members.forEach((member) => {
      memberMap[member.openid] = member
    })
    return todos.map((todo) => {
      const state = getTodoState(todo)
      const memberOpenid = Array.isArray(todo.members) && todo.members.length > 0
        ? (typeof todo.members[0] === 'string' ? todo.members[0] : todo.members[0].openid)
        : todo.createdBy
      const member = memberMap[memberOpenid] || {
        openid: memberOpenid,
        nickname: ''
      }
      return {
        ...todo,
        stateText: state.text,
        stateKind: state.kind,
        avatar: getAvatarDisplay(member)
      }
    })
  },

  onFilterTap(e) {
    const filterKey = e.currentTarget.dataset.key
    this.setData({ filterKey })
    this.loadFilteredTodos()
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
        this.loadTodos()
      }
    })
  },

  onAddTap() {
    const suffix = this.data.categoryKey ? `?categoryKey=${this.data.categoryKey}` : ''
    wx.navigateTo({
      url: `/pages/todo-text-add/todo-text-add${suffix}`
    })
  }
})
