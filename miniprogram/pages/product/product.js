const S = require('../../lib/shop')
Page({
  ...S.actions,
  data:{loading:true,products:[],favoriteId:''},
  onLoad(options) { this.id=decodeURIComponent(options.id||''); this.load() },
  async onShow() {
    await getApp().session()
    this.updateCounts()
    this.checkFavorite()
  },
  async load() {
    this.setData({loading:true})
    try {
      const p = S.goods((await S.db.collection('products').doc(this.id).get()).data)
      const photos = [p.imgFileId].concat(Array.isArray(p.images)?p.images:[])
        .filter((v,i,a)=>typeof v==='string' && v && a.indexOf(v)===i)
      this.setData({products:[p],product:p,photos})
      await getApp().session()
      const saved = wx.getStorageSync('history') || []
      wx.setStorageSync('history',[S.snapshot(p),...saved.filter(a=>a._id!==p._id)].slice(0,40))
    } catch(e) { S.toast('商品无法加载') }
    finally { this.setData({loading:false}) }
  },
  imageFail(e) {
    this.setData({photos:this.data.photos.filter(v=>v!==e.currentTarget.dataset.src)})
  },
  async preview(e) {
    const photos=this.data.photos
    const ids=photos.filter(v=>v.startsWith('cloud://'))
    try {
      const map={}
      if (ids.length) {
        const {fileList} = await wx.cloud.getTempFileURL({fileList:ids})
        fileList.forEach(i=>{map[i.fileID]=i.tempFileURL})
      }
      const urls=photos.map(v=>map[v]||v)
      wx.previewImage({urls,current:urls[e.currentTarget.dataset.index]})
    } catch(err) { S.toast('暂时无法预览') }
  },
  async checkFavorite() {
    const userId=getApp().globalData.openid
    if (!userId) return this.setData({favoriteId:''})
    try {
      const {data} = await S.db.collection('favorites').where({userId,productId:this.id}).limit(1).get()
      this.setData({favoriteId:data.length?data[0]._id:''})
      return true
    } catch(e) { return false }
  },
  async favorite() {
    if (this.busy) return
    this.busy=true
    try {
      if (!await S.requireLogin()) return
      if (!await this.checkFavorite()) return S.toast('暂时无法查询收藏')
      const col=S.db.collection('favorites')
      if (this.data.favoriteId) {
        await col.doc(this.data.favoriteId).remove()
        this.setData({favoriteId:''})
        S.toast('已取消收藏')
      } else {
        const res=await col.add({data:{userId:getApp().globalData.openid,productId:this.id,createTime:new Date()}})
        this.setData({favoriteId:res._id})
        S.toast('已收藏')
      }
    } catch(e) { S.toast('操作失败，请重试') }
    finally { this.busy=false }
  },
  add() {
    const list=S.readCart()
    if (!S.change(this.data.product,1,list)) return
    S.saveCart(list)
    this.updateCounts()
    S.toast('已加入购物车')
  },
  async buy() {
    if (this.busy) return
    this.busy=true
    try { if (await S.requireLogin()) S.open('checkout',this.id) }
    finally { this.busy=false }
  },
  onShareAppMessage() { return {title:(this.data.product && this.data.product.name) || '生鲜超市',path:'/pages/product/product?id='+this.id} }
})
