const BT = require("../../utils/back-top-behavior");
const dex = require("../../utils/dex");
const store = require("../../utils/store");
const ads = require("../../utils/ads");
const CATS = [
  { k: "", n: "全部" },
  { k: "progress", n: "流程" },
  { k: "class", n: "职业" },
  { k: "build", n: "建造" },
  { k: "event", n: "事件" }
];
const CAT_NAME = { progress: "流程", class: "职业", build: "建造", event: "事件" };
Page({
  behaviors: [BT],
  onAdError(e) {
    console.warn("[strategy] 原生模板广告错误:", (e && e.detail && e.detail.errMsg) || e);
  },
  onPageScroll(e) {
    const show = e && e.scrollTop > 600;
    if (show !== this.data.showBackTop) this.setData({ showBackTop: show });
  },
  data: {
    statusBarHeight: 20,
    themeClass: "",
    mode: "list",
    cat: "",
    cats: CATS,
    list: [],
    s: null,
    relEntries: [],
    fav: false
  },
  onLoad(opts) {
    const app = getApp();
    this.setData({
      statusBarHeight: (app.globalData.sys && app.globalData.sys.statusBarHeight) || 20,
      capsuleRight: app.globalData.capsuleRight || 100,
      themeClass: app.themeClass(),
      cat: opts.cat || ""
    });
    if (opts.id) this.openDetail(opts.id);
    else this.loadList();
  },
  loadList() {
    this.setData({
      mode: "list",
      list: dex.strats
        .filter((s) => !this.data.cat || s.cat === this.data.cat)
        .map((s) => ({
          id: s.id,
          title: s.title,
          summary: s.summary,
          time: s.time,
          catName: CAT_NAME[s.cat],
          artId: s.cover || "stone"
        }))
    });
  },
  onCat(e) {
    this.setData({ cat: e.currentTarget.dataset.k });
    this.loadList();
  },
  open(e) {
    this.openDetail(e.currentTarget.dataset.id);
  },
  openDetail(id) {
    const s = dex.strats.find((x) => x.id === id);
    if (!s) return;
    wx.setNavigationBarTitle({ title: "泰拉瑞亚攻略·" + s.title });
    const CAREER = require("../../data/career");
    const clsInfo = s.cls ? CAREER.CLASSES.find((c) => c.id === s.cls) : null;
    this.setData({
      mode: "detail",
      s: {
        id: s.id,
        title: s.title,
        summary: s.summary,
        time: s.time,
        catName: CAT_NAME[s.cat],
        artId: s.cover || "stone",
        cls: s.cls || "",
        clsName: clsInfo ? clsInfo.name : "",
        clsIcon: clsInfo ? clsInfo.icon : "",
        steps: s.steps.map((x, i) => ({ i: i + 1, t: x.t, d: x.d })),
        tips: s.tips
      },
      relEntries: s.related
        .map((r) => {
          const e = dex.byId[r.id];
          if (!e) return null;
          return { id: r.id, type: r.type, name: e.name, artId: e.artId, glow: e.glow };
        })
        .filter(Boolean),
      fav: store.isFav("strat_" + id)
    });
  },
  goCareerPath() {
    const store = require("../../utils/store");
    store.setCareerCls(this.data.s.cls);
    wx.navigateTo({ url: "/pkgA-tool/pages/careerpath/careerpath" });
  },
  back() {
    if (this.data.mode === "detail") this.loadList();
    else wx.navigateBack();
  },
  onRel(e) {
    const { id: id, type: type } = e.currentTarget.dataset;
    if (type === "strategy") this.openDetail(id);
    else dex.go(id, type);
  },
  toggleFav() {
    const added = store.toggleFav("strat_" + this.data.s.id, "strategy");
    this.setData({ fav: added });
    wx.showToast({ title: added ? "已收藏" : "已取消收藏", icon: "none" });
  },
  onUnload() {
    // 内容消费完成返回 → 插屏时机（频控见 utils/ads.js）
    ads.maybeShow("strategy");
  },
  onAdError(e) {
    console.warn("[ad] 流程攻略 广告加载失败:", (e && e.detail && e.detail.errMsg) || e);
  },
  onShareAppMessage() {
    const s = this.data.s;
    return {
      title: s ? s.title + " · 泰拉瑞亚攻略免费看" : "泰拉瑞亚攻略合集",
      path: s ? "/pages/strategy/strategy?id=" + s.id : "/pages/strategy/strategy"
    };
  },
  onShareTimeline() {
    const s = this.data.s;
    if (this.data.mode === "detail" && s) {
      return { title: s.title + " · 泰拉瑞亚攻略", query: "id=" + s.id };
    }
    return { title: "泰拉瑞亚冒险攻略合集 · 从开荒到毕业" };
  }
});
