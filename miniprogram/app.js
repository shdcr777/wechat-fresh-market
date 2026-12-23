App({
  globalData: { openid: '', userInfo: null },
  onLaunch() {
    if (!wx.cloud) return wx.showModal({ title: '请更新微信后重试', showCancel: false })
    wx.cloud.init({ env: require('./env.local').env, traceUser: true })
    if (wx.getStorageSync('openid')) this.login().catch(() => {})
  },
  login() {
    if (this.globalData.openid) return Promise.resolve(this.globalData.openid)
    if (this.pending) return this.pending
    this.pending = wx.cloud.callFunction({ name: 'login' }).then(({result}) => {
      const id = result && result.openid
      if (!id) throw new Error('登录失败')
      const saved = wx.getStorageSync('openid')
      if (saved && saved !== id) {
        wx.removeStorageSync('userInfo')
        wx.removeStorageSync('cart')
        wx.removeStorageSync('history')
      }
      this.globalData.userInfo = wx.getStorageSync('userInfo') || {}
      this.globalData.openid = id
      wx.setStorageSync('openid', id)
      return id
    }).finally(() => { this.pending = null })
    return this.pending
  },
  async session() {
    if (this.pending) await this.pending.catch(() => {})
    return this.globalData.openid
  },
  logout() {
    this.globalData.openid = ''
    this.globalData.userInfo = null
    ;['openid','userInfo','cart','history','searchHistory'].forEach(k => wx.removeStorageSync(k))
  }
})

