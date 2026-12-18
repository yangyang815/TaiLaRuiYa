// 宫格自定义排序验证（冷进程）——注意：store.get 不做 JSON.parse，storage 值须为对象
global.__preset = { order: ["catalog", "calamity", "boss"] }
global.wx = {
  getStorageSync: (k) => (k === "terr_grid" ? global.__preset : ""),
  setStorageSync: () => {},
  getWindowInfo: () => ({ statusBarHeight: 20, windowWidth: 375, windowHeight: 700 })
}
global.Page = (cfg) => { global.__home = cfg }
global.App = () => {}
global.getApp = () => ({ globalData: { sys: { statusBarHeight: 20, windowWidth: 375, windowHeight: 700 }, navTop: 64, theme: "dark" }, themeClass: () => "" })
global.getCurrentPages = () => []
require("../pages/home/home.js")
const cfg = global.__home
cfg.setData = (d) => Object.assign(cfg.data, d)
cfg.onLoad()
const top3 = cfg.data.grid.slice(0, 3).map((x) => x.k).join(" → ")
console.log("自定义 order 冷启动前三项:", top3)
console.log(top3.startsWith("catalog → calamity → boss") ? "✓ 尊重用户自定义排序（灾厄不强制置顶）" : "✗ 仍强制置顶")
process.exit(0)
