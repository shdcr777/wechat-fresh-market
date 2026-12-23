const S = require('./shop')
function format(order) {
  const date = new Date(order.createTime)
  const pad = v => String(v).padStart(2,'0')
  const time = isNaN(date.getTime()) ? (order.createTimeStr || '') :
    date.getFullYear()+'-'+pad(date.getMonth()+1)+'-'+pad(date.getDate())+' '+pad(date.getHours())+':'+pad(date.getMinutes())
  const status = {DEMO:'模拟订单',PAID:'已支付',PENDING:'待支付',SHIPPED:'配送中',COMPLETED:'已完成',CANCELLED:'已取消'}
  const products=(order.items||[]).map(S.goods)
  const total=S.totals(products)
  return {...order,products,count:order.totalCount || total.count,amount:S.money(order.totalPrice == null ? total.amount : order.totalPrice),
    time,statusText:status[order.status] || order.statusText || '历史订单'}
}
async function again(order) {
  if (!order || !order.products.length) return S.toast('订单没有商品')
  const list = S.readCart()
  let added=0, partial=false
  const data=await S.refresh(order.products)
  for(const p of data) {
    const old=list.find(i=>i._id===p._id)
    const available=p.stock==null?p.count:Math.max(0,p.stock-(old?old.count:0))
    const n=Math.min(available,p.count)
    if(p.unavailable || n<p.count) partial=true
    if(!p.unavailable && n>0 && S.change(p,n,list)) {
      if (old) old.checked=true
      added+=n
    }
  }
  if(!added) return S.toast('商品已下架或库存不足')
  S.saveCart(list)
  S.open('cart')
  S.toast(partial?'部分商品库存不足，已加购可用商品':'已按当前价格加入购物车')
}
module.exports={format,again}
