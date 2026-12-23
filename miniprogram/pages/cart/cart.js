const S = require('../../lib/shop')
Page({
  ...S.actions,
  data:{products:[],editing:false,selected:[],counts:{},count:0,amount:'0.00'},
  async onShow() {
    await getApp().session()
    const rev = this.rev = (this.rev || 0)+1
    const items = S.readCart().map(S.goods)
    this.setData({editing:false,selected:[],offline:false})
    this.render(items,false)
    if (!items.length) return
    try {
      const products = await S.refresh(items)
      if (this.rev !== rev) return
      products.forEach(i=>{ if (i.unavailable) i.checked=false })
      this.render(products)
    } catch(e) { if (this.rev===rev) this.setData({offline:true}) }
  },
  onHide() { this.rev++ },
  async onPullDownRefresh() { await this.onShow(); wx.stopPullDownRefresh() },
  render(items,save=true) {
    if (save) { this.rev++; S.saveCart(items) }
    const allowed = items.filter(i=>!i.unavailable)
    const checked = allowed.filter(i=>i.checked)
    const selected = this.data.selected
    const all = this.data.editing ? selected.length===items.length : allowed.length>0 && checked.length===allowed.length
    const products = items.map(p=>({...p,marked:this.data.editing ? selected.includes(p._id) : p.checked}))
    this.setData({products,all,counts:S.counts(),cartCount:S.badge(),...S.totals(checked)})
  },
  edit() {
    this.setData({editing:!this.data.editing,selected:[]})
    this.render(this.data.products,false)
  },
  toggle(e) {
    const {products,editing,selected} = this.data
    const id = e.currentTarget.dataset.id
    const item = products.find(p=>p._id===id)
    if (editing) this.setData({selected:selected.includes(id)?selected.filter(i=>i!==id):selected.concat(id)})
    else if (!item.unavailable) item.checked=!item.checked
    else return S.toast(item.unavailable)
    this.render(products,!editing)
  },
  toggleAll() {
    const {products,editing,all} = this.data
    if (editing) this.setData({selected:all?[]:products.map(p=>p._id)})
    else products.forEach(p=>{p.checked=!p.unavailable && !all})
    this.render(products,!editing)
  },
  async remove() {
    const ids = this.data.selected
    if (!ids.length || !await S.confirm('删除选中商品','确定移除这 '+ids.length+' 种商品吗？','删除')) return
    this.setData({editing:false,selected:[]})
    this.render(this.data.products.filter(i=>!ids.includes(i._id)))
  },
  async step(e) {
    const {id,delta} = e.currentTarget.dataset
    const items = this.data.products.slice()
    const p = items.find(i=>i._id===id)
    if (delta<0 && p.count===1 && !await S.confirm('移除商品','将「'+p.name+'」从购物车移除？','移除')) return
    if (S.change(p,Number(delta),items)) this.render(items)
  },
  async checkout() {
    if (!this.data.count || this.busy) return
    this.busy=true
    try { if (await S.requireLogin()) S.open('checkout') }
    finally { this.busy=false }
  }
})
