const S = require('../../lib/shop')
const blank = () => ({name:'',phone:'',region:'',detail:'',isDefault:false})
Page({
  ...S.actions,
  data:{list:[],form:blank(),loading:true},
  onLoad(options) {
    this.mode = options.mode
    this.setData({choosing:!!options.mode})
    this.load()
  },
  async load() {
    try {
      const list = await S.addresses()
      this.setData({list,error:false})
    } catch (e) { this.setData({error:true}) }
    finally { this.setData({loading:false}) }
  },
  edit(e) {
    const row = this.data.list[e.currentTarget.dataset.index]
    this.setData({form:row ? {...row} : {...blank(),isDefault:!this.data.list.length},editing:true})
  },
  close() { this.setData({editing:false}) },
  update(e) {
    const name = e.currentTarget.dataset.field
    const v = e.detail.value
    this.setData({['form.'+name]:Array.isArray(v)?v.join(''):v})
  },
  async unmark(except) {
    const others = this.data.list.filter(a=>a.isDefault && a._id!==except)
    for (const a of others) await S.db.collection('addresses').doc(a._id).update({data:{isDefault:false}})
  },
  async save() {
    if (this.data.busy) return
    const form = this.data.form
    const {isDefault,_id} = form
    const userId = getApp().globalData.openid
    if (!userId) return S.toast('请先登录')
    const data = {userId,isDefault}
    for (const key of ['name','phone','region','detail']) {
      data[key]=String(form[key] || '').trim()
      if (!data[key]) return S.toast('请完整填写收货信息')
    }
    if (!/^1\d{10}$/.test(data.phone)) return S.toast('请填写 11 位手机号')
    this.setData({busy:true})
    try {
      const col = S.db.collection('addresses')
      let id = _id
      if (id) await col.doc(id).update({data})
      else id = (await col.add({data:{...data,createTime:new Date()}}))._id
      if (isDefault) await this.unmark(id)
      this.close()
      await this.load()
      if (this.mode) await this.chooseRow({...data,_id:id})
      else S.toast('地址已保存')
    } catch(e) { S.toast('保存失败，请重试') }
    finally { this.setData({busy:false}) }
  },
  async chooseRow(a) {
    if (this.mode==='default') {
      await this.setDefault(a)
    } else if (this.mode==='select') {
      this.getOpenerEventChannel().emit('picked',a)
    } else return
    wx.navigateBack()
  },
  async pick(e) {
    const a = this.data.list[e.currentTarget.dataset.index]
    if (!this.mode) return this.edit(e)
    try { await this.chooseRow(a) } catch(e) { S.toast('选择失败，请重试') }
  },
  async setDefault(a) {
    if (!a.isDefault) await S.db.collection('addresses').doc(a._id).update({data:{isDefault:true}})
    await this.unmark(a._id)
  },
  async makeDefault(e) {
    try { await this.setDefault(this.data.list[e.currentTarget.dataset.index]); await this.load() }
    catch(e) { S.toast('设置失败，请重试') }
  },
  async remove(e) {
    if (!await S.confirm('删除地址','确定删除这条收货地址吗？','删除')) return
    try {
      await S.db.collection('addresses').doc(e.currentTarget.dataset.id).remove()
      await this.load()
    } catch(e) { S.toast('删除失败，请重试') }
  }
})
