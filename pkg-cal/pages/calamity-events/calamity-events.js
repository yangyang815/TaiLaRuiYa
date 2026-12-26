// 灾厄事件图鉴：分类列表 + 半屏详情（复用 NPC 图鉴结构）
const evData = require("../../data/calamity-events")

Page({
  data: {
    statusBarHeight: 20,
    capsuleRight: 100,
    themeClass: "",
    intro: evData.intro,
    cats: evData.cats,
    groups: evData.groups,
    events: evData.events,
    cur: null,
    catIndex: 0
  },
  onLoad () {
    const app = getApp()
    this.setData({
      statusBarHeight: (app.globalData.sys && app.globalData.sys.statusBarHeight) || 20,
      capsuleRight: app.globalData.capsuleRight || 100,
      themeClass: app.themeClass()
    })
    wx.setNavigationBarTitle && wx.setNavigationBarTitle({ title: "灾厄事件图鉴" })
  },
  onShow () {
    const app = getApp()
    this.setData({ themeClass: app.themeClass() })
  },
  onCat (e) {
    const i = e.currentTarget.dataset.i
    this.setData({ catIndex: i })
  },
  onEvent (e) {
    const id = e.currentTarget.dataset.id
    const ev = evData.events[id]
    if (!ev) return
    this.setData({ cur: { id: id, n: ev.n, en: ev.en, intro: ev.intro, points: ev.points, drops: ev.drops } })
    wx.vibrateShort && wx.vibrateShort({ type: "light" })
  },
  closeSheet () {
    this.setData({ cur: null })
  },
  noop () {},
  back () {
    const pages = getCurrentPages()
    if (pages.length > 1) wx.navigateBack()
    else wx.switchTab({ url: "/pages/home/home" })
  }
})
