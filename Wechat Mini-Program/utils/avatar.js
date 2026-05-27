const colors = ['#F26F4C', '#2C5F7B', '#4A8B6F', '#E89923', '#A8458F', '#5F8FBA']

function getAvatarDisplay(user = {}) {
  if (user.avatar) {
    return {
      type: 'image',
      src: user.avatar
    }
  }

  const nickname = (user.nickname || '').trim()
  const seed = user.openid || ''
  let hash = 0
  for (let i = 0; i < seed.length; i += 1) {
    hash += seed.charCodeAt(i)
  }

  return {
    type: 'initial',
    char: nickname ? nickname[0] : '?',
    color: colors[hash % colors.length]
  }
}

module.exports = {
  getAvatarDisplay
}
