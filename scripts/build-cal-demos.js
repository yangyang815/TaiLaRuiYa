// 从全量配对报告生成 calamity-demos.js（合并一期 + 弹幕中文名映射）
const fs = require("fs")
const path = require("path")
const os = require("os")

const report = require("./proj-full-report.json")
const round2 = require("./proj-round2.json")
// 二次配对人工剔除（infobox 无关图误抓：稀有度色图/debuff 图/毛绒玩具）
const ROUND2_BAD = new Set(["corpus_avertor", "toxicant_twister", "the_atom_splitter", "sacrifice"])
// 二次配对的描述性弹幕中文名（部分弹幕无官方独立汉化名，按图注命名）
const MANUAL_PROJ = {
  flesh_of_infidelity: "血肉弹",
  molten_amputator: "圣焰弹",
  the_storm: "风暴雷电",
  dimension_tearing_disk: "弑神狱焰",
  malachite: "孔雀翎弹",
  mutated_truffle: "蘑菇轰炸机",
  pristine_fury: "怒焰龙弹"
}
global.wx = { getStorageSync: () => ({}) }
const cal = require("../pkg-cal/data/calamity-items")

// 一期已人工核验的 7 把（保留原条目）
const BASE = {
  photon_ripper: { url: "https://calamitymod.wiki.gg/images/Photon_Ripper_(projectile).gif", kind: "GIF", proj: "棱镜齿" },
  the_jailor: { url: "https://calamitymod.wiki.gg/images/Prism_Mine.gif", kind: "GIF", proj: "棱镜地雷" },
  surge_driver: { url: "https://calamitymod.wiki.gg/images/Prism_Laser.gif", kind: "GIF", proj: "棱镜激光" },
  vehemence: { url: "https://calamitymod.wiki.gg/images/Vehemence_(projectile).png", kind: "PNG", proj: "狞桀弹体" },
  heresy: { url: "https://calamitymod.wiki.gg/images/Lost_Soul_Gold.gif", kind: "GIF", proj: "失落之魂" },
  perdition: { url: "https://calamitymod.wiki.gg/images/Lost_Soul_Gold.gif", kind: "GIF", proj: "失落之魂" },
  condemnation: { url: "https://calamitymod.wiki.gg/images/Condemnation_Arrow.png", kind: "PNG", proj: "诘责之箭" }
}

// 人工核验剔除（弹幕图=武器本体：投掷类，图与头图重复零信息量）
const EXCLUDE = new Set(["corpus_avertor", "toxicant_twister"])

// ---------- 弹幕中文名映射（CalamityCN 11 个 Projectiles 类目合并） ----------
const PROJ_DIR = process.argv[2] // /tmp/calloc 的 Windows 路径
const zhProj = {}
if (PROJ_DIR) {
  for (const f of fs.readdirSync(PROJ_DIR)) {
    if (!/^zh-Hans\.Proj\./.test(f)) continue
    const t = fs.readFileSync(path.join(PROJ_DIR, f), "utf8")
    let m
    const re1 = /^([A-Za-z0-9_]+): \{[\s\S]{0,150}?\n\s*DisplayName: (.+)$/gm
    while ((m = re1.exec(t))) zhProj[m[1].toLowerCase()] = m[2].trim().replace(/,\$/, "")
    const re2 = /^([A-Za-z0-9_]+)\.DisplayName: (.+)$/gm
    while ((m = re2.exec(t))) zhProj[m[1].toLowerCase()] = m[2].trim().replace(/,\$/, "")
  }
}
const norm = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, "")
const zhName = (projEn, url) => {
  // 查询键：wiki 弹幕名 + URL 文件名（后者与游戏弹幕 DisplayName 对应度更高）
  const base = decodeURIComponent(url.split("/").pop() || "").replace(/\.(gif|png)$/i, "")
  const cands = [projEn, base.replace(/[(\-_)]/g, " "), base].map(norm)
  for (const k of cands) {
    if (zhProj[k]) return zhProj[k]
  }
  return ""
}

// ---------- 组装 ----------
const demos = {}
let noZh = 0
const merged = Object.assign({}, report, round2)
for (const [id, r] of Object.entries(merged)) {
  if (EXCLUDE.has(id)) continue
  if (round2[id] && ROUND2_BAD.has(id)) continue
  if (!round2[id] && r.projEn === "Weapons") continue // 一期规则：名字提取失败=结构异常
  const w = cal.items.find((i) => i.id === id)
  if (!w || w.cat !== "weapon") continue
  const zh = zhName(r.projEn, r.url)
  if (!zh) noZh++
  demos[id] = {
    url: r.url,
    kind: r.kind,
    proj: MANUAL_PROJ[id] || zh || r.projEn || w.en
  }
}
Object.assign(demos, BASE)

const lines = Object.entries(demos).map(([id, d]) =>
  "    " + id + ": { url: \"" + d.url + "\", kind: \"" + d.kind + "\", proj: \"" + d.proj.replace(/"/g, "") + "\" }"
)
const file = "// 灾厄武器特效演示：弹幕资源清单（" + Object.keys(demos).length + " 把，五职业全覆盖）\n" +
  "// 资源：官方 Wiki infobox 弹幕图直链（/images/ 路径可直连；Special:FilePath 有 UA 防护不可用）\n" +
  "// kind: GIF=弹幕动画循环 / PNG=弹幕特写（页面配浮动动画）\n" +
  "// 配对/扩容：scripts/pair-cal-full.js 渲染 infobox 提取 + 微信 UA 直链校验；剔除规则：弹幕图=武器本体（投掷类，图与头图重复）\n" +
  "module.exports = {\n  ver: \"2026-12-25\",\n  demos: {\n" + lines.join(",\n") + "\n  }\n}\n"
fs.writeFileSync(path.join(__dirname, "..", "pkg-cal", "data", "calamity-demos.js"), file, "utf8")

const clsCnt = {}
Object.keys(demos).forEach((id) => {
  const w = cal.items.find((i) => i.id === id)
  if (w) clsCnt[w.cls] = (clsCnt[w.cls] || 0) + 1
})
console.log("清单生成:", Object.keys(demos).length, "把 | 职业分布:", JSON.stringify(clsCnt), "| 弹幕名未汉化:", noZh)
