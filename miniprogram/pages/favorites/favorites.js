const S=require('../../lib/shop')
Page({
  ...S.actions,
  data:{loading:true,products:[],counts:{},recommend:[]},
  onShow(){ this.load() },
  async onPullDownRefresh(){ await this.load(); wx.stopPullDownRefresh() },
  async login(){ if (await S.requireLogin()) this.load() },
  async load(){
    const seq=this.seq=(this.seq||0)+1
    const userId=await getApp().session()
    this.updateCounts()
    this.setData({logged:!!userId,loading:!!userId,error:false,recommend:[]})
    if (!userId) return this.setData({products:[]})
    try {
      const fav=[]
      let data
      do {
        data=(await S.db.collection('favorites').where({userId}).orderBy('createTime','desc').skip(fav.length).limit(20).get()).data
        fav.push(...data)
      } while(data.length===20)
      const ids=fav.map(f=>f.productId)
      const found=await S.lookup(ids)
      const products=fav.map(f=>({...found[f.productId] || S.goods({_id:f.productId,name:'商品已下架',isOnSale:false}),favoriteId:f._id}))
      if (seq!==this.seq) return
      this.setData({products,loading:false})
      const res=await S.db.collection('products').where({isOnSale:true}).orderBy('price','asc').limit(20).get().catch(()=>null)
      if (res && seq===this.seq) this.setData({recommend:res.data.filter(i=>!ids.includes(i._id)).slice(0,4).map(S.goods)})
    } catch(e) { if(seq===this.seq) this.setData({error:true,loading:false}) }
  },
  step(e){
    const {id,delta}=e.currentTarget.dataset
    const p=this.data.products.concat(this.data.recommend).find(i=>i._id===id)
    const list=S.readCart()
    if(p && S.change(p,Number(delta),list)){ S.saveCart(list); this.updateCounts() }
  },
  async remove(e){
    if (!await S.confirm('取消收藏','从收藏中移除此商品吗？','移除')) return
    try { await S.db.collection('favorites').doc(e.currentTarget.dataset.id).remove(); this.load() }
    catch(e){ S.toast('移除失败，请重试') }
  }
})
