// 灾厄配方数据生成（第一路：图鉴 ob 文本解析——81 条药水/召唤/材料）
const fs = require("fs")
const path = require("path")
global.wx = { getStorageSync: () => ({}) }
const cal = require("../pkg-cal/data/calamity-items")

const norm = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9\u4e00-\u9fa5]/g, "")
const byN = {}
cal.items.forEach((i) => { byN[norm(i.n)] = i })

// 合成站归一
const STATION_MAP = {
  炼药桌: "alchemy", 放置的瓶子: "bottle", 熔炉: "furnace", 灌注站: "imbuing",
  铁砧: "anvil", "铁砧或铅砧": "anvil", 秘银砧: "mythril_anvil", 工作台: "workbench",
  徒手: "hand", 恶魔祭坛: "altar", "水晶": "crystal", 烹饪锅: "cookpot", 榨汁机: "juicer",
  酒桶: "keg", 酿造桶: "keg", "水/水槽": "water", 诅咒祭坛: "cursed_altar", 地狱熔炉: "hellforge", 远古操纵机: "manipulator", 山铜砧: "mythril_anvil"
}
const STATIONS = {
  hand: "徒手", workbench: "工作台", furnace: "熔炉", anvil: "铁砧 / 铅砧",
  mythril_anvil: "秘银砧 / 山铜砧", bottle: "放置的瓶子", imbuing: "灌注站",
  alchemy: "炼药桌", cookpot: "烹饪锅", juicer: "榨汁机", altar: "恶魔祭坛", crystal: "水晶",
  keg: "酒桶", water: "水 / 水槽", cursed_altar: "诅咒祭坛", hellforge: "地狱熔炉", manipulator: "远古操纵机"
}

// ob 文本 → 配方数组
function parseOb(ob) {
  const recipes = []
  // 分段："；或" 是第二配方；"；另外" 是补充说明（丢弃）
  const segs = ob.split(/；或|；另外|；此外/).map((s) => s.trim())
  segs.forEach((seg) => {
    // 第一段带 "合成：" 前缀，后续段直接匹配 材料@站
    const m = seg.match(/(?:合成：)?(.+?)@\s*([^\s（]+)((?:（[^）]*）)?)/)
    if (!m) return
    const matPart = m[1]
    if (!matPart || matPart.length > 200) return
    const stKey = STATION_MAP[m[2].trim()] || ""
    let count = 1
    const prodm = (m[3] || "").match(/产出(\d+)/)
    if (prodm) count = parseInt(prodm[1])
    // 材料拆解："水瓶×1 + 血珠×10"
    const ingredients = []
    matPart.split("+").forEach((part) => {
      const pm = part.trim().match(/^(.+?)×(\d+)$/)
      if (pm) ingredients.push({ id: pm[1].trim(), count: parseInt(pm[2]) })
      else if (part.trim()) ingredients.push({ id: part.trim(), count: 1 })
    })
    if (!ingredients.length || !stKey) return
    recipes.push({ station: stKey, ingredients, count })
  })
  return recipes
}

// 生成
const RECIPES = []
const NAMES = {}
const stats = { ok: 0, noParse: 0, multi: 0 }
cal.items.filter((i) => (i.ob || "").includes("合成：")).forEach((i) => {
  const recs = parseOb(i.ob)
  if (!recs.length) { stats.noParse++; return }
  if (recs.length > 1) stats.multi++
  recs.forEach((r, k) => {
    RECIPES.push({
      result: i.id,
      name: i.n,
      count: r.count,
      station: r.station,
      ingredients: r.ingredients,
      alt: k > 0 ? 1 : undefined
    })
    r.ingredients.forEach((g) => { if (!byN[norm(g.id)]) NAMES[g.id] = g.id })
  })
  stats.ok++
})

const data = "// 灾厄合成树配方数据（第一批：图鉴 ob 文本解析，药水/召唤/材料）\n// 材料键 = 中文名；NAMES 表供树渲染非图鉴材料显示\n// 生成：scripts/build-calamity-recipes.js\nconst STATIONS = " + JSON.stringify(STATIONS, null, 1).replace(/"(\w+)":/g, "$1:") + "\nconst RECIPES = [\n" + RECIPES.map((r) => "  { result:\"" + r.result + "\", name:\"" + r.name + "\", count:" + r.count + ", station:\"" + r.station + "\", ingredients:[" + r.ingredients.map((g) => "{ id:\"" + g.id + "\", count:" + g.count + " }").join(",") + "]" + (r.alt ? ", alt:1" : "") + " }").join(",\n") + "\n]\nconst NAMES = " + JSON.stringify(NAMES, null, 1).replace(/"([^"]+)":/g, (m2, k) => '"' + k + '":') + "\nmodule.exports = { ver: \"2026-12-25\", STATIONS, RECIPES, NAMES }\n"
fs.writeFileSync(path.join(__dirname, "..", "pkg-cal", "data", "calamity-recipes.js"), data, "utf8")
console.log("ob 解析:", JSON.stringify(stats), "| 配方:", RECIPES.length, "条 | 非图鉴材料:", Object.keys(NAMES).length)
const sample = RECIPES[0]
console.log("样例:", JSON.stringify(sample))
