const msgs = require("../data/messages");
const CLOUD_ENV = "cloud1-d7g0njk142e43e907";
const COLLECTION = "messages";
const MIRRORS = [];
/* GitHub 镜像国内不可达且未加白名单，已移除；云数据库为主通道 */ const CACHE_KEY =
  "terr_msg_remote";
const MAX_AGE = 24 * 3600 * 1e3;
const FETCH_GAP = 30 * 60 * 1e3;
const FETCH_AT = "terr_msg_fetch_at";
function merged(remoteRaw, src) {
  const base = {};
  msgs.all().forEach((m) => {
    base[m.id] = { ...m, src: "builtin" };
  });
  (Array.isArray(remoteRaw) ? remoteRaw : []).forEach((m) => {
    if (m && m.id && m.title && m.ts) base[m.id] = { ...m, src: src };
  });
  return normalize(
    Object.keys(base).map((k) => base[k]),
    src
  );
}
function normalize(list, src) {
  return (Array.isArray(list) ? list : [])
    .filter((m) => m && (m.id || m._id) && m.title && m.ts)
    .sort((a, b) => b.ts - a.ts)
    .map((m) => ({
      ...m,
      id: m.id || m._id,
      ts: Number(m.ts) || 0,
      tagInfo: msgs.TAGS[m.tag] || msgs.TAGS.notice,
      src: src
    }));
}
// currentList 结果缓存：home 每次 onShow 都会算 unreadCount（真读 storage + 全量 merged 排序），
// We 分析实测为启动/跳页高频读点。消息列表极少变化，每会话缓存一份，refresh 落库时重建。
let _cur = null;
let _fetchAt = null; // 会话级缓存：We 分析实测启动期 FETCH_AT 被真读 7 次，改为每会话只读一次
function currentList() {
  if (_cur) return _cur;
  let out = null;
  try {
    const c = wx.getStorageSync(CACHE_KEY);
    if (c && Date.now() - c.ts < MAX_AGE && Array.isArray(c.list) && c.list.length) {
      out = merged(c.list, "cache");
    }
  } catch (e) {}
  _cur = out || merged(null, "builtin");
  return _cur;
}
function unreadCount(lastReadTs) {
  return currentList().filter((m) => m.ts > (lastReadTs || 0)).length;
}
function refresh(onUpdate, force) {
  if (_fetchAt === null) {
    try {
      _fetchAt = Number(wx.getStorageSync(FETCH_AT)) || 0;
    } catch (e) {
      _fetchAt = 0;
    }
  }
  if (!force && _fetchAt && Date.now() - _fetchAt < FETCH_GAP) {
    onUpdate && onUpdate(currentList());
    return;
  }
  let settled = false;
  const settle = (list) => {
    if (settled) return;
    settled = true;
    try {
      wx.setStorageSync(CACHE_KEY, { ts: Date.now(), list: list });
    } catch (e) {}
    _fetchAt = Date.now();
    try {
      wx.setStorageSync(FETCH_AT, _fetchAt);
    } catch (e) {}
    _cur = merged(list, "remote");
    onUpdate && onUpdate(_cur);
  };
  try {
    if (typeof wx.cloud !== "undefined") {
      if (!wx.cloud._terraInited) {
        wx.cloud.init(CLOUD_ENV ? { env: CLOUD_ENV } : {});
        wx.cloud._terraInited = true;
      }
      const deadline = setTimeout(() => {
        settled || tryMirror(0);
      }, 3e3);
      wx.cloud
        .database()
        .collection(COLLECTION)
        .where({ ts: wx.cloud.database().command.gt(0) })
        .orderBy("ts", "desc")
        .limit(20)
        .get()
        .then((res) => {
          clearTimeout(deadline);
          if (settled) return;
          const list = (res.data || [])
            .map((d) => ({
              id: d.id || d._id,
              tag: d.tag,
              icon: d.icon || "📢",
              title: d.title,
              body: d.body || "",
              ts: Number(d.ts) || 0
            }))
            .filter((x) => x.title);
          if (list.length) {
            console.log("[remote-msg] 云通道成功:", list.length, "条");
            settle(list);
          } else {
            console.warn(
              '[remote-msg] 云集合为空：请检查集合权限是否"所有用户可读"、数据是否已导入'
            );
            tryMirror(0);
          }
        })
        .catch((err) => {
          clearTimeout(deadline);
          console.warn(
            "[remote-msg] 云通道失败:",
            (err && (err.errMsg || err.errCode || err.message)) || err
          );
          settled || tryMirror(0);
        });
      return;
    }
  } catch (e) {}
  tryMirror(0);
  function tryMirror(i) {
    if (settled) return;
    if (i >= MIRRORS.length) return;
    wx.request({
      url: MIRRORS[i] + "?t=" + Date.now(),
      timeout: 6e3,
      success: (res) => {
        const d = res.data;
        if (d && d.app === "terra-handbook-remote" && Array.isArray(d.list) && d.list.length) {
          settle(d.list);
        } else {
          tryMirror(i + 1);
        }
      },
      fail: () => tryMirror(i + 1)
    });
  }
}
module.exports = { currentList: currentList, unreadCount: unreadCount, refresh: refresh };
