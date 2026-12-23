const S=require('../../lib/shop')
const {format,again}=require('../../lib/orders')
Page({
  ...S.actions,
  data:{loading:true,products:[]},
  onLoad(options){
    this.id=decodeURIComponent(options.id||'')
    this.setData({created:!!options.created})
    this.load()
  },
  async load(){
    this.setData({loading:true})
    try{
      const userId=await getApp().session()
      if (!userId) throw new Error('请先登录')
      const {data}=await S.db.collection('orders').where({userId,_id:this.id}).get()
      const order=format(data[0])
      this.setData({order,products:order.products,amount:order.amount,count:order.count,address:order.addressSnapshot||null})
    } catch(e){ S.toast('订单无法加载') }
    finally{ this.setData({loading:false}) }
  },
  async repurchase(){
    if(this.data.busy) return
    this.setData({busy:true})
    try{ await again(this.data.order) }
    catch(e){S.toast('加购失败，请稍后再试')}
    finally{this.setData({busy:false})}
  }
})
