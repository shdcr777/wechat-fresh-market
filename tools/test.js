const assert = require('node:assert/strict')
const copy = structuredClone
const data = {products:[],categories:[],favorites:[],orders:[],addresses:[]}
const store = {}
const messages=[]
let app,page,route
global.App = a=>app=a
global.Page = p=>page=p
global.getApp=()=>app
const noop=()=>{}
const jump=({url})=>{route=url}
const db={
  serverDate:()=>new Date(),
  command:{in:a=>a},
  RegExp:({regexp,options})=>new RegExp(regexp,options),
  collection(name){
    let rows=data[name].slice()
    return {
      where(filter){
        rows=rows.filter(r=>Object.entries(filter).every(([k,v])=>
          Array.isArray(v)?v.includes(r[k]):v instanceof RegExp?v.test(r[k]):v===r[k]))
        return this
      },
      doc(id){
        const obj=rows.find(p=>p._id===id)
        return {get:async()=>({data:copy(obj)}),update:async({data})=>Object.assign(obj,data),
          remove:async()=>data[name].splice(data[name].indexOf(obj),1)}
      },
      add:async({data:values})=>{
        const obj={...copy(values),_id:'new'+data[name].length}
        data[name].push(obj)
        return {_id:obj._id}
      },
      orderBy(){return this},
      skip(n){rows=rows.slice(n);return this},
      limit(n){rows=rows.slice(0,n);return this},
      get:async()=>({data:copy(rows)}),count:async()=>({total:rows.length})
    }
  }
}
global.wx={cloud:{database:()=>db,init:noop,callFunction:async()=>({result:{openid:'user1'}})},
  getStorageSync:key=>copy(store[key]),setStorageSync:(key,v)=>store[key]=copy(v),removeStorageSync:key=>delete store[key],
  showToast:({title})=>messages.push(title),showModal:({success})=>success({confirm:true}),
  hideKeyboard:noop,pageScrollTo:noop,setTabBarBadge:noop,removeTabBarBadge:noop,showLoading:noop,hideLoading:noop,
  switchTab:jump,navigateTo:jump,redirectTo:jump,navigateBack:noop}
function load(name){
  const f=require.resolve('../miniprogram/pages/'+name+'/'+name+'.js')
  delete require.cache[f]
  require(f)
  page.setData=function(values){
    for(const [key,v] of Object.entries(values)){
      const ks=key.replace(/\[(\d+)\]/g,'.$1').split('.')
      const last=ks.pop()
      ks.reduce((o,k)=>o[k],this.data)[last]=copy(v)
    }
  }
  return page
}
const tap=(id,delta=1)=>({currentTarget:{dataset:{id,delta}}})
require('../miniprogram/app')
const S=require('../miniprogram/lib/shop')
async function test(){
  app.onLaunch()
  data.products=Array.from({length:25},(_,i)=>({_id:'p'+i,price:1.33+i,name:i?'蔬菜'+i:'草莓[新]',stock:3,isOnSale:true,unit:'份',tag1:'本地'}))
  const home=load('index')
  await home.load()
  assert.equal(home.data.products.length,12)
  await home.load(true)
  await home.load(true)
  assert.equal(home.data.products.length,25)
  assert.equal(home.data.more,false)
  home.data.keyword='[新]'
  await home.load()
  assert.equal(home.data.products.length,1)
  assert.equal(home.data.products[0].tags[0],'本地')
  for(let i=0;i<4;i++)home.step(tap('p0'))
  assert.equal(S.readCart()[0].count,3)
  assert.match(messages.at(-1),/库存/)
  home.data.keyword=''
  await home.load()
  home.step(tap('p1'))
  const cart=load('cart')
  await cart.onShow()
  assert.equal(cart.data.amount,'6.32')
  cart.toggle(tap('p1'))
  assert.equal(cart.data.amount,'3.99')
  await cart.checkout()
  assert.equal(route,'/pages/checkout/checkout')
  assert.equal(app.globalData.openid,'user1')
  const checkout=load('checkout')
  await checkout.load()
  await checkout.submit()
  assert.match(route,/address/)
  assert.equal(data.orders.length,0)
  const address=load('address')
  address.data.form={name:'测试',phone:'13800000000',region:'示例区',detail:'演示路',isDefault:true}
  await address.save()
  assert.equal(data.addresses.length,1)
  await checkout.load()
  data.products[0].stock=1
  await checkout.submit()
  assert.match(messages.at(-1),/库存不足/)
  data.products[0].stock=3
  data.products[0].price=1.99
  await checkout.submit()
  assert.equal(checkout.data.amount,'5.97')
  data.addresses[0].detail='新地址'
  await checkout.submit()
  assert.equal(checkout.data.address.detail,'新地址')
  assert.equal(data.orders.length,0)
  await Promise.all([checkout.submit(),checkout.submit()])
  assert.equal(data.orders.length,1)
  assert.equal(data.orders[0].status,'DEMO')
  assert.equal(data.orders[0].totalPrice,5.97)
  assert.deepEqual(S.readCart().map(p=>p._id),['p1'])
  const direct=load('checkout')
  direct.direct='p2'
  await direct.load()
  await direct.submit()
  assert.equal(data.orders.length,2)
  assert.equal(S.readCart().length,1)
  const orders=load('orders')
  await orders.load()
  assert.equal(orders.data.orders[0].statusText,'模拟订单')
  const order=load('order')
  order.id='new0'
  await order.load()
  await order.repurchase()
  assert.equal(S.readCart().length,2)
  assert.equal(S.readCart()[1].count,3)
  const product=load('product')
  product.id='p2'
  await product.load()
  await product.favorite()
  assert.equal(data.favorites.length,1)
  const favorites=load('favorites')
  await favorites.load()
  assert.equal(favorites.data.products[0]._id,'p2')
  const profile=load('profile')
  await profile.onShow()
  assert.deepEqual(profile.data.stats.map(s=>s.value),[1,4,2])
  await favorites.remove(tap('new0'))
  assert.equal(data.favorites.length,0)
  await cart.onShow()
  cart.edit()
  cart.toggleAll()
  await cart.remove()
  assert.equal(S.readCart().length,0)
  app.globalData.openid=''
  app.onLaunch()
  assert.equal(await app.session(),'user1')
  app.logout()
  assert.equal(await app.session(),'')
  console.log('Passed: pagination, literal search, stock limits, selection, login, address, price and stock changes, duplicate submit, simulated checkout, direct purchase, order history, reorder, favorites, counts, bulk remove, session restore and logout.')
}
test().catch(e=>{console.error(e,messages);process.exitCode=1})
