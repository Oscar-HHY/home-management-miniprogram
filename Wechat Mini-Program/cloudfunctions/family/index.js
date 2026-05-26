const cloud = require('wx-server-sdk')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

const db = cloud.database()
const _ = db.command
const users = db.collection('users')
const families = db.collection('families')
const inviteChars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

function success(data = null, msg = 'ok') {
  return { code: 0, data, msg }
}

function fail(code, msg, data = null) {
  return { code, data, msg }
}

function createInviteCode() {
  let code = ''
  for (let i = 0; i < 8; i += 1) {
    code += inviteChars[Math.floor(Math.random() * inviteChars.length)]
  }
  return code
}

async function getUser(openid) {
  const res = await users.where({ openid }).limit(1).get()
  return res.data[0] || null
}

async function getCurrentFamily(openid) {
  const user = await getUser(openid)
  if (!user || !user.currentFamilyId) {
    return { user, family: null }
  }

  const familyRes = await families.doc(user.currentFamilyId).get()
  return { user, family: familyRes.data }
}

async function createFamily(openid, event) {
  const name = (event.name || '').trim()
  if (!name) {
    return fail(1, '家庭名称不能为空')
  }

  let inviteCode = ''
  for (let i = 0; i < 5; i += 1) {
    inviteCode = createInviteCode()
    const existing = await families.where({ inviteCode }).limit(1).get()
    if (existing.data.length === 0) {
      break
    }
    inviteCode = ''
  }

  if (!inviteCode) {
    return fail(2, '邀请码生成失败')
  }

  const now = Date.now()
  const familyData = {
    name,
    inviteCode,
    createdBy: openid,
    members: [
      {
        openid,
        role: 'admin',
        relationship: '',
        joinedAt: now
      }
    ],
    createdAt: now
  }
  const res = await families.add({ data: familyData })
  const family = { _id: res._id, ...familyData }

  await users.where({ openid }).update({
    data: {
      currentFamilyId: res._id
    }
  })

  return success(family)
}

async function joinFamily(openid, event) {
  const inviteCode = (event.inviteCode || '').trim().toUpperCase()
  if (!inviteCode) {
    return fail(1, '邀请码不能为空')
  }

  const familyRes = await families.where({ inviteCode }).limit(1).get()
  if (familyRes.data.length === 0) {
    return fail(2, '家庭不存在')
  }

  const family = familyRes.data[0]
  if ((family.members || []).some((member) => member.openid === openid)) {
    return fail(1, '已在家庭中')
  }

  const member = {
    openid,
    role: 'member',
    relationship: '',
    joinedAt: Date.now()
  }

  await families.doc(family._id).update({
    data: {
      members: _.push(member)
    }
  })
  await users.where({ openid }).update({
    data: {
      currentFamilyId: family._id
    }
  })

  const updated = await families.doc(family._id).get()
  return success(updated.data)
}

async function leaveFamily(openid) {
  const { family } = await getCurrentFamily(openid)
  if (!family) {
    return success(null)
  }

  const members = family.members || []
  const leavingMember = members.find((member) => member.openid === openid)
  const remainingMembers = members.filter((member) => member.openid !== openid)

  if (remainingMembers.length === 0) {
    await families.doc(family._id).remove()
  } else {
    if (leavingMember && leavingMember.role === 'admin') {
      remainingMembers[0].role = 'admin'
    }
    await families.doc(family._id).update({
      data: {
        members: remainingMembers
      }
    })
  }

  await users.where({ openid }).update({
    data: {
      currentFamilyId: null
    }
  })

  return success(null)
}

async function getFamilyInfo(openid) {
  const { family } = await getCurrentFamily(openid)
  if (!family) {
    return success({ family: null, members: [] })
  }

  const members = await Promise.all((family.members || []).map(async (member) => {
    const user = await getUser(member.openid)
    return {
      openid: member.openid,
      nickname: user ? user.nickname : '',
      avatar: user ? user.avatar : '',
      role: member.role,
      relationship: member.relationship || ''
    }
  }))

  return success({ family, members })
}

async function updateNickname(openid, event) {
  await users.where({ openid }).update({
    data: {
      nickname: event.nickname || ''
    }
  })
  return success(null)
}

async function updateAvatar(openid, event) {
  await users.where({ openid }).update({
    data: {
      avatar: event.avatarUrl || ''
    }
  })
  return success(null)
}

async function updateRelationship(openid, event) {
  const { family } = await getCurrentFamily(openid)
  if (!family) {
    return fail(1, '未加入家庭')
  }

  const members = (family.members || []).map((member) => {
    if (member.openid === openid) {
      return {
        ...member,
        relationship: event.relationship || ''
      }
    }
    return member
  })

  await families.doc(family._id).update({
    data: {
      members
    }
  })

  return success(null)
}

exports.main = async (event, context) => {
  const { OPENID } = cloud.getWXContext()

  switch (event.action) {
    case 'create':
      return createFamily(OPENID, event)
    case 'join':
      return joinFamily(OPENID, event)
    case 'leave':
      return leaveFamily(OPENID)
    case 'info':
      return getFamilyInfo(OPENID)
    case 'updateNickname':
      return updateNickname(OPENID, event)
    case 'updateAvatar':
      return updateAvatar(OPENID, event)
    case 'updateRelationship':
      return updateRelationship(OPENID, event)
    default:
      return fail(404, '未知操作')
  }
}
