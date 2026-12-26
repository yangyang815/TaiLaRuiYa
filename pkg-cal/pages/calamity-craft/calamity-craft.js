// 灾厄合成树：搜索配方 → 树渲染（折叠/展开 + 已有标记 + 缺料清单，对齐原版 craft 交互）
const R = require("../../data/calamity-recipes")
const cal = require("../../data/calamity-items")
const ICONS = require("../../data/calamity-item-icons")

const byId = {}
const byN = {}
cal.items.forEach((i) => { byId[i.id] = i; byN[i.n] = i })

function displayName(id) {
  const e = byId[id]
  if (e) return e.n
  return R.NAMES[id] || id
}
function findRecipe(id) {
  return R.RECIPES.find((r) => r.result === id)
}
Page({
  data: {
    statusBarHeight: 20,
    capsuleRight: 100,
    themeClass: "",
    kw: "",
    list: [],
    rows: null,
    target: null,
    altRecipes: [],
    haveChips: [],
    missing: []
  },
  _have: {},
  _root: null,
  onLoad (opts) {
    const app = getApp()
    this.setData({
      statusBarHeight: (app.globalData.sys && app.globalData.sys.statusBarHeight) || 20,
      capsuleRight: app.globalData.capsuleRight || 100,
      themeClass: app.themeClass(),
      list: R.RECIPES.map((r) => ({ result: r.result, name: r.name, stationCn: R.STATIONS[r.station] || r.station, icon: ICONS[r.result] || "" }))
    })
    wx.setNavigationBarTitle && wx.setNavigationBarTitle({ title: "灾厄合成树" })
    if (opts && opts.id && findRecipe(opts.id)) this.openTree(opts.id)
  },
  onShow () {
    const app = getApp()
    this.setData({ themeClass: app.themeClass() })
  },
  onInput (e) {
    const kw = (e.detail.value || "").trim()
    this.setData({ kw: kw })
    this.filterList(kw)
  },
  filterList (kw) {
    let list = R.RECIPES
    if (kw) list = R.RECIPES.filter((r) => r.name.indexOf(kw) >= 0 || r.result.indexOf(kw.toLowerCase()) >= 0 || (R.NAMES[r.result] || "").indexOf(kw) >= 0)
    this.setData({ list: list.map((r) => ({ result: r.result, name: r.name, stationCn: R.STATIONS[r.station] || r.station, icon: ICONS[r.result] || "" })), rows: null, target: null })
  },
  onPick (e) {
    this.openTree(e.currentTarget.dataset.id)
  },
  openTree (id) {
    const alts = R.RECIPES.filter((r) => r.result === id)
    const rec = alts[0]
    if (!rec) return
    this._have = {}
    this._root = this.buildTree(id, 0)
    this.rebuild()
    this.setData({ target: { id: id, name: displayName(id), icon: ICONS[id] || "" }, altRecipes: alts.slice(1).map((r) => ({ stationCn: R.STATIONS[r.station] || r.station })) })
    wx.vibrateShort && wx.vibrateShort({ type: "light" })
  },
  buildTree (id, depth) {
    depth = depth || 0
    const rec = findRecipe(id)
    const node = {
      id: id,
      name: displayName(id),
      icon: ICONS[id] || "",
      depth: depth,
      count: 1,
      station: rec ? R.STATIONS[rec.station] || rec.station : "",
      craftable: !!rec,
      inBook: !!byId[id],
      kids: [],
      collapsed: depth >= 2,
      status: this._have[id] ? "have" : ""
    }
    if (rec && depth < 5) {
      node.kids = rec.ingredients.map((g) => {
        const k = this.buildTree(g.id, depth + 1)
        k.count = g.count
        return k
      })
    }
    return node
  },
  flatten (node, out) {
    out.push({
      id: node.id,
      name: node.name,
      icon: node.icon,
      depth: node.depth,
      count: node.count,
      station: node.station,
      craftable: node.craftable,
      inBook: node.inBook,
      hasKids: (node.kids || []).length > 0,
      collapsed: !!node.collapsed,
      status: node.status,
      obtain: byId[node.id] ? (byId[node.id].ob || "") : ""
    })
    if (!node.collapsed) (node.kids || []).forEach((k) => this.flatten(k, out))
    return out
  },
  rebuild () {
    const flat = this.flatten(this._root, [])
    const chips = []
    const miss = []
    const seen = {}
    const walk = (node) => {
      if (this._have[node.id]) chips.push({ id: node.id, name: node.name })
      if (!this._have[node.id] && (!node.craftable || !(node.kids || []).length) && node.depth > 0) {
        if (!seen[node.id]) { seen[node.id] = 1; miss.push({ id: node.id, name: node.name }) }
      }
      ;(node.kids || []).forEach(walk)
    }
    walk(this._root)
    this.setData({ rows: flat, haveChips: chips, missing: miss })
  },
  onRowTap (e) {
    const index = e.currentTarget.dataset.index
    const row = this.data.rows[index]
    if (!row || !row.hasKids) return
    const walk = (node) => {
      if (node.depth === row.depth && node.id === row.id && (node.kids || []).length) {
        node.collapsed = !node.collapsed
        return true
      }
      return (node.kids || []).some(walk)
    }
    walk(this._root)
    this.rebuild()
    wx.vibrateShort && wx.vibrateShort({ type: "light" })
  },
  rowToTarget (e) {
    const index = e.currentTarget.dataset.index
    const row = this.data.rows[index]
    if (row && row.craftable) this.openTree(row.id)
  },
  onAddHave (e) {
    const index = e.currentTarget.dataset.index
    const row = this.data.rows[index]
    if (!row) return
    this._have[row.id] = true
    this.rebuild()
    wx.vibrateShort && wx.vibrateShort({ type: "light" })
  },
  onRemoveHave (e) {
    const id = e.currentTarget.dataset.id
    if (id) delete this._have[id]
    this.rebuild()
  },
  onNodeTap (e) {
    const id = e.currentTarget.dataset.id
    if (byId[id]) wx.navigateTo({ url: "/pkg-cal/pages/calamity-item-detail/calamity-item-detail?id=" + id })
  },
  back () {
    const pages = getCurrentPages()
    if (pages.length > 1) wx.navigateBack()
    else wx.switchTab({ url: "/pages/home/home" })
  },
  noop () {}
})
