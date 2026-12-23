const S = require('../../lib/shop')
Page({
  ...S.actions,
  data:{ loading:true, products:[], address:null, busy:false },
  onLoad(options) {
    this.direct = options.id && decodeURIComponent(options.id)
    this.load()
  },
  async load() {
    this.setData({loading:true,error:false})
    try {
      const items = this.direct ? [{_id:this.direct,count:1}] : S.readCart().filter(i=>i.checked)
      const [products,addresses] = await Promise.all([S.refresh(items),S.addresses()])
      this.setData({products,address:addresses[0] || null,...S.totals(products)})
    } catch(e) { this.setData({error:true}) }
    finally { this.setData({loading:false}) }
  },
  pick() {
    if (this.data.busy) return
    wx.navigateTo({url:'/pages/address/address?mode=select',events:{
      picked:address=>this.setData({address})
    }})
  },
  async submit() {
    const {busy,address,products} = this.data
    if (busy || !products.length || this.done) return
    if (!address) return this.pick()
    this.setData({busy:true})
    try {
      const userId = await getApp().session()
      if (!userId) return S.toast('请重新登录')
      const [fresh,addresses] = await Promise.all([S.refresh(products),S.addresses()])
      const current = addresses.find(a=>a._id===address._id)
      const keys = ['name','region','detail','phone']
      if (!current || keys.some(k=>current[k]!==address[k])) {
        this.setData({address:current||null})
        return S.toast('收货地址已变化，请重新确认')
      }
      const bad = fresh.find(p=>p.unavailable || (p.stock != null && p.count>p.stock))
      if (bad) return S.toast(bad.name+(bad.unavailable || '库存不足')+'，请返回调整')
      if (fresh.some((p,i)=>p.price!==products[i].price || p.unit!==products[i].unit)) {
        this.setData({products:fresh,...S.totals(fresh)})
        return S.toast('价格或规格已更新，请重新确认')
      }
      const total = S.totals(fresh)
      const {name,phone,region,detail} = current
      const data = {userId,items:fresh.map(p=>({...S.snapshot(p),count:p.count})),
        totalCount:total.count,totalPrice:Number(total.amount),addressSnapshot:{name,phone,region,detail},
        status:'DEMO',demo:true,createTime:S.db.serverDate()}
      const res = await S.db.collection('orders').add({data})
      this.done=true
      if (!this.direct) {
        const ids = fresh.map(p=>p._id)
        S.saveCart(S.readCart().filter(i=>!ids.includes(i._id)))
      }
      wx.redirectTo({url:'/pages/order/order?id='+res._id+'&created=1',fail:()=>S.open('orders')})
    } catch(e) { S.toast(this.done?'订单已生成，请到我的订单查看':'提交失败，请稍后再试') }
    finally { this.setData({busy:false}) }
  }
})
