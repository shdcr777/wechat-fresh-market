const S=require('../../lib/shop')
const {format}=require('../../lib/orders')
Page({
  ...S.actions,
  data:{orders:[],more:true,loading:false},
  onLoad(){ this.load() },
  async onPullDownRefresh(){ await this.load(); wx.stopPullDownRefresh() },
  onReachBottom(){ if (this.data.more && !this.data.error) this.load(true) },
  retry(){ this.load(!!this.data.orders.length) },
  async load(append=false){
    if(this.data.loading) return
    this.setData({loading:true,error:false})
    const prev=append ? this.data.orders : []
    try{
      const userId=await getApp().session()
      if(!userId) throw new Error('请先登录')
      const {data}=await S.db.collection('orders').where({userId}).orderBy('createTime','desc').skip(prev.length).limit(10).get()
      this.setData({orders:prev.concat(data.map(format)),more:data.length===10})
    } catch(e){this.setData({error:true})}
    finally{ this.setData({loading:false}) }
  }
})
