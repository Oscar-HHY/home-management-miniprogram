const categories = [
  {
    key: 'parents',
    label: '父母健康',
    accent: '#F4D5D0',
    text: '#BA1A1A',
    icon: '💗'
  },
  {
    key: 'children',
    label: '孩子教育',
    accent: '#D5E0EC',
    text: '#2C5F7B',
    icon: '📚'
  },
  {
    key: 'bills',
    label: '缴费保险',
    accent: '#D5E4D9',
    text: '#4A8B6F',
    icon: '💰'
  },
  {
    key: 'docs',
    label: '证件资料',
    accent: '#F0DDB8',
    text: '#A8741A',
    icon: '📄'
  },
  {
    key: 'maintenance',
    label: '家庭维修',
    accent: '#E8DDD0',
    text: '#7A5A3A',
    icon: '🔧'
  }
]

const byKey = categories.reduce((map, item) => {
  map[item.key] = item
  return map
}, {})

module.exports = {
  categories,
  byKey
}
