// 灾厄 NPC 图鉴（三期 P0）
const npcsData = require("../../data/calamity-npcs")

Page({
  data: {
    statusBarHeight: 20,
    capsuleRight: 100,
    themeClass: "",
    intro: npcsData.intro,
    npcs: npcsData.npcs,
    other: npcsData.other,
    ver: npcsData.ver
  },
  onLoad () {
    const app = getApp()
    this.setData({
      statusBarHeight: (app.globalData.sys && app.globalData.sys.statusBarHeight) || 20,
      capsuleRight: app.globalData.capsuleRight || 100,
      themeClass: app.themeClass()
    })
    wx.setNavigationBarTitle && wx.setNavigationBarTitle({ title: "灾厄NPC图鉴" })
  },
  onShow () {
    const app = getApp()
    this.setData({ themeClass: app.themeClass() })
  },
  back () {
    const pages = getCurrentPages()
    if (pages.length > 1) wx.navigateBack()
    else wx.switchTab({ url: "/pages/home/home" })
  }
})
