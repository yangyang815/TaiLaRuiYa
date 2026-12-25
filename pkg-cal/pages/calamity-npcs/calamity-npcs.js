// 灾厄 NPC 图鉴（三期 P0，布局对齐原版图鉴：名册列表 + 半屏详情弹窗）
const npcsData = require("../../data/calamity-npcs")
const calItems = require("../../data/calamity-items")
const vanItems = require("../../../data/items")

// 商品名 → 图鉴条目映射（灾厄优先，原版兜底）：命中即可点击跳转
const norm = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9\u4e00-\u9fa5]/g, "")
const BYNAME = {}
calItems.items.forEach((i) => {
  BYNAME[norm(i.n)] = { id: i.id, where: "cal" }
  BYNAME[norm(i.en)] = { id: i.id, where: "cal" }
})
vanItems.forEach((i) => {
  if (!BYNAME[norm(i.n)]) BYNAME[norm(i.n)] = { id: i.id, where: "van" }
  if (i.en && !BYNAME[norm(i.en)]) BYNAME[norm(i.en)] = { id: i.id, where: "van" }
})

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
      sub: n.shop.length ? "商店货单 " + n.shop.length + " 件" : "附魔 · 起掘服务",
      shop: n.shop.map((g) => {
        const m = BYNAME[norm(g.n)]
        return Object.assign({}, g, m ? { iid: m.id, where: m.where } : {})
      })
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
  onShopTap (e) {
    // 售卖商品跳图鉴：灾厄命中 → 灾厄详情页；原版命中 → 原版详情页
    const id = e.currentTarget.dataset.id
    const where = e.currentTarget.dataset.where
    if (!id) return
    wx.vibrateShort && wx.vibrateShort({ type: "light" })
    if (where === "cal") wx.navigateTo({ url: "/pkg-cal/pages/calamity-item-detail/calamity-item-detail?id=" + id })
    else wx.navigateTo({ url: "/pages/detail/detail?id=" + id })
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
