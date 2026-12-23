const S = require('./shop')
const kinds = [
  [/水果|鲜果|瓜果|果品/,'Apple','#fff0e8'], [/蔬|菜/,'Salad','#e7f6df'],
  [/海|水产|鱼|虾/,'Fish','#e5f4fc'], [/肉|牛排|猪|羊/,'Beef','#ffece8'],
  [/奶|乳/,'Milk','#e9f4ff'], [/蛋/,'Egg','#fff3db'], [/禽|鸡/,'Drumstick','#ffecdc'],
  [/粮|油|米|面/,'Wheat','#fff6d9'], [/冰|冻/,'IceCreamBowl','#edf3ff'],
  [/饮|酒/,'CupSoda','#fff4df'], [/零食|休闲/,'Cookie','#fff0dc']
]
function decorate(c) {
  const [,icon,bg] = kinds.find(k => k[0].test(c.name)) || [null,'CookingPot','#eaf6ec']
  return {...c,icon,bg}
}
module.exports = function catalog(home) {
  return {
    ...S.actions,
    data: { home, cats:[], quick:[], products:[], active:'all', sort:'', keyword:'', draft:'',
      history:[], counts:{}, more:true, loading:true, searching:false, address:'' },
    onLoad() { this.fetchCats() },
    async onShow() {
      this.updateCounts()
      const global = getApp().globalData
      const active = global.category
      if (!home && active) {
        delete global.category
        this.setData({active, sort:'', keyword:'', draft:'', searching:false})
      }
      if (!this.started || (!home && active)) this.load()
      if (home) this.fetchAddress()
      await getApp().session()
      this.updateCounts()
    },
    async fetchAddress() {
      try {
        const [a] = await S.addresses()
        this.setData({address:a ? a.region + a.detail : ''})
      } catch (e) { this.setData({address:''}) }
    },
    async chooseAddress() {
      if (await S.requireLogin()) wx.navigateTo({url:'/pages/address/address?mode=default'})
    },
    async fetchCats() {
      try {
        const cats = []
        let rows
        do {
          rows = (await S.db.collection('categories').orderBy('sort','asc').skip(cats.length).limit(20).get()).data
          cats.push(...rows.map(decorate))
        } while (rows.length === 20)
        this.setData({cats,quick:cats.slice(0,4),catError:false})
      } catch (e) { this.setData({catError:true}) }
    },
    async load(append=false) {
      if (append && (this.data.loading || !this.data.more || this.data.error)) return
      const seq = this.seq = (this.seq || 0) + 1
      this.started = true
      const {keyword,active,sort} = this.data
      const before = append ? this.data.products : []
      this.setData({ loading:true, error:false, ...(append ? {} : {products:[], top:this.data.top === 0 ? 0.01 : 0}) })
      try {
        const where = {isOnSale:true}
        if (active !== 'all') where.categoryId = active
        if (keyword) where.name = S.db.RegExp({regexp:keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),options:'i'})
        const res = await S.db.collection('products').where(where)
          .orderBy(sort ? 'price' : 'name',sort || 'asc').orderBy('_id','asc')
          .skip(before.length).limit(12).get()
        if (seq === this.seq) this.setData({products:before.concat(res.data.map(S.goods)),more:res.data.length===12})
      } catch (e) {
        if (seq === this.seq) this.setData({error:true})
      } finally {
        if (seq === this.seq) this.setData({loading:false})
      }
    },
    onReachBottom() { if (home) this.load(true) },
    next() { this.load(true) },
    retry() { this.load() },
    retryMore() { this.setData({error:false}); this.load(true) },
    async onPullDownRefresh() {
      await Promise.all([this.fetchAddress(),this.fetchCats(),this.load()])
      wx.stopPullDownRefresh()
    },
    select(e) {
      const active = e.currentTarget.dataset.id || 'all'
      if (home) return S.category(active)
      this.setData({active,keyword:'',draft:'',searching:false})
      this.load()
    },
    fruits() {
      const fruit = this.data.cats.find(c => c.icon === 'Apple')
      S.category(fruit && fruit._id)
    },
    sortBy(e) {
      this.setData({sort:e.currentTarget.dataset.price ? (this.data.sort==='asc'?'desc':'asc') : ''})
      this.load()
    },
    start() { this.setData({searching:true,history:wx.getStorageSync('searchHistory')||[]}) },
    input(e) { this.setData({draft:e.detail.value}) },
    cancel() { this.setData({draft:this.data.keyword,searching:false}) },
    clearHistory() { wx.removeStorageSync('searchHistory'); this.setData({history:[]}) },
    clear() { this.searchFor('') },
    search(e) { this.searchFor((e.currentTarget.dataset.term || e.detail.value || this.data.draft).trim()) },
    searchFor(keyword) {
      if (keyword) wx.setStorageSync('searchHistory',[keyword,...this.data.history.filter(v=>v!==keyword)].slice(0,8))
      this.setData({keyword,draft:keyword,searching:false,active:'all'})
      wx.hideKeyboard()
      if (home) wx.pageScrollTo({scrollTop:0,duration:0})
      this.load()
    }
  }
}
