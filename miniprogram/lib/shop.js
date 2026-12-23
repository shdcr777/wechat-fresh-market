const db = wx.cloud.database()
function toast(title) { wx.showToast({title,icon:'none'}) }
const confirm = (title, content, confirmText = '确定') => new Promise(resolve => {
  wx.showModal({ title, content, confirmText, confirmColor: '#117b53',
    success: res => resolve(res.confirm), fail: () => resolve(false) })
})
async function requireLogin() {
  const app = getApp()
  if (await app.session()) return true
  if (!await confirm('登录生鲜超市','登录后可同步收藏、地址和订单。','微信登录')) return false
  wx.showLoading({ title: '正在登录', mask: true })
  try { await app.login(); return true }
  catch (e) { toast('登录失败，请稍后重试'); return false }
  finally { wx.hideLoading() }
}

function open(name, id) {
  const url = '/pages/' + name + '/' + name
  if (['index','category','cart','favorites','profile'].includes(name)) return wx.switchTab({ url })
  wx.navigateTo({ url: url + (id ? '?id=' + encodeURIComponent(id) : '') })
}
function category(id) {
  getApp().globalData.category = id || 'all'
  open('category')
}
const money = v => (Math.round((Number(v) || 0)*100)/100).toFixed(2)
function goods(p) {
  const raw = [p.tag1, p.tag2, p.tag3].concat(Array.isArray(p.tags) ? p.tags : [])
  const stock = p.stock == null || p.stock === '' ? null : Math.max(0, Math.floor(Number(p.stock) || 0))
  const off = p.isOnSale === false || p.price == null || !(Number(p.price) >= 0)
  return { ...p, stock, price: Number(p.price) || 0, priceText: money(p.price),
    tags: raw.filter((v,i) => v && raw.indexOf(v) === i).slice(0,3),
    unavailable: off ? '已下架' : stock === 0 ? '已售罄' : '' }
}
function snapshot(p) {
  const { _id, name, price, unit, imgFileId, stock, isOnSale } = p
  return { _id, name: name || '商品', price: Number(price), unit: unit || '', imgFileId: imgFileId || '',
    stock: stock == null ? null : stock, isOnSale: isOnSale !== false }
}
const readCart = () => wx.getStorageSync('cart') || []
const quantity = items => items.reduce((n,i) => n+i.count,0)
function badge() {
  const count = quantity(readCart())
  const options = { index: 3, fail() {} }
  if (count) wx.setTabBarBadge({ ...options, text: count > 99 ? '99+' : String(count) })
  else wx.removeTabBarBadge(options)
  return count
}
function saveCart(items) {
  wx.setStorageSync('cart',items.map(p => ({ ...snapshot(p), count:p.count, checked:!!p.checked })))
  badge()
}
function change(p, delta, list=readCart()) {
  const prev = list.find(i => i._id === p._id)
  const count = (prev ? prev.count : 0) + delta
  if (delta > 0 && p.unavailable) return toast(p.unavailable)
  if (delta > 0 && p.stock != null && count > p.stock) return toast('库存仅剩 '+p.stock+' 件')
  if (count < 1) {
    if (prev) list.splice(list.indexOf(prev),1)
  } else if (prev) Object.assign(prev, snapshot(p), { count })
  else list.push({ ...snapshot(p), count, checked:true })
  return true
}
function counts() {
  const result = {}
  readCart().forEach(i => { result[i._id] = i.count })
  return result
}
function totals(items) {
  const cents = items.reduce((sum,p) => sum+Math.round(p.price*100)*p.count,0)
  return { count:quantity(items), amount:money(cents/100) }
}
// Fetch in small groups and preserve the order of the cart or favorites.
async function lookup(ids) {
  const result = {}
  for (let i=0; i<ids.length; i+=20) {
    const res = await db.collection('products').where({ _id:db.command.in(ids.slice(i,i+20)) }).limit(20).get()
    res.data.forEach(p => { result[p._id] = goods(p) })
  }
  return result
}
async function refresh(items) {
  const map = await lookup(items.map(i=>i._id))
  return items.map(i => ({
    ...(map[i._id] || goods({...i, isOnSale:false})), count:i.count, checked:!!i.checked
  }))
}
async function addresses() {
  const userId = await getApp().session()
  if (!userId) return []
  const list = []
  let rows
  do {
    rows = (await db.collection('addresses').where({userId}).orderBy('isDefault','desc').skip(list.length).limit(20).get()).data
    list.push(...rows)
  } while (rows.length === 20)
  return list
}
const actions = {
  go(e) { const {page,id} = e.currentTarget.dataset; open(page,id) },
  detail(e) { open('product',e.currentTarget.dataset.id) },
  shop() { open('index') },
  updateCounts() { this.setData({ counts:counts(), cartCount:badge() }) },
  step(e) {
    const {id,delta} = e.currentTarget.dataset
    const p = this.data.products.find(p => p._id === id)
    const list = readCart()
    if (!p || !change(p,Number(delta),list)) return
    saveCart(list)
    this.updateCounts()
  },
  imgError(e) {
    const {index,section,id} = e.currentTarget.dataset
    const key = section === 'recommend' ? 'recommend' : 'products'
    const p = this.data[key] && this.data[key][index]
    if (p && p._id === id) this.setData({ [key+'['+index+'].broken']:true })
  },
  noop() {}
}
module.exports = { db, toast, confirm, requireLogin, category, open, money, goods, snapshot,
  readCart, badge, saveCart, change, counts, totals, lookup, refresh, addresses, actions }
