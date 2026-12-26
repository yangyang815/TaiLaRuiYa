// 灾厄难度模式说明页（复仇/死亡，对照官方 Wiki 核对）
const modes = require("../../data/calamity-modes")

Page({
  data: {
    statusBarHeight: 20,
    capsuleRight: 100,
    themeClass: "",
    intro: modes.intro,
    levels: modes.levels,
    rev: modes.rev,
    death: modes.death,
    faq: modes.faq,
    ver: modes.ver
  },
  onLoad () {
    const app = getApp()
    this.setData({
      statusBarHeight: (app.globalData.sys && app.globalData.sys.statusBarHeight) || 20,
      capsuleRight: app.globalData.capsuleRight || 100,
      themeClass: app.themeClass()
    })
    wx.setNavigationBarTitle && wx.setNavigationBarTitle({ title: "难度模式" })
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
