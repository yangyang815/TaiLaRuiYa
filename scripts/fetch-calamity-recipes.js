// 灾厄配方全量抓取：5 职业类目 889 页 → Recipe 段解析 → cal-craft-wiki.json
const { execSync } = require("child_process")
const fs = require("fs")
const path = require("path")
const os = require("os")

const TMP = path.join(os.tmpdir(), "cal-craft")
fs.mkdirSync(TMP, { recursive: true })
const sleep = (ms) => { const e = Date.now() + ms; while (Date.now() < e); }

const CATS = ["Category:Magic_weapons", "Category:Ranged_weapons", "Category:Melee_weapons", "Category:Rogue_weapons", "Category:Summon_weapons"]

// 1) 类目成员清单
const pages = []
CATS.forEach((cat) => {
  const jf = path.join(TMP, "members_" + cat.replace(/[:_]/g, "") + ".json")
  try {
    execSync('curl -sL --max-time 30 -A "Mozilla/5.0 Chrome/126.0" -o "' + jf + '" "https://calamitymod.wiki.gg/api.php?action=query&list=categorymembers&cmtitle=' + cat + '&cmlimit=500&format=json"', { stdio: "ignore" })
    const j = JSON.parse(fs.readFileSync(jf, "utf8"))
    ;(j.query.categorymembers || []).forEach((m) => pages.push(m.title))
  } catch (e) {}
  sleep(800)
})
const uniquePages = [...new Set(pages)]
console.log("类目成员总数（去重）:", uniquePages.length)
fs.writeFileSync(path.join(TMP, "allpages.json"), JSON.stringify(uniquePages, null, 1))

// 2) 站名标准化
const STATION_EN = {
  "By Hand": "hand", "Work Bench": "workbench", "Furnace": "furnace", "Hell Forge": "hellforge", "Hellforge": "hellforge",
  "Anvil": "anvil", "Iron Anvil": "anvil", "Lead Anvil": "anvil", "Mythril Anvil": "mythril_anvil", "Orichalcum Anvil": "mythril_anvil",
  "Demon Altar": "altar", "Crimson Altar": "altar", "Altar": "altar", "Tinkerer's Workshop": "tinkerer",
  "Placed Bottle": "bottle", "Bottle (placed)": "bottle", "Imbuing Station": "imbuing", "Ancient Manipulator": "manipulator",
  "Keg": "keg", "Cooking Pot": "cookpot", "Cauldron": "cookpot", "Water": "water", "Sink": "water",
  "Crystal": "crystal", "Draedon's Forge": "draedons_forge", "Cosmic Anvil": "cosmic_anvil", "Altar of the Accursed": "accursed_altar",
  "Living Loom": "living_loom", "Sky Mill": "sky_mill", "Ice Machine": "ice_machine", "Meat Grinder": "meat_grinder",
  "Sinister Anvil": "sinister_anvil", "Ashen Altar": "ashen_altar", "Altar of the Old Gods": "old_gods_altar"
}
const normStation = (s) => {
  const parts = s.split(/or|Or|和|、/i).map((x) => x.trim()).filter((x) => x)
  const keys = parts.map((p) => STATION_EN[p.trim()] || "")
  const valid = keys.filter((k) => k)
  return valid[0] || "unknown:" + s.slice(0, 30)
}

// 3) Recipe 段解析（竖排配方表）
function parseRecipe(html) {
  const start = html.indexOf('id="Recipe"')
  if (start < 0) return null
  const end = html.indexOf('id="Used_in"')
  const seg = html.slice(start, end > 0 ? end : start + 30000)
  // 站名：Crafting Station 后的行
  const stM = seg.match(/Crafting Station\s*<\/th>\s*<\/tr>\s*<tr>\s*<td[^>]*>([\s\S]*?)<\/td>/)
  let station = ""
  if (stM) station = stM[1].replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim()
  // 材料行：Ingredient(s) 后到 Result 前的 <tr>：链接 title + 数量
  const ingStart = seg.indexOf("Ingredient")
  const resStart = seg.indexOf(">Result<") > 0 ? seg.indexOf(">Result<") : seg.indexOf("Result")
  const ingSeg = seg.slice(ingStart, resStart > ingStart ? resStart : ingStart + 15000)
  const ingredients = []
  const rowRe = /<tr>([\s\S]*?)<\/tr>/g
  let rm
  while ((rm = rowRe.exec(ingSeg))) {
    const row = rm[1]
    const tds = row.match(/<td[^>]*>([\s\S]*?)<\/td>/g)
    if (!tds || tds.length < 2) continue
    const aM = tds[0].match(/title="([^"]+)"/)
    if (!aM) continue
    const cntM = tds[1] ? tds[1].replace(/<[^>]+>/g, "").match(/(\d+)/) : null
    ingredients.push({ en: aM[1].replace(/&#39;/g, "'").replace(/&amp;/g, "&"), count: cntM ? parseInt(cntM[1]) : 1 })
  }
  // 产出数量：Result 行的 Amount
  let count = 1
  const resRowM = seg.match(/>Result<\/th>[\s\S]*?<\/tr>\s*<tr>([\s\S]*?)<\/tr>/)
  if (resRowM) {
    const cntM = resRowM[1].replace(/<[^>]+>/g, "").match(/(\d+)\s*$/)
    if (cntM) count = parseInt(cntM[1])
  }
  if (!ingredients.length || !station) return null
  return { station: normStation(station), stationRaw: station.slice(0, 40), ingredients, count }
}

let i = 0
const collected = []
function run() {
  const title = uniquePages[i]
  const jf = path.join(TMP, "w_" + i + ".json")
  try {
    execSync('curl -sL --max-time 30 -A "Mozilla/5.0 Chrome/126.0" -o "' + jf + '" "https://calamitymod.wiki.gg/api.php?action=parse&page=' + encodeURIComponent(title.replace(/ /g, "_")) + '&prop=text&format=json"', { stdio: "ignore" })
    const t = fs.readFileSync(jf, "utf8")
    if (t.length > 500 && t.indexOf('"parse"') >= 0) {
      const j = JSON.parse(t)
      const html = j.parse.text["*"]
      const rec = parseRecipe(html)
      if (rec) {
        collected.push({ en: title, id: title.replace(/'/g, "").replace(/\s+/g, "_").toLowerCase(), name: title, count: rec.count, station: rec.station, stationRaw: rec.stationRaw, ingredients: rec.ingredients })
        console.log("✓", title, "→", rec.ingredients.length, "材料 @" + rec.stationRaw.slice(0, 20))
      } else if (i % 50 === 0) console.log("·", i, title.slice(0, 25), "(无配方)")
    }
  } catch (e) {}
  i++
  if (i < uniquePages.length) { sleep(2100); run() }
  else {
    fs.writeFileSync(path.join(__dirname, "cal-craft-wiki.json"), JSON.stringify(collected, null, 1))
    console.log("\n抓取完成:", collected.length + "/" + uniquePages.length, "条配方 → scripts/cal-craft-wiki.json")
  }
}

run()
