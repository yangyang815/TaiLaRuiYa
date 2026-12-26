// wiki 抓取结果合并：材料中文名（汉化包）+ 图鉴 id 映射 + 与 ob 路线合并 → calamity-recipes.js
const fs = require("fs")
const path = require("path")
const os = require("os")

const PROJ = process.argv[2] // calloc 路径
const TMP = path.join(os.tmpdir(), "cal-npc-goods")
const enNorm = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9]/g, "")
const norm = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9\u4e00-\u9fa5]/g, "")

// 汉化包 en-norm → 中文名（wiki title enNorm → key norm 桥接）
const en2cn = {}
for (const f of fs.readdirSync(PROJ)) {
  if (!/^zh-Hans\.Items\./.test(f)) continue
  const t = fs.readFileSync(path.join(PROJ, f), "utf8")
  let m
  const re1 = /^([A-Za-z0-9_]+): \{[\s\S]{0,200}?\n\s*DisplayName: (.+)$/gm
  while ((m = re1.exec(t))) en2cn[enNorm(m[1])] = m[2].trim().replace(/,\$/, "")
  const re2 = /^([A-Za-z0-9_]+)\.DisplayName: (.+)$/gm
  while ((m = re2.exec(t))) en2cn[enNorm(m[1])] = m[2].trim().replace(/,\$/, "")
}
console.log("汉化包 en2cn:", Object.keys(en2cn).length, "条")

global.wx = { getStorageSync: () => ({}) }
const cal = require("../pkg-cal/data/calamity-items")
const byEn = {}
cal.items.forEach((i) => { if (i.en) byEn[enNorm(i.en)] = i; byEn[enNorm(i.n)] = i })
const byId = {}
cal.items.forEach((i) => { byId[i.id] = i })

const wiki = require("./cal-craft-wiki.json")
console.log("wiki 配方:", wiki.length, "条")

const snake = (s) => s.replace(/'/g, "").replace(/\s+/g, "_").toLowerCase()
const RECIPES = []
const NAMES = {}
const seen = new Set()
let dupBook = 0

wiki.forEach((w) => {
  const book = byEn[enNorm(w.en)]
  const resultId = book ? book.id : snake(w.en)
  const name = book ? book.n : (en2cn[enNorm(w.en)] || w.en)
  if (seen.has(resultId)) return
  seen.add(resultId)
  if (book) dupBook++
  const ingredients = w.ingredients.map((g) => {
    const gBook = byEn[enNorm(g.en)]
    const gid = gBook ? gBook.id : snake(g.en)
    const gName = gBook ? gBook.n : (en2cn[enNorm(g.en)] || g.en)
    if (!gBook) NAMES[gid] = gName
    return { id: gid, count: g.count }
  })
  RECIPES.push({
    result: resultId,
    name: name,
    count: w.count || 1,
    station: w.station,
    ingredients: ingredients
  })
})
console.log("wiki 入库:", RECIPES.length, "条（其中图鉴已有", dupBook, "条）")

// 与 ob 路线合并（calamity-recipes.js 现有 RECIPES）
global.wx2 = null
const obData = require("../pkg-cal/data/calamity-recipes")
const merged = []
const seenAll = new Set()
obData.RECIPES.concat(RECIPES).forEach((r) => {
  if (seenAll.has(r.result)) return // ob 优先
  seenAll.add(r.result)
  merged.push(r)
})
console.log("合并后:", merged.length, "条（ob", obData.RECIPES.length, "+ wiki", RECIPES.length, "- 重叠）")

const STATIONS = Object.assign({}, obData.STATIONS)
const STATION_CN = {
  tinkerer: "工匠作坊", living_loom: "生命织机", sky_mill: "天磨", ice_machine: "冰雪机",
  meat_grinder: "绞肉机", sinister_anvil: "阴森铁砧", ashen_altar: "灰烬祭坛",
  old_gods_altar: "旧神祭坛", accursed_altar: "受诅祭坛", cosmic_anvil: "宇宙铁砧",
  draedons_forge: "嘉登熔炉"
}
Object.assign(STATIONS, STATION_CN)
// 校验未知站
const unknownStations = [...new Set(merged.map((r) => r.station).filter((s) => !STATIONS[s]))]
if (unknownStations.length) console.log("⚠ 未知合成站:", unknownStations.join(","))
else console.log("合成站全部映射 ✓")

const out = "// 灾厄合成树配方数据（ob 文本解析 + wiki 类目全量抓取合并）\n// 生成：scripts/build-calamity-recipes.js + merge-craft-wiki.js\nconst STATIONS = " + JSON.stringify(STATIONS, null, 1).replace(/"(\w+)":/g, "$1:") + "\nconst RECIPES = [\n" + merged.map((r) => "  { result:\"" + r.result + "\", name:\"" + r.name + "\", count:" + (r.count || 1) + ", station:\"" + r.station + "\", ingredients:[" + r.ingredients.map((g) => "{ id:\"" + g.id + "\", count:" + g.count + " }").join(",") + "]" + (r.alt ? ", alt:1" : "") + " }").join(",\n") + "\n]\nconst NAMES = " + JSON.stringify(Object.assign({}, obData.NAMES, NAMES), null, 1) + "\nmodule.exports = { ver: \"2026-12-25\", STATIONS, RECIPES, NAMES }\n"
fs.writeFileSync(path.join(__dirname, "..", "pkg-cal", "data", "calamity-recipes.js"), out, "utf8")
console.log("→ pkg-cal/data/calamity-recipes.js")
