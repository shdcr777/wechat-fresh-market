const S=require('../../lib/shop')
Page({
  ...S.actions,
  data:{logged:false,stats:[],links:[
    {icon:'ReceiptText',name:'我的订单',page:'orders'},
    {icon:'MapPin',name:'收货地址',page:'address'},
    {icon:'History',name:'浏览记录',page:'history'},
    {icon:'Info',name:'关于我们',page:'about'}
  ]},
  async onShow(){
    const userId=await getApp().session()
    const cart=S.badge()
    const info=getApp().globalData.userInfo || {}
    const stats=[
      {name:'收藏',page:'favorites',value:'—'},
      {name:'购物车',page:'cart',value:cart},
      {name:'订单',page:'orders',value:'—'}
    ]
    this.setData({logged:!!userId,nick:userId?(info.nickName || '微信用户'):'点击登录',stats})
    if (!userId) return
    try {
      const [fav,orders]=await Promise.all(['favorites','orders'].map(name=>S.db.collection(name).where({userId}).count()))
      if (getApp().globalData.openid===userId) this.setData({'stats[0].value':fav.total,'stats[2].value':orders.total})
    } catch(e){ S.toast('统计加载失败') }
  },
  async login(){
    if (this.data.logged || this.data.busy) return
    this.setData({busy:true})
    try { await getApp().login(); await this.onShow() }
    catch(e){ S.toast('登录失败，请检查云服务') }
    finally { this.setData({busy:false}) }
  },
  async enter(e){
    const page=e.currentTarget.dataset.page
    if (['orders','address','favorites'].includes(page) && !await S.requireLogin()) return
    S.open(page)
  },
  async logout(){
    if (await S.confirm('退出登录','退出后将清空本机的购物车、搜索和浏览记录。','退出')) {
      getApp().logout()
      this.onShow()
    }
  }
})
