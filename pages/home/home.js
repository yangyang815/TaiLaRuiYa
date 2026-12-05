const dex = require("../../utils/dex");
const fmt = require("../../utils/fmt");
const store = require("../../utils/store");
const achv = require("../../utils/achievements");
const remoteMsg = require("../../utils/remote-msg");
const track = require("../../utils/track");
const ads = require("../../utils/ads");
const { startClock: startClock } = require("../../utils/clock");
const bossGuides = require("../../data/bossGuides");
const catSearch = require("../../utils/catalog-search");
const wikiCraft = require("../../utils/wiki-craft");
const GRID = [
  { k: "boss", n: "Boss大全", art: "boss_eye_cthulhu", go: "list?type=boss" },
  { k: "mon", n: "怪物图鉴", art: "m_zombie", go: "codex:mon" },
  { k: "npc", n: "NPC图鉴", art: "npc_nurse", go: "codex:npc" },
  { k: "seed", n: "特殊种子", art: "seed_zenith", url: "/pkgB-guide/pages/worldseeds/worldseeds" },
  { k: "craft", n: "合成表", art: "tab_anvil_on", go: "tab:craft" },
  { k: "weapon-rank", n: "武器排行", art: "terra_blade", go: "list?type=weapon-rank" },
  { k: "accessory", n: "饰品推荐", art: "ankh_shield", go: "list?type=accessory" },
  { k: "potion", n: "药水指南", art: "healing_potion", go: "list?type=potion" },
  { k: "progress", n: "流程攻略", art: "copper_pick", go: "strategy:progress" },
  { k: "event", n: "事件大全", art: "boss_skeletron_prime", go: "strategy:event" },
  { k: "class", n: "职业养成", art: "solar_armor", url: "/pkgA-tool/pages/career/career" },
  { k: "build", n: "建造指南", art: "workbench", url: "/pkgA-tool/pages/build/build" }
];
const ENTRIES = [
  { k: "catalog", n: "全物品图鉴", art: "tab_book_on", go: "codex:item" },
  { k: "secrets", n: "隐藏知识库", art: "gel_blue", url: "/pkgB-guide/pages/secrets/secrets" },
  { k: "biomes", n: "生物群系", art: "jungle_spore", url: "/pkgB-guide/pages/biomes/biomes" },
  { k: "prefixes", n: "词条图鉴", art: "npc_goblin", url: "/pkgB-guide/pages/prefixes/prefixes" }
];
const CHALLENGE_DESC = {
  duke_fishron: "水里来火里去的猪形飞龙",
  moon_lord: "月球领主，泰拉世界的最终考验",
  empress_of_light: "迅捷如光的精灵女王",
  wall_of_flesh: "地狱深处的血肉巨墙，肉前终点",
  plantera: "丛林深处暴走的食人花",
  golem: "神庙石像守卫，力量与雷电的化身",
  eye_of_cthulhu: "夜间袭来的克苏鲁之眼",
  skeletron: "地牢门口的诅咒骷髅老人",
  queen_bee: "丛林蜂巢中的蜂群女王",
  king_slime: "史莱姆之雨召唤的黏液之王",
  the_twins: "一对机械魔眼，注视即毁灭",
  destroyer: "钢铁长蛇，贯穿大地",
  lunatic_cultist: "拜月教首领，月光事件的开端",
  deerclops: "独眼巨鹿，寒冬的噩梦"
};
function weekNumber() {
  const now = new Date();
  const day = (now.getDay() + 6) % 7;
  const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - day);
  return Math.floor(monday.getTime() / (7 * 864e5));
}
function weeklyChallenge() {
  const bosses = dex.ALL.filter((e) => e.type === "boss");
  const week = weekNumber();
  const e = bosses[week % bosses.length];
  if (!e) return null;
  return {
    id: e.id,
    name: e.name,
    artId: e.artId,
    glow: e.glow,
    desc: CHALLENGE_DESC[e.id] || "本周的挑战目标，去会一会这位强敌吧"
  };
}
function helloOf(h) {
  if (h >= 6 && h < 12) return "🌅 早上好";
  if (h >= 12 && h < 18) return "☀️ 下午好";
  return "🌙 晚上好";
}
function buildGrid() {
  const g = store.getGrid();
  let list = GRID.concat(ENTRIES).map((x) => ({ ...x }));
  if (g.order && g.order.length) {
    const by = {};
    list.forEach((x) => {
      by[x.k] = x;
    });
    const ordered = [];
    g.order.forEach((k) => {
      if (by[k]) {
        ordered.push(by[k]);
        delete by[k];
      }
    });
    Object.keys(by).forEach((k) => ordered.push(by[k]));
    list = ordered;
  } else {
    const use = g.use || {};
    list.sort((a, b) => (use[b.k] || 0) - (use[a.k] || 0));
  }
  const rec = new Set(g.recent || []);
  list.forEach((x) => {
    x.recent = rec.has(x.k);
  });
  return list;
}
function hotTag(e) {
  const alias = dex.aliasOf(e.id);
  if (alias && alias !== e.name) return alias;
  return { boss: "Boss", mon: "敌怪", item: "物品", npc: "NPC", seed: "种子" }[e.type] || "热门";
}
const HOT_CATS = [
  { k: "all", n: "全部" },
  { k: "item", n: "物品" },
  { k: "boss", n: "Boss" },
  { k: "strategy", n: "攻略" }
];
const STRAT_TAG = { progress: "流程", class: "职业", build: "建造", event: "事件", boss: "专题" };
const TREND_META = {
  up: ["↑🔥", "t-up"],
  down: ["↓", "t-down"],
  flat: ["—", "t-flat"],
  new: ["NEW", "t-new"]
};
const RECENT_META = {
  item: { ico: "🗡️", label: "物品" },
  npc: { ico: "🧙", label: "NPC" },
  mon: { ico: "👾", label: "敌怪" },
  boss: { ico: "👑", label: "Boss" },
  seed: { ico: "🌱", label: "种子" },
  strategy: { ico: "📖", label: "攻略" }
};
function buildSlides(weekly) {
  const slides = [
    {
      k: "ver",
      ico: "📢",
      tag: "版本更新",
      title: "2.0 大版本更新！",
      sub: "图鉴扩容至6500+ · 全面中文化",
      artId: "zenith",
      glow: "#FFB300",
      go: "msgs"
    },
    weekly
      ? {
          k: "weekly",
          ico: "🏆",
          tag: "本周挑战",
          title: weekly.name,
          sub: weekly.desc,
          artId: weekly.artId,
          glow: weekly.glow,
          go: "weekly"
        }
      : null,
    {
      k: "guide",
      ico: "🆕",
      tag: "新手指南",
      title: "12篇从萌新到通关",
      sub: "创建世界 · 第一天生存 · 挖矿建家",
      artId: "npc_guide",
      glow: "#4CE0E0",
      go: "guide"
    },
    {
      k: "bossguide",
      ico: "📖",
      tag: "深度攻略",
      title: Object.keys(bossGuides.GUIDES).length + " 个 Boss 图文攻略",
      sub: "打法准备 · 攻击方式 · 掉落一应俱全",
      artId: "boss_moon_lord",
      glow: "#B06BE0",
      go: "bossguide"
    }
  ];
  return slides.filter(Boolean);
}
// 灾厄专区悬浮球初始位置：优先读本地记忆（store.calFab，用户上次拖放点），越界则回退默认右下
function fabInitPos(sys) {
  const sw = (sys && sys.windowWidth) || 375;
  const sh = (sys && sys.windowHeight) || 700;
  const size = sw * 0.128; // 96rpx 换算 px（与 wxss 尺寸一致）
  const topMin = ((sys && sys.statusBarHeight) || 20) + 56; // 避开导航/胶囊区
  let x = sw - size - 12;
  let y = sh - 190; // 默认落在 tabBar 上方
  const saved = store.getCalFab();
  if (saved) {
    x = saved.x;
    y = saved.y;
  }
  x = Math.min(Math.max(x, FAB_MARGIN), sw - size - FAB_MARGIN);
  y = Math.min(Math.max(y, topMin), Math.max(topMin, sh - 130 - size)); // 底部避开 tabBar
  return { x: Math.round(x), y: Math.round(y), sw: sw, sh: sh, topMin: topMin };
}
const FAB_MARGIN = 8;

Page({
  data: {
    statusBarHeight: 20,
    navTop: 64,
    fabX: -99,
    fabY: -99,
    fabShow: false,
    fabSW: 375,
    fabSH: 700,
    fabTopMin: 80,
    fabMenu: false,
    themeClass: "",
    daytime: false,
    greet: "",
    hello: "",
    clock: "",
    dateStr: "",
    hasMsgs: false,
    achvN: 0,
    stars: [],
    weekly: null,
    grid: [],
    gridOpen: false,
    hasCustom: false,
    dragging: false,
    snapping: false,
    hot: [],
    hotCats: HOT_CATS,
    hotCat: "all",
    version: "1.4.5",
    slides: [],
    slideCur: 0,
    recents: [],
    searchKw: "",
    searchFocus: false,
    searchPanel: null,
    hist: [],
    hotWords: [],
    posterShow: false,
    posterData: null
  },
  _timer: null,
  _drag: null,
  _touchActive: false,
  onLoad() {
    const app = getApp();
    const hour = new Date().getHours();
    const daytime = hour >= 6 && hour < 18;
    const gs = store.getGrid();
    const weekly = weeklyChallenge();
    const stars = [];
    for (let i = 0; i < 14; i++) {
      stars.push({
        left: (Math.random() * 100).toFixed(1) + "%",
        size: 4 + Math.floor(Math.random() * 5),
        dur: (6 + Math.random() * 8).toFixed(1) + "s",
        delay: -(Math.random() * 12).toFixed(1) + "s",
        op: (0.4 + Math.random() * 0.6).toFixed(2)
      });
    }
    const fab = fabInitPos(app.globalData.sys);
    this.setData({
      statusBarHeight: (app.globalData.sys && app.globalData.sys.statusBarHeight) || 20,
      fabX: fab.x,
      fabY: fab.y,
      fabSW: fab.sw,
      fabSH: fab.sh,
      fabTopMin: fab.topMin,
      fabShow: true,
      navTop: app.globalData.navTop || 64,
      themeClass: app.themeClass(),
      daytime: daytime,
      greet: daytime ? "白昼の泰拉" : "夜幕の泰拉",
      hello: helloOf(hour) + "，冒险者！",
      clock: fmt.fmtClock(new Date()),
      dateStr: fmt.fmtDateCn(new Date()),
      stars: stars,
      weekly: weekly,
      grid: buildGrid(),
      gridOpen: gs.open,
      hasCustom: !!(gs.order && gs.order.length),
      hotDate: dex.hotDate(),
      version: store.getVersion(),
      slides: buildSlides(weekly),
      recents: this.buildRecents(),
      hist: store.getHist(),
      hotWords: dex.hotWordsSafe()
    });
    this._timer = startClock(() => {
      const now = new Date();
      this.setData({
        clock: fmt.fmtClock(now),
        dateStr: fmt.fmtDateCn(now),
        hello: helloOf(now.getHours()) + "，冒险者！"
      });
    });
    // 非首屏任务延后一帧：先让首屏 setData 与渲染走完，再挂角标/热门/搜索预载
    //（We 分析实测首页 onLoad 存在 139ms 长任务，这几项均不阻塞首屏可见内容）
    setTimeout(() => {
      this._biEn = new Set(
        dex.ALL.filter((e) => e.type === "item").map((e) => (e.en || "").toLowerCase())
      );
      this._catPreload();
      // 徽标 + 热门列表合并为一次 setData，减少启动期 IPC 排队
      this.setData({
        hotCat: this.data.hotCat,
        hot: this.buildHot(this.data.hotCat),
        ...this.buildBadges()
      });
      this.bindRemoteMsg();
    }, 0);
  },
  onReady() {
    // 启动耗时埋点：官方 navigation 口径优先（含下载/注入/首屏渲染全过程），
    // 低版本基础库退化为自算 launchTs（onLaunch → 首屏 ready）。按 300ms 一档分桶上报。
    try {
      const app = getApp();
      if (app.globalData._perfDone) return;
      app.globalData._perfDone = true;
      let ms = -1;
      try {
        const nav =
          wx.getPerformance && wx.getPerformance().getEntriesByType("navigation")[0];
        if (nav && nav.duration) ms = nav.duration;
      } catch (e0) {}
      if (ms < 0 && app.globalData.launchTs) ms = Date.now() - app.globalData.launchTs;
      if (ms >= 0) track.event("perf_launch_" + Math.min(9, Math.floor(ms / 300)));
    } catch (e) {}
  },
  buildRecents() {
    return store
      .getRecents()
      .slice(0, 10)
      .map((r) => {
        const e = dex.byId[r.id];
        const meta = RECENT_META[r.type] || RECENT_META.item;
        return {
          id: r.id,
          type: r.type,
          name: e ? e.name : r.id,
          artId: e ? e.artId : "stone",
          glow: e ? e.glow : "#FFD700",
          ico: meta.ico,
          label: meta.label
        };
      })
      .slice(0, 5);
  },
  buildBadges() {
    // 角标三件套合并计算，供启动/onShow 一次 setData 使用
    const th = require("../../utils/theme");
    return {
      hasMsgs: remoteMsg.unreadCount(store.getMsgRead()) > 0,
      achvN: achv.summary().unlocked,
      themeBadge:
        !th.hasSeenTheme() && th.THEMES.some((x) => x.locked && th.getUnlocked().indexOf(x.id) < 0)
    };
  },
  bindRemoteMsg() {
    remoteMsg.refresh((list) => {
      const n = list.filter((m) => m.ts > store.getMsgRead()).length;
      if (n > 0 !== this.data.hasMsgs) this.setData({ hasMsgs: n > 0 });
    });
  },
  buildHot(cat) {
    cat = cat || "all";
    let list;
    if (cat === "strategy") {
      list = dex.hotStrats(4).map((s) => {
        const t = TREND_META[dex.hotStratTrend(s.id)] || TREND_META.flat;
        return {
          id: s.id,
          name: s.title,
          type: "strategy",
          artId: s.cover || "stone",
          glow: "#FFB300",
          tag: STRAT_TAG[s.cat] || "攻略",
          trendIco: t[0],
          trendCls: t[1]
        };
      });
    } else {
      list = dex.hotByCat(4, cat).map((h) => {
        const t = TREND_META[dex.hotTrend(h.id)] || TREND_META.flat;
        return {
          id: h.id,
          name: h.name,
          type: h.type,
          artId: h.artId,
          glow: h.glow,
          tag: hotTag(h),
          trendIco: t[0],
          trendCls: t[1]
        };
      });
    }
    return list;
  },
  loadHot(cat) {
    cat = cat || this.data.hotCat || "all";
    this.setData({ hotCat: cat, hot: this.buildHot(cat) });
  },
  onHotCat(e) {
    const cat = e.currentTarget.dataset.cat;
    if (cat && cat !== this.data.hotCat) this.loadHot(cat);
  },
  onUnload() {
    if (this._timer) {
      this._timer.stop();
      this._timer = null;
    }
    if (this._blurTimer) {
      clearTimeout(this._blurTimer);
      this._blurTimer = null;
    }
  },
  onShow() {
    if (typeof this.getTabBar === "function" && this.getTabBar()) this.getTabBar().init(0);
    const app = getApp();
    if (!this._drag) this.setData({ grid: buildGrid() });
    this.setData({ themeClass: app.themeClass() });
    const weekly = weeklyChallenge();
    if (weekly && (!this.data.weekly || this.data.weekly.id !== weekly.id)) {
      this.setData({ weekly: weekly, slides: buildSlides(weekly) });
    }
    const pending = app.globalData.pendingCodex;
    if (pending) {
      app.globalData.pendingCodex = null;
      wx.switchTab({ url: "/pages/codex/codex" });
    }
    const today = dex.hotDate();
    if (today !== this.data.hotDate) {
      this.setData({ hotDate: today, hotWords: dex.hotWordsSafe() });
      this.loadHot();
    }
    const now = new Date();
    // 回首页的刷新合并为一次 setData（时钟文案 + 历史 + 最近 + 角标）
    const merged = {
      hello: helloOf(now.getHours()) + "，冒险者！",
      clock: fmt.fmtClock(now),
      dateStr: fmt.fmtDateCn(now),
      hist: store.getHist(),
      recents: this.buildRecents(),
      ...this.buildBadges()
    };
    this.setData(merged);
    this.bindRemoteMsg();
  },
  onSearchKw(e) {
    const kw = e.detail.value;
    this.setData({ searchKw: kw });
    if (!kw.trim()) {
      this.setData({ searchPanel: null });
      return;
    }
    const hits = dex.search(kw);
    const items = hits
      .slice(0, 6)
      .map((x) => ({
        id: x.id,
        name: x.name,
        type: x.type,
        artId: x.artId,
        glow: x.glow,
        tag: { boss: "Boss", mon: "敌怪", item: "物品", npc: "NPC", seed: "种子" }[x.type] || "条目"
      }));
    const strats = dex
      .searchStrats(kw)
      .slice(0, 3)
      .map((s) => ({ id: s.id, title: s.title }));
    const recipes = dex
      .recipeSearch(kw)
      .slice(0, 3)
      .map((r) => ({ id: r.id, name: r.name, artId: r.artId }));
    // 惰性 require：fishing 数据（20KB）仅搜索时需要，不进启动注入链
    const fishingHits = require("../../utils/fishing").searchAll(kw).slice(0, 3);
    const guideHits = bossGuides.searchGuides(kw).slice(0, 3);
    this.setData({
      searchPanel: {
        items: items,
        strats: strats,
        recipes: recipes,
        fishingHits: fishingHits,
        guideHits: guideHits,
        catalogHits: [],
        total: hits.length
      }
    });
    const reqId = (this._catReqId = (this._catReqId || 0) + 1);
    catSearch.search(kw, 30).then((hits) => {
      if (reqId !== this._catReqId || !this.data.searchPanel) return;
      this.setData({
        "searchPanel.catalogHits": hits.filter(
          (h) => !(this._biEn && this._biEn.has((h.en || "").toLowerCase()))
        )
      });
    });
  },
  _catPreload() {
    catSearch.load().catch(() => {});
  },
  onSearchFocus() {
    if (this._blurTimer) {
      clearTimeout(this._blurTimer);
      this._blurTimer = null;
    }
    this.setData({ searchFocus: true });
  },
  onSearchBlur() {
    this._blurTimer = setTimeout(() => {
      this.setData({ searchFocus: false });
      this._blurTimer = null;
    }, 260);
  },
  clearSearchKw() {
    this.setData({ searchKw: "", searchPanel: null });
  },
  onHistClear() {
    store.clearHist();
    this.setData({ hist: [] });
  },
  _closePanel() {
    this.setData({ searchKw: "", searchPanel: null, searchFocus: false });
  },
  onPanelItem(e) {
    if (this.data.searchKw.trim()) store.pushHist(this.data.searchKw.trim());
    const id = e.currentTarget.dataset.id;
    this._closePanel();
    dex.go(id);
  },
  onPanelStrat(e) {
    if (this.data.searchKw.trim()) store.pushHist(this.data.searchKw.trim());
    const id = e.currentTarget.dataset.id;
    this._closePanel();
    wx.navigateTo({ url: "/pages/strategy/strategy?id=" + id });
  },
  onPanelRecipe(e) {
    if (this.data.searchKw.trim()) store.pushHist(this.data.searchKw.trim());
    const id = e.currentTarget.dataset.id;
    this._closePanel();
    const app = getApp();
    app.globalData.pendingCraft = id;
    wx.switchTab({ url: "/pages/craft/craft" });
  },
  onPanelFish(e) {
    if (this.data.searchKw.trim()) store.pushHist(this.data.searchKw.trim());
    const kw = e.currentTarget.dataset.kw;
    this._closePanel();
    wx.navigateTo({ url: "/pkgA-tool/pages/fishing/fishing?kw=" + encodeURIComponent(kw) });
  },
  onPanelCatalog(e) {
    if (this.data.searchKw.trim()) store.pushHist(this.data.searchKw.trim());
    const f = e.currentTarget.dataset.f;
    this._closePanel();
    getApp().globalData.pendingCatSheet = "cat:" + f;
    wx.switchTab({ url: "/pages/codex/codex" });
  },
  onCatDetailClose() {
    this.setData({ catDetail: null });
  },
  onCatGo(e) {
    const id = e && e.detail && e.detail.id;
    if (!id) return;
    this.setData({ catDetail: null });
    dex.go(id);
  },
  onCatDetailCraft() {
    const t = this.data.catDetail;
    if (!t || !t.en) return;
    this.setData({ catDetail: null });
    getApp().globalData.pendingCraft = t.en;
    wx.switchTab({ url: "/pages/craft/craft" });
  },
  onPanelGuide(e) {
    if (this.data.searchKw.trim()) store.pushHist(this.data.searchKw.trim());
    const id = e.currentTarget.dataset.id;
    this._closePanel();
    wx.navigateTo({ url: "/pages/bossguide/detail?id=" + id });
  },
  onPanelWord(e) {
    const w = e.currentTarget.dataset.w;
    this.setData({ searchKw: w });
    this.onSearchKw({ detail: { value: w } });
  },
  goSearch() {
    const kw = this.data.searchKw.trim();
    if (kw) store.pushHist(kw);
    this.setData({ searchKw: "", searchPanel: null, searchFocus: false, hist: store.getHist() });
    wx.navigateTo({ url: "/pages/search/search" + (kw ? "?kw=" + encodeURIComponent(kw) : "") });
  },
  goMsgs() {
    wx.navigateTo({ url: "/pages/messages/messages" });
  },
  goTheme() {
    wx.navigateTo({ url: "/pages/theme/theme" });
  },
  goFeedback() {
    wx.navigateTo({ url: "/pages/feedback/feedback" });
  },
  // 灾厄专区：点词条进入（气泡由 onFabTap 弹出）；跳转后收起，返回首页时不残留展开态
  goCalamity() {
    this.setData({ fabMenu: false });
    wx.navigateTo({
      url: "/pkg-cal/pages/calamity/calamity",
      fail: () => wx.showToast({ title: "页面打开失败", icon: "none" })
    });
  },
  // 点按悬浮球：弹出/收起「灾厄专区」快捷词条（由 fab.wxs 在非拖动 touchend 时触发）
  onFabTap() {
    this.setData({ fabMenu: !this.data.fabMenu });
  },
  closeFabMenu() {
    if (this.data.fabMenu) this.setData({ fabMenu: false });
  },
  // 悬浮球拖放落位：更新渲染基准 + 本地记忆（下次启动保持原位）；拖走时顺带收起词条
  onFabDrop(p) {
    if (!p || typeof p.x !== "number" || typeof p.y !== "number") return;
    this.setData({ fabX: p.x, fabY: p.y, fabMenu: false });
    store.setCalFab({ x: p.x, y: p.y });
  },
  noop() {},
  goAchv() {
    wx.navigateTo({ url: "/pkgB-guide/pages/achv/achv" });
  },
  onSlideChange(e) {
    this.setData({ slideCur: e.detail.current });
  },
  onSlideTap(e) {
    const slide = this.data.slides[e.currentTarget.dataset.k];
    if (!slide) return;
    if (slide.go === "msgs") this.goMsgs();
    else if (slide.go === "weekly") this.onWeeklyTap();
    else if (slide.go === "guide") this.goGuide();
    else if (slide.go === "bossguide") wx.navigateTo({ url: "/pages/bossguide/bossguide" });
  },
  onRecentTap(e) {
    const id = e.currentTarget.dataset.id;
    const type = e.currentTarget.dataset.type;
    store.pushRecent(id, type);
    dex.go(id, type);
  },
  onRecentsMore() {
    wx.switchTab({ url: "/pages/codex/codex" });
  },
  onWeeklyTap() {
    // 激励视频强意愿场景：查看本周挑战 Boss 前展示（已购去广告用户直接跳过）
    // 策略：完整观看才跳转；中途关闭视为放弃并提示；加载失败提示稍后再试（防断网绕过）
    const go = () => {
      if (this.data.weekly) dex.go(this.data.weekly.id, "boss");
    };
    try {
      const pro = require("./pro");
      if (pro.has("noads")) return go.call(this);
    } catch (pe) {}
    ads.rewarded().then((r) => {
      if (r.ok) return go.call(this);
      wx.showToast({
        title: r.fail ? "视频加载失败，请稍后再试" : "看完视频即可查看深度打法",
        icon: "none"
      });
    });
  },
  onGridTap(e) {
    const item = this.data.grid[e.currentTarget.dataset.index];
    if (!item) return;
    store.tapGrid(item.k);
    if (item.url) {
      wx.navigateTo({ url: item.url });
      return;
    }
    if (item.go.startsWith("list"))
      wx.navigateTo({ url: "/pages/list/list?" + item.go.split("?")[1] });
    else if (item.go.startsWith("codex")) {
      const tab = item.go.split(":")[1];
      getApp().globalData.pendingCodex = { tab: tab };
      wx.switchTab({ url: "/pages/codex/codex" });
    } else if (item.go.startsWith("tab")) wx.switchTab({ url: "/pages/craft/craft" });
    else if (item.go.startsWith("strategy"))
      wx.navigateTo({ url: "/pages/strategy/strategy?cat=" + item.go.split(":")[1] });
  },
  onHotTap(e) {
    dex.go(e.currentTarget.dataset.id, e.currentTarget.dataset.type);
  },
  onHotMore() {
    wx.navigateTo({ url: "/pages/search/search" });
  },
  goGuide() {
    wx.navigateTo({ url: "/pkgB-guide/pages/guide/guide" });
  },
  toggleGrid() {
    const open = !this.data.gridOpen;
    store.toggleGridOpen(open);
    this.setData({ gridOpen: open });
  },
  resetOrder() {
    store.resetGridOrder();
    this.setData({ grid: buildGrid(), hasCustom: false });
    wx.showToast({ title: "已恢复按使用频率排序", icon: "none" });
  },
  onCellTouchStart(e) {
    this._touchActive = true;
    const t = e.touches && e.touches[0];
    if (t) this._lastTouch = { x: t.clientX, y: t.clientY };
    this._press(e, true);
  },
  onCellTouchEnd(e) {
    this._touchActive = false;
    this._press(e, false);
    if (this._drag) this.endDrag();
  },
  onDragStart(e) {
    if (!this.data.gridOpen || this._drag) return;
    const idx = e.currentTarget.dataset.index;
    this.createSelectorQuery()
      .selectAll(".g-cell")
      .boundingClientRect((rects) => {
        if (!rects || rects.length !== this.data.grid.length || !this._touchActive) return;
        const t = this._lastTouch || (e.touches && e.touches[0]);
        if (!t) return;
        this._drag = {
          from: idx,
          to: idx,
          sx: t.x,
          sy: t.y,
          rects: rects,
          off: rects.map(() => ({ dx: 0, dy: 0 }))
        };
        this.setData({ dragging: true, ["grid[" + idx + "].dragging"]: true });
        wx.vibrateShort && wx.vibrateShort({ type: "light" });
        wx.showToast({ title: "拖到目标位置松手", icon: "none", duration: 900 });
      })
      .exec();
  },
  onDragMove(e) {
    const t = e.touches && e.touches[0];
    if (!t) return;
    if (!this._drag) {
      this._lastTouch = { x: t.clientX, y: t.clientY };
      return;
    }
    const d = this._drag;
    this._lastTouch = { x: t.clientX, y: t.clientY };
    const fdx = t.clientX - d.sx;
    const fdy = t.clientY - d.sy;
    const fr = d.rects[d.from];
    const cx = fr.left + fr.width / 2 + fdx;
    const cy = fr.top + fr.height / 2 + fdy;
    let to = d.to;
    for (let i = 0; i < d.rects.length; i++) {
      const r = d.rects[i];
      if (cx >= r.left + 10 && cx <= r.right - 10 && cy >= r.top + 10 && cy <= r.bottom - 10) {
        to = i;
        break;
      }
    }
    const off = d.rects.map(() => ({ dx: 0, dy: 0 }));
    off[d.from].dx = fdx;
    off[d.from].dy = fdy;
    if (to > d.from) {
      for (let j = d.from + 1; j <= to; j++) {
        off[j].dx = d.rects[j - 1].left - d.rects[j].left;
        off[j].dy = d.rects[j - 1].top - d.rects[j].top;
      }
    } else if (to < d.from) {
      for (let j = to; j < d.from; j++) {
        off[j].dx = d.rects[j + 1].left - d.rects[j].left;
        off[j].dy = d.rects[j + 1].top - d.rects[j].top;
      }
    }
    const patch = {};
    let changed = false;
    for (let i = 0; i < off.length; i++) {
      if (off[i].dx !== d.off[i].dx || off[i].dy !== d.off[i].dy) {
        patch["grid[" + i + "]._dx"] = off[i].dx;
        patch["grid[" + i + "]._dy"] = off[i].dy;
        changed = true;
      }
    }
    d.off = off;
    d.to = to;
    if (changed) this.setData(patch);
  },
  endDrag() {
    const d = this._drag;
    this._drag = null;
    if (!d) return;
    if (d.to !== d.from) {
      const grid = this.data.grid.slice();
      const item = grid.splice(d.from, 1)[0];
      grid.splice(d.to, 0, item);
      const clean = grid.map((x) => ({ ...x, _dx: 0, _dy: 0, dragging: false }));
      store.saveGridOrder(clean.map((x) => x.k));
      this.setData({ dragging: false, snapping: true, grid: clean, hasCustom: true });
      setTimeout(() => this.setData({ snapping: false }), 200);
      wx.vibrateShort && wx.vibrateShort({ type: "light" });
      wx.showToast({ title: "排序已保存", icon: "none" });
    } else {
      const patch = { dragging: false };
      this.data.grid.forEach((x, i) => {
        patch["grid[" + i + "]._dx"] = 0;
        patch["grid[" + i + "]._dy"] = 0;
        patch["grid[" + i + "].dragging"] = false;
      });
      this.setData(patch);
    }
  },
  pressIn(e) {
    this._press(e, true);
  },
  pressOut(e) {
    this._press(e, false);
  },
  _press(e, on) {
    const k = "grid[" + e.currentTarget.dataset.index + "].pressed";
    this.setData({ [k]: on });
  },
  onShareAppMessage() {
    return { title: "泰拉瑞亚1.4.5全物品图鉴与攻略 · 免费查", path: "/pages/home/home" };
  },
  onShareTimeline() {
    return { title: "泰拉瑞亚1.4.5全物品图鉴与攻略 · 免费查" };
  },
  openPoster() {
    // 激励视频强意愿场景：生成海报前展示（已购去广告用户直接跳过）
    // 策略：完整观看才生成海报；中途关闭视为放弃并提示；加载失败提示稍后再试（防断网绕过）
    const build = () => {
      const nMon = dex.ALL.filter((e) => e.type === "mon").length;
      const nBoss = dex.ALL.filter((e) => e.type === "boss").length;
      this.setData({
        posterData: {
          mode: "brand",
          tag: "随身百科",
          artId: "zenith",
          color: "#FFD700",
          title: "向导之书",
          sub: "冒险者的随身百科",
          features: [
            ["物品图鉴", "统计中…"],
            ["敌怪档案", nMon + " 收录"],
            ["Boss 图鉴", nBoss + " 全录"],
            ["合成配方", "统计中…"]
          ],
          desc: "查物品、看掉落、追合成路线，从开荒到毕业的全流程助手"
        },
        posterShow: true
      });
      this._fillPosterCounts();
    };
    try {
      const pro = require("./pro");
      if (pro.has("noads")) return build.call(this);
    } catch (pe) {}
    ads.rewarded().then((r) => {
      if (r.ok) return build.call(this);
      wx.showToast({
        title: r.fail ? "视频加载失败，请稍后再试" : "看完视频即可生成海报",
        icon: "none"
      });
    });
  },
  _fillPosterCounts() {
    const fbItem = dex.ALL.filter((e) => e.type === "item").length;
    const fbRec = Object.keys(dex.R.byId).length;
    if (!this._posterCountsP) {
      this._posterCountsP = Promise.all([
        catSearch.load().catch(() => null),
        wikiCraft.dataPromise().catch(() => null)
      ]).then((rs) => {
        const cats = rs[0],
          wiki = rs[1];
        let nCat = 0,
          nRec = 0;
        if (cats && cats.length) nCat = cats.length;
        if (wiki && wiki.rec)
          Object.keys(wiki.rec).forEach((k) => {
            nRec += wiki.rec[k].length;
          });
        return { nCat: nCat, nRec: nRec };
      });
    }
    this._posterCountsP.then(({ nCat: nCat, nRec: nRec }) => {
      if (!this.data.posterShow || !this.data.posterData) return;
      const f = this.data.posterData.features.slice();
      f[0] = ["物品图鉴", (nCat || fbItem) + " 收录"];
      f[3] = ["合成配方", (nRec || fbRec) + " 条"];
      this.setData({ posterData: Object.assign({}, this.data.posterData, { features: f }) });
    });
  },
  closePoster() {
    this.setData({ posterShow: false });
  }
});
