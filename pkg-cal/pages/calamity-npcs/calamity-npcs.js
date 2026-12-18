// 灾厄 NPC 图鉴（三期 P0，布局对齐原版图鉴：名册列表 + 半屏详情弹窗）
const npcsData = require("../../data/calamity-npcs")

// 各 NPC 主题色（列表图标辉光与弹窗头图辉光）
const GLOW = {
  seaking: "#4AC8E8",
  salesman: "#E8B84A",
  bandit: "#9CB0D8",
  archmage: "#8FD8FF",
  witch: "#FF6A4A"
}

Page({
  data: {
    statusBarHeight: 20,
    capsuleRight: 100,
    themeClass: "",
    intro: npcsData.intro,
    npcs: [],
    other: npcsData.other,
    ver: npcsData.ver,
    cur: null,
    imgErr: {}
  },
  onLoad () {
    const app = getApp()
    const npcs = npcsData.npcs.map((n) => Object.assign({}, n, {
      glow: GLOW[n.id] || "#E85555",
      sub: n.shop.length ? "商店货单 " + n.shop.length + " 件" : "附魔 · 起掘服务"
    }))
    this.setData({
      statusBarHeight: (app.globalData.sys && app.globalData.sys.statusBarHeight) || 20,
      capsuleRight: app.globalData.capsuleRight || 100,
      themeClass: app.themeClass(),
      npcs: npcs
    })
    wx.setNavigationBarTitle && wx.setNavigationBarTitle({ title: "灾厄NPC图鉴" })
  },
  onShow () {
    const app = getApp()
    this.setData({ themeClass: app.themeClass() })
  },
  onNpc (e) {
    const id = e.currentTarget.dataset.id
    const n = this.data.npcs.find((x) => x.id === id)
    if (!n) return
    this.setData({ cur: n })
    wx.vibrateShort && wx.vibrateShort({ type: "light" })
  },
  onImgErr (e) {
    const id = e.currentTarget.dataset.id
    if (!id || this.data.imgErr[id]) return
    const imgErr = Object.assign({}, this.data.imgErr)
    imgErr[id] = true
    this.setData({ imgErr: imgErr })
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
