const S=require('../../lib/shop')
Page({
  ...S.actions,
  data:{products:[],loading:true},
  async onShow(){
    this.updateCounts()
    this.setData({error:false})
    try {
      const saved=wx.getStorageSync('history') || []
      const map=await S.lookup(saved.map(i=>i._id))
      this.setData({products:saved.map(i=>map[i._id] || S.goods({...i,isOnSale:false}))})
    } catch(e){ this.setData({error:true}) }
    finally { this.setData({loading:false}) }
  },
  async clear(){
    if (!await S.confirm('清空浏览记录','将清空本机的商品浏览记录。','清空')) return
    wx.removeStorageSync('history')
    this.setData({products:[]})
  }
})
