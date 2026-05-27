const cloud = require('wx-server-sdk')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

const db = cloud.database()
const _ = db.command
const users = db.collection('users')
const todos = db.collection('todos')
const categories = ['parents', 'children', 'bills', 'docs', 'maintenance']
const editableFields = ['title', 'category', 'dueDate', 'members', 'location', 'notes']

function success(data = null, msg = 'ok') {
  return { code: 0, data, msg }
}

function fail(code, msg, data = null) {
  return { code, data, msg }
}

async function getCurrentUser(openid) {
  const res = await users.where({ openid }).limit(1).get()
  return res.data[0] || null
}

async function getFamilyId(openid) {
  const user = await getCurrentUser(openid)
  if (!user || !user.currentFamilyId) {
    return { user, familyId: null }
  }
  return { user, familyId: user.currentFamilyId }
}

async function getOwnedTodo(_id, familyId) {
  if (!_id) {
    return null
  }

  try {
    const res = await todos.doc(_id).get()
    const todo = res.data
    if (!todo || todo.familyId !== familyId) {
      return null
    }
    return todo
  } catch (err) {
    return null
  }
}

function getDateKey(offset = 0) {
  const date = new Date()
  date.setDate(date.getDate() + offset)
  return date.toISOString().slice(0, 10)
}

function getWeekStart() {
  const date = new Date()
  const day = date.getDay() || 7
  date.setHours(0, 0, 0, 0)
  date.setDate(date.getDate() - day + 1)
  return date.getTime()
}

function normalizeMemberOpenids(members = []) {
  return members.map((member) => {
    if (typeof member === 'string') {
      return member
    }
    return member.openid
  }).filter(Boolean)
}

async function createTodo(openid, event) {
  const input = event.todo || {}
  const title = (input.title || '').trim()
  const category = input.category

  if (!title) {
    return fail(1, '标题不能为空')
  }
  if (!categories.includes(category)) {
    return fail(2, '分类不正确')
  }

  const { familyId } = await getFamilyId(openid)
  if (!familyId) {
    return fail(3, '未加入家庭')
  }

  const now = Date.now()
  const todo = {
    title,
    category,
    dueDate: input.dueDate || '',
    members: Array.isArray(input.members) ? input.members : [],
    location: input.location || '',
    notes: input.notes || '',
    source: input.source || '',
    familyId,
    createdBy: openid,
    createdAt: now,
    status: 'pending',
    completedAt: null,
    activityLog: [
      {
        openid,
        action: 'create',
        at: now
      }
    ]
  }
  const res = await todos.add({ data: todo })
  return success({ _id: res._id, ...todo })
}

async function updateTodo(openid, event) {
  const { familyId } = await getFamilyId(openid)
  if (!familyId) {
    return fail(3, '未加入家庭')
  }

  const todo = await getOwnedTodo(event._id, familyId)
  if (!todo) {
    return fail(4, '待办不存在')
  }

  const fields = event.fields || {}
  const data = {}
  editableFields.forEach((key) => {
    if (Object.prototype.hasOwnProperty.call(fields, key)) {
      data[key] = fields[key]
    }
  })

  if (data.title !== undefined) {
    data.title = (data.title || '').trim()
    if (!data.title) {
      return fail(1, '标题不能为空')
    }
  }
  if (data.category !== undefined && !categories.includes(data.category)) {
    return fail(2, '分类不正确')
  }

  const now = Date.now()
  data.activityLog = _.push({
    openid,
    action: 'update',
    at: now
  })

  await todos.doc(event._id).update({ data })
  const updated = await todos.doc(event._id).get()
  return success(updated.data)
}

async function deleteTodo(openid, event) {
  const { familyId } = await getFamilyId(openid)
  if (!familyId) {
    return fail(3, '未加入家庭')
  }

  const todo = await getOwnedTodo(event._id, familyId)
  if (!todo) {
    return fail(4, '待办不存在')
  }

  await todos.doc(event._id).remove()
  return success(null)
}

async function toggleComplete(openid, event) {
  const { familyId } = await getFamilyId(openid)
  if (!familyId) {
    return fail(3, '未加入家庭')
  }

  const todo = await getOwnedTodo(event._id, familyId)
  if (!todo) {
    return fail(4, '待办不存在')
  }

  const now = Date.now()
  const nextStatus = todo.status === 'completed' ? 'pending' : 'completed'
  await todos.doc(event._id).update({
    data: {
      status: nextStatus,
      completedAt: nextStatus === 'completed' ? now : null,
      activityLog: _.push({
        openid,
        action: 'toggleComplete',
        at: now
      })
    }
  })
  const updated = await todos.doc(event._id).get()
  return success(updated.data)
}

async function listTodos(openid, event) {
  const { familyId } = await getFamilyId(openid)
  if (!familyId) {
    return fail(3, '未加入家庭')
  }

  const filters = event.filters || {}
  const where = {
    familyId
  }
  if (filters.category) {
    where.category = filters.category
  }
  if (filters.status) {
    where.status = filters.status
  }
  if (filters.dueDateFrom && filters.dueDateTo) {
    where.dueDate = _.gte(filters.dueDateFrom).and(_.lte(filters.dueDateTo))
  } else if (filters.dueDateFrom) {
    where.dueDate = _.gte(filters.dueDateFrom)
  } else if (filters.dueDateTo) {
    where.dueDate = _.lte(filters.dueDateTo)
  }

  const res = await todos.where(where)
    .orderBy('dueDate', 'asc')
    .orderBy('createdAt', 'desc')
    .limit(100)
    .get()
  return success(res.data)
}

async function getUsersByOpenids(openids) {
  if (openids.length === 0) {
    return []
  }

  const res = await users.where({
    openid: _.in(openids)
  }).get()
  return res.data.map((user) => ({
    openid: user.openid,
    nickname: user.nickname || '',
    avatar: user.avatar || ''
  }))
}

async function detailTodo(openid, event) {
  const { familyId } = await getFamilyId(openid)
  if (!familyId) {
    return fail(3, '未加入家庭')
  }

  const todo = await getOwnedTodo(event._id, familyId)
  if (!todo) {
    return fail(4, '待办不存在')
  }

  const creatorList = await getUsersByOpenids([todo.createdBy])
  const memberOpenids = normalizeMemberOpenids(todo.members || [])
  const memberUsers = await getUsersByOpenids(memberOpenids)
  return success({
    ...todo,
    creator: creatorList[0] || null,
    memberUsers
  })
}

async function countWhere(where) {
  const res = await todos.where(where).count()
  return res.total
}

async function todayStats(openid) {
  const { familyId } = await getFamilyId(openid)
  if (!familyId) {
    return fail(3, '未加入家庭')
  }

  const today = getDateKey()
  const next3Days = getDateKey(3)
  const weekStart = getWeekStart()
  const todayCount = await countWhere({
    familyId,
    dueDate: today,
    status: 'pending'
  })
  const upcomingCount = await countWhere({
    familyId,
    dueDate: _.gt(today).and(_.lte(next3Days)),
    status: 'pending'
  })
  const overdueCount = await countWhere({
    familyId,
    dueDate: _.lt(today),
    status: 'pending'
  })
  const completedThisWeek = await countWhere({
    familyId,
    status: 'completed',
    completedAt: _.gte(weekStart)
  })

  return success({
    todayCount,
    upcomingCount,
    overdueCount,
    completedThisWeek
  })
}

exports.main = async (event, context) => {
  const { OPENID } = cloud.getWXContext()

  switch (event.action) {
    case 'create':
      return createTodo(OPENID, event)
    case 'update':
      return updateTodo(OPENID, event)
    case 'delete':
      return deleteTodo(OPENID, event)
    case 'toggleComplete':
      return toggleComplete(OPENID, event)
    case 'list':
      return listTodos(OPENID, event)
    case 'detail':
      return detailTodo(OPENID, event)
    case 'todayStats':
      return todayStats(OPENID)
    default:
      return fail(404, '未知操作')
  }
}
