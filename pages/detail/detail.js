const BT = require("../../utils/back-top-behavior");
const ads = require("../../utils/ads");
const dex = require("../../utils/dex");
const store = require("../../utils/store");
const acq = require("../../utils/acq");
const catSearch = require("../../utils/catalog-search");
const dropLink = require("../../utils/drop-link");
const wikiCraft = require("../../utils/wiki-craft");
const { GUIDES: GUIDES } = require("../../data/bossGuides");
Page({
  behaviors: [BT],
  onPageScroll(e) {
    const show = e && e.scrollTop > 600;
    if (show !== this.data.showBackTop) this.setData({ showBackTop: show });
  },
  data: {
    statusBarHeight: 20,
    capsuleRight: 100,
    themeClass: "",
    e: null,
    isBoss: false,
    isMon: false,
    isSeed: false,
    isNpc: false,
    shop: [],
    shopNote: "",
    stats: [],
    drops: [],
    phases: [],
    strategy: [],
    mechanics: [],
    exclusives: [],
    ashes: [],
    relStrats: [],
    hasRecipe: false,
    fav: false
  },
  onUnload() {
    // 插屏不依赖页面实例，延后一帧执行，让 onUnload 本身零同步耗时（We 分析实测 67ms）
    setTimeout(() => ads.maybeShow("detail"), 0);
  },
  onLoad(opts) {
    const app = getApp();
    this.setData({
      statusBarHeight: (app.globalData.sys && app.globalData.sys.statusBarHeight) || 20,
      capsuleRight: app.globalData.capsuleRight || 100,
      themeClass: app.themeClass()
    });
    const e = dex.byId[opts.id];
    if (!e) {
      wx.showToast({ title: "条目不存在", icon: "none" });
      setTimeout(() => wx.navigateBack(), 600);
      return;
    }
    const r = e.raw;
    const ashes = [];
    if (e.type === "boss") {
      for (let i = 0; i < 18; i++) {
        ashes.push({
          left: (Math.random() * 100).toFixed(1) + "%",
          size: 4 + Math.floor(Math.random() * 6),
          dur: (5 + Math.random() * 7).toFixed(1) + "s",
          delay: -(Math.random() * 10).toFixed(1) + "s",
          color: r.color || "#FFD700"
        });
      }
    }
    const obtainText =
      e.type === "seed"
        ? '创建世界时在"种子"栏输入代码（区分大小写）'
        : r.obtain || r.spawn || r.biome || "";
    this.setData({
      e: {
        id: e.id,
        name: e.name,
        en: e.en,
        type: e.type,
        artId: e.artId,
        glow: e.glow,
        rarity: e.rarity,
        cat: e.cat || "",
        color: r.color || "#FFD700",
        desc: r.desc || "",
        obtain: obtainText,
        obtainTitle:
          e.type === "boss"
            ? "召唤方式"
            : e.type === "mon"
              ? "出现地点"
              : e.type === "npc"
                ? "入住条件"
                : e.type === "seed"
                  ? "使用方法"
                  : "获取方式",
        use: r.use || "",
        tip: r.tip || "",
        coins: r.coins || ""
      },
      isBoss: e.type === "boss",
      isMon: e.type === "mon",
      isSeed: e.type === "seed",
      isNpc: e.type === "npc",
      isItem: e.type === "item",
      shop: e.type === "npc" ? r.shop || [] : [],
      shopNote: e.type === "npc" ? r.shopNote || "" : "",
      stats:
        e.type === "seed"
          ? [
              ["种子代码", r.code],
              ["加入版本", r.ver],
              ["难度", "★★★★★".slice(0, r.diff) + "☆☆☆☆☆".slice(0, 5 - r.diff)],
              ["定位", r.tag]
            ]
          : r.stats ||
            (e.type !== "item"
              ? e.type === "boss" && r.hp_e != null
                ? [
                    ["HP", String(r.hp)],
                    ["专家HP", String(r.hp_e)],
                    ["大师HP", String(r.hp_m)],
                    ["伤害", String(r.dmg)],
                    ["防御", String(r.def)],
                    ["钱币", r.coins || "-"]
                  ]
                : [
                    ["HP", String(r.hp)],
                    ["伤害", String(r.dmg)],
                    ["防御", String(r.def)],
                    ["钱币", r.coins || "-"]
                  ]
              : dex.itemBaseStats(r)),
      ashes: ashes,
      fav: store.isFav(e.id),
      defeated: e.type === "boss" ? store.isDefeated(e.id) : false
    });
    wx.setNavigationBarTitle &&
      wx.setNavigationBarTitle({ title: "泰拉瑞亚" + e.name + "·攻略与获取" });
    // 轻计算项并入首批渲染（drops/phases/relStrats 等均为毫秒级映射，延后插入反而造成
    // 布局下推 → We 分析实测 CLS 1.64% 翻三倍）；仅文本链接化与 catalog 扩展保留延后
    store.pushRecent(e.id, e.type);
    const relStrats = dex.strats
      .filter(
        (s) =>
          s.related.some((x) => x.id === e.id) ||
          (e.type === "boss" && /boss/i.test(s.cat)) ||
          (e.type === "item" && s.cat === "class" && s.cover === r.art)
      )
      .slice(0, 3)
      .map((s) => ({ id: s.id, title: s.title, time: s.time }));
    this.setData({
      drops: (r.drops || []).map((d) => ({ id: d.id || "", name: d.name, rate: d.rate })),
      phases: (r.phases || []).map((p) => ({ name: p.name, desc: p.desc })),
      mechanics: r.mechanics || [],
      exclusives: (r.exclusives || []).map((x) => ({ name: x.name, note: x.note })),
      strategy: e.type === "seed" ? r.tips || [] : r.strategy || (r.tip ? [r.tip] : []),
      relStrats: relStrats,
      hasRecipe: !!dex.R.byId[e.id],
      hasAcq: e.type === "item" && acq.has(e.id),
      hasGuide: e.type === "boss" && !!GUIDES[e.id]
    });
    // 第二批：文本链接化是 onLoad 里的重活（正则全文扫描），延后一帧保首帧；链接化只加样式不改文本长度，无布局位移
    setTimeout(() => {
      const obtainLinks = dex.linkify(obtainText, e.id);
      this.setData({
        obtainLinks: obtainLinks,
        hasLnk: obtainLinks.some((s) => s.ref)
      });
      if (!this._extTried) {
        this._extTried = true;
        const cs = require("../../utils/catalog-search");
        cs.load()
          .then((rows) => {
            if (rows && rows.length) {
              dex.extendLinks(rows.map((row) => [row.n, "cat:" + row.f]));
              const cur = this.data.e;
              if (cur && cur.obtain === obtainText) {
                const nl = dex.linkify(obtainText, e.id);
                this.setData({
                  e: Object.assign({}, cur, { obtainLinks: nl, hasLnk: nl.some((s) => s.ref) })
                });
              }
            }
          })
          .catch(() => {});
      }
    }, 0);
  },
  goGuide() {
    wx.navigateTo({ url: "/pages/bossguide/detail?id=" + this.data.e.id });
  },
  goGuideList() {
    wx.navigateTo({ url: "/pages/bossguide/bossguide" });
  },
  goAcq() {
    wx.navigateTo({ url: "/pages/acq/acq?id=" + this.data.e.id });
  },
  onDrop(e) {
    const id = e.currentTarget.dataset.id;
    if (!id) return;
    if (id.indexOf("cat:") === 0) {
      this.showCatDetail(id.slice(4));
      return;
    }
    if (dex.byId[id]) {
      store.pushRecent(id, dex.byId[id].type);
      dex.go(id);
      return;
    }
    const d = (this.data.drops || []).find((x) => x.id === id);
    if (d && d.name) {
      dropLink.resolve(d.name).then((en) => {
        if (en) {
          this.showCatDetail(en.f);
          return;
        }
        if (acq.has(id)) {
          wx.navigateTo({ url: "/pages/acq/acq?id=" + id });
        } else {
          wx.showToast({ title: "图鉴暂未收录", icon: "none" });
        }
      });
      return;
    }
    if (acq.has(id)) wx.navigateTo({ url: "/pages/acq/acq?id=" + id });
    else wx.showToast({ title: "图鉴暂未收录", icon: "none" });
  },
  onLinkTap(e) {
    const id = e.currentTarget.dataset.id;
    if (id && id.indexOf("cat:") === 0) {
      this.showCatDetail(id.slice(4));
      return;
    }
    const entry = id && dex.byId[id];
    if (!entry) return;
    store.pushRecent(entry.id, entry.type);
    dex.go(entry.id, entry.type);
  },
  showCatDetail(f, retry) {
    retry = retry || 0;
    if (retry === 0) wx.showLoading({ title: "加载中", mask: true });
    catSearch
      .getById(f)
      .then((entry) => {
        if (!entry) {
          if (retry < 12) {
            setTimeout(() => this.showCatDetail(f, retry + 1), 1000);
            return;
          }
          wx.hideLoading();
          wx.showToast({ title: "未找到该物品", icon: "none" });
          return;
        }
        wx.hideLoading();
        this.setData({ catDetail: entry });
        wikiCraft.hasCraft(entry.en).then((v) => {
          if (v && this.data.catDetail && this.data.catDetail.en === entry.en) {
            this.setData({ "catDetail.hasCraft": v });
          }
        });
      })
      .catch(() => {
        if (retry < 12) {
          setTimeout(() => this.showCatDetail(f, retry + 1), 1000);
          return;
        }
        wx.hideLoading();
        wx.showToast({ title: "加载失败，请重试", icon: "none" });
      });
  },
  onCatDetailClose() {
    this.setData({ catDetail: null });
  },
  onCatDetailCraft() {
    const t = this.data.catDetail;
    if (!t || !t.en) return;
    this.setData({ catDetail: null });
    getApp().globalData.pendingCraft = t.en;
    wx.switchTab({ url: "/pages/craft/craft" });
  },
  onCatGo(e) {
    const id = e.detail.id;
    const en = id && dex.byId[id];
    if (!en) return;
    store.pushRecent(id, en.type);
    dex.go(id);
  },
  onAdError(e) {
    console.warn("[detail] 原生模板广告错误:", (e && e.detail && e.detail.errMsg) || e);
  },
  toggleFav() {
    const added = store.toggleFav(this.data.e.id, this.data.e.type);
    this.setData({ fav: added });
    wx.showToast({ title: added ? "已收藏" : "已取消收藏", icon: "none" });
  },
  toggleDefeated() {
    const added = store.toggleDefeated(this.data.e.id);
    this.setData({ defeated: added });
    wx.vibrateShort({ type: "medium" });
    wx.showToast({ title: added ? "已记录击败！" : "已取消标记", icon: "none" });
  },
  goCraft() {
    getApp().globalData.pendingCraft = this.data.e.id;
    wx.switchTab({ url: "/pages/craft/craft" });
  },
  onStrat(e) {
    wx.navigateTo({ url: "/pages/strategy/strategy?id=" + e.currentTarget.dataset.id });
  },
  shareTap() {
    wx.showToast({ title: "点击右上角「...」可转发", icon: "none" });
  },
  goCorrection() {
    const e = this.data.e;
    if (!e) return;
    const text = encodeURIComponent((e.obtain || "").slice(0, 200));
    wx.navigateTo({
      url:
        "/pages/feedback/feedback?type=correction&itemId=" +
        e.id +
        "&name=" +
        encodeURIComponent(e.name) +
        "&cat=" +
        encodeURIComponent(e.cat || "") +
        "&text=" +
        text,
      fail: () => wx.showToast({ title: "页面打开失败", icon: "none" })
    });
  },
  back() {
    wx.navigateBack();
  },
  onShareAppMessage() {
    const e = this.data.e;
    if (!e) return { title: "泰拉瑞亚1.4.5全物品图鉴 · 免费查", path: "/pages/home/home" };
    // 分享卡片：离屏 canvas 动态生成「精灵图 + 条目名」专属图（失败自动回退页面截屏）
    const shareCard = require("../../utils/share-card");
    const tail = shareCard.SELL[e.type] || "的全图鉴资料";
    const title = e.name + tail + " · 泰拉瑞亚图鉴免费查";
    const path = "/pages/detail/detail?type=" + e.type + "&id=" + e.id;
    return {
      title: title,
      path: path,
      // promise resolve 的对象会整体替换分享内容：必须带全 title/path，imageUrl 失败时缺省走截屏
      promise: shareCard
        .makeCard({
          title: e.name,
          sub: shareCard.SUB[e.type] || "全图鉴资料免费查",
          icon: shareCard.spriteIcon(e.artId),
          accent: e.glow
        })
        .then((p) => {
          const r = { title: title, path: path };
          if (p) r.imageUrl = p;
          return r;
        })
    };
  },
  onShareTimeline() {
    const e = this.data.e;
    return {
      title: e ? e.name + " · 泰拉瑞亚图鉴免费查" : "泰拉瑞亚1.4.5全物品图鉴 · 免费查",
      query: e ? "type=" + e.type + "&id=" + e.id : ""
    };
  }
});
