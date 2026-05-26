const cloud = require('wx-server-sdk')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

const db = cloud.database()

exports.main = async (event, context) => {
  const { OPENID } = cloud.getWXContext()
  const users = db.collection('users')
  const existing = await users.where({ openid: OPENID }).get()
  let user

  if (existing.data.length === 0) {
    const now = Date.now()
    const newUser = {
      openid: OPENID,
      nickname: null,
      avatar: null,
      currentFamilyId: null,
      createdAt: now
    }
    const res = await users.add({ data: newUser })
    user = { _id: res._id, ...newUser }
  } else {
    user = existing.data[0]
  }

  return { code: 0, data: { openid: OPENID, user }, msg: 'ok' }
}
