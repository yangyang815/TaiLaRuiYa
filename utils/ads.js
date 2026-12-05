// 插屏广告：物品详情页/获取方式页返回时触发，带频控
// 上线前在 mp后台-流量主-自主接入 新建「插屏广告」，把 ID 填入下方（空 = 功能关闭）
const AD_UNIT_ID = "adunit-990db9bb1f7174ce"; // 插屏广告位（mp后台-流量主-自主接入）
const LAUNCH_TS = Date.now(); // 模块加载时刻 ≈ 小程序启动
const MIN_AGE_MS = 30 * 1000; // 启动 30 秒内不弹
const MAX_PER_SESSION = 2; // 每次启动最多展示 2 次
const MIN_GAP_MS = 60 * 1000; // 两次展示至少间隔 60 秒

let ad = null;
let shown = 0;
let lastShow = 0;

// 调试辅助：开发版/体验版强制显示广告（用于检查广告位置与样式），正式版（release）恒为 false
// 语义：即使购买了去广告权益，开发/体验环境也会按未购买状态渲染广告，方便运营自查
let _dbgEnv = null;
function debugForceVisible() {
  if (_dbgEnv === null) {
    try {
      _dbgEnv = wx.getAccountInfoSync().miniProgram.envVersion !== "release";
    } catch (e) {
      _dbgEnv = false;
    }
  }
  return _dbgEnv;
}

function getAd() {
  if (ad) return ad;
  if (!AD_UNIT_ID || !wx.createInterstitialAd) return null;
  ad = wx.createInterstitialAd({ adUnitId: AD_UNIT_ID });
  ad.onError((err) => console.warn("[ads] 插屏错误:", (err && err.errMsg) || err));
  ad.load().catch(() => {});
  return ad;
}

// 频控判断 + 展示（在页面 onUnload 中调用，异步展示不影响导航）
function maybeShow(scene) {
  try {
    // 去广告权益持有者跳过全部插屏（pro 模块有内存缓存，避免真读 storage）
    // 开发/体验版例外：强制显示广告供运营自查位置
    try {
      const pro = require("./pro");
      if (pro.has("noads") && !debugForceVisible()) return;
    } catch (pe) {}
    if (!AD_UNIT_ID) return;
    const now = Date.now();
    if (now - LAUNCH_TS < MIN_AGE_MS) return;
    if (shown >= MAX_PER_SESSION) return;
    if (now - lastShow < MIN_GAP_MS) return;
    const a = getAd();
    if (!a) return;
    const onShown = () => {
      shown++;
      lastShow = Date.now();
      console.log("[ads] 插屏已展示:", scene, "第", shown, "次");
    };
    a.show()
      .then(onShown)
      .catch(() => {
        // 首次展示失败 → 拉取后重试一次
        a.load()
          .then(() => a.show())
          .then(onShown)
          .catch(() => {});
      });
  } catch (e) {}
}

// ---------- 激励视频（通用强意愿场景） ----------
// 与主题解锁（utils/theme.js）共用同一激励视频位：微信对同一 adUnitId 返回同一实例，
// onClose 各自挂载/卸载互不干扰
const RV_ID = "adunit-a76baee37ea2f34c";
let rv = null;
// 返回 Promise<{ok:true} 完整观看 / {ok:false,skip:true} 中途关闭 / {ok:false,fail:true} 加载失败>
function rewarded() {
  return new Promise((resolve) => {
    if (!wx.createRewardedVideoAd) return resolve({ ok: false, fail: true });
    if (!rv) {
      rv = wx.createRewardedVideoAd({ adUnitId: RV_ID });
      rv.onError((err) => console.warn("[ads] 激励视频错误:", (err && err.errMsg) || err));
    }
    const onClose = (r) => {
      rv.offClose(onClose);
      if (r && (r.isEnded || r.isEnded === undefined)) resolve({ ok: true });
      else resolve({ ok: false, skip: true });
    };
    rv.onClose(onClose);
    rv.show().catch(() => {
      // 首次 show 失败 → 重新拉取后再试一次
      rv.load()
        .then(() => rv.show())
        .catch(() => {
          rv.offClose(onClose);
          resolve({ ok: false, fail: true });
        });
    });
  });
}

module.exports = { maybeShow, debugForceVisible, rewarded };
