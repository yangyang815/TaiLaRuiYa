function buildIndex(data) {
  const d = data || {};
  return {
    zh: d.zh || {},
    rec: d.rec || {},
    ico: d.ico || {},
    dexArt: d.dexArt || {},
    obt: d.obt || {}
  };
}
function iconOf(idx, en) {
  const ic = idx.ico[en];
  if (ic)
    return { sprite: "/pkg-cat-" + ic[1] + "/assets/" + ic[0] + ".png", f: ic[0], vol: ic[1] };
  if (idx.dexArt[en]) return { artId: idx.dexArt[en] };
  return null;
}
function obtOf(idx, en) {
  return idx.obt[en] || "";
}
function slotLabel(idx, slot) {
  const a = (slot || []).slice();
  let n = null;
  if (a.length && typeof a[a.length - 1] === "number") n = a.pop();
  const t = a.map((x) => idx.zh[x] || x).join(" 或 ");
  return n != null ? t + "×" + n : t;
}
function craftableAlt(idx, slot) {
  return (slot || []).find((a) => !!idx.rec[a]) || null;
}
function rows(idx, rootEn, openSet, variantIdx) {
  const out = [];
  const seen = openSet || new Set();
  const rootRec = idx.rec[rootEn];
  if (!rootRec || !rootRec.length) return out;
  const v = rootRec[Math.min(variantIdx || 0, rootRec.length - 1)];
  const walk = (en, depth, path, keyPrefix, isRoot) => {
    if (depth > 12) return;
    const rec = idx.rec[en];
    if (!rec || !rec.length) return;
    // 根节点用所选变体（切换配方按钮生效），嵌套材料节点恒用首个变体（现行版本配方）
    const v2 = isRoot ? v : rec[0];
    // 变体差分合并：多变体配方若同位置、同数量的材料不同，并列显示为「A 或 B」（如 金表或铂金表、冰雪镜或魔镜）
    const baseI = v2.i || [];
    const slots = baseI.map((slot, si) => {
      const alts = [slot[0]];
      if (rec.length > 1 && rec.every((rv) => Array.isArray(rv.i) && rv.i.length === baseI.length && rv.i[si] && (rv.i[si][1] || 1) === (slot[1] || 1))) {
        rec.forEach((rv) => {
          const nm = rv.i[si][0];
          if (alts.indexOf(nm) < 0) alts.push(nm);
        });
      }
      return alts.length > 1 ? alts.concat(slot.slice(1)) : slot;
    });
    slots.forEach((slot, si) => {
      const key = keyPrefix + "/" + si;
      // 并列候选行：仅当每个候选都有配方（可合成或可微光互换）时才可展开；
      // 任一候选不可合成（如 冰雪镜）则整行按世界获取材料处理，直接列出各自获取方式，避免误导
      const names = slot.filter((x) => typeof x === "string");
      const allCraftable = names.length > 1 ? names.every((x) => !!(idx.rec[x] && idx.rec[x].length)) : true;
      const alt = allCraftable ? craftableAlt(idx, slot) : null;
      const inPath = alt && path.indexOf(alt) >= 0;
      const expandable = !!alt && !inPath;
      const open = expandable && seen.has(key);
      const icon = iconOf(idx, alt || slot[0]);
      const isLeaf = !expandable;
      out.push({
        key: key,
        depth: depth,
        label: slotLabel(idx, slot),
        en: alt || slot[0],
        expandable: expandable,
        open: open,
        cyclic: !!inPath,
        icon: icon,
        station: v2.s || "",
        obtTxt: isLeaf ? leafText(idx, slot) : "",
        f: (icon && icon.f) || "",
        vol: (icon && icon.vol) || "",
        artId: (icon && icon.artId) || ""
      });
      if (open) walk(alt, depth + 1, path.concat(alt), key);
    });
    if (!(v2.i || []).length) {
      out.push({
        key: keyPrefix + "/e",
        depth: depth,
        label: "（配方数据缺失）",
        en: "",
        expandable: false,
        open: false,
        cyclic: false,
        icon: null,
        station: v2.s || ""
      });
    }
  };
  walk(rootEn, 0, [], "r", true);
  return out;
}
function rootInfo(idx, rootEn) {
  const rec = idx.rec[rootEn];
  if (!rec || !rec.length) return null;
  const v = rec[0];
  return {
    en: rootEn,
    name: idx.zh[rootEn] || rootEn,
    station: v.s || "",
    sprite: (iconOf(idx, rootEn) || {}).sprite || "",
    artId: (iconOf(idx, rootEn) || {}).artId || "",
    varN: rec.length
  };
}
function leafObt(idx, en) {
  return idx.obt[en] || "非合成物品 · 通过掉落 / 购买 / 采集获得";
}
// 并列候选行（A 或 B）的获取方式：逐候选标注，信息互不误导（如 冰雪镜或魔镜：前者仅宝箱、后者可合成）
function leafText(idx, slot) {
  const parts = (slot || [])
    .filter((x) => typeof x === "string")
    .map((x) => (idx.zh[x] || x) + "：" + (idx.obt[x] || "非合成物品 · 通过掉落 / 购买 / 采集获得"));
  return parts.length ? parts.join(" ｜ ") : "非合成物品 · 通过掉落 / 购买 / 采集获得";
}
let _dataP = null;
function dataPromise() {
  if (!_dataP) {
    try {
      _dataP = require.async("../pkg-recipe/data/recipes-wiki.js").catch(() => null);
    } catch (e) {
      _dataP = Promise.resolve(null);
    }
  }
  return _dataP;
}
function hasCraft(en) {
  if (!en) return Promise.resolve(false);
  return dataPromise().then((d) => !!(d && d.rec && d.rec[en]));
}
module.exports = {
  buildIndex: buildIndex,
  rows: rows,
  rootInfo: rootInfo,
  iconOf: iconOf,
  obtOf: obtOf,
  leafObt: leafObt,
  slotLabel: slotLabel,
  hasCraft: hasCraft,
  dataPromise: dataPromise
};
