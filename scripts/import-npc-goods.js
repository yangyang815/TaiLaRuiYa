// NPC 商品 44 条批量补录：Wiki 抓稀有度 + icon 下载 + patch 图鉴与图标清单
// 输入：scripts/npc-goods-lookup.json（hit 44 条，含 npc/n/p/key/catFile）
// 输出：pkg-cal/data/calamity-items.js 追加 44 条 + calamity-item-icons.js 追加 44 条映射
const { execSync } = require("child_process")
const fs = require("fs")
const path = require("path")
const os = require("os")

const TMP = path.join(os.tmpdir(), "cal-npc-goods")
fs.mkdirSync(TMP, { recursive: true })
const lookup = require("./npc-goods-lookup.json").hit

const NPC_NAME = { seaking: "海王", salesman: "酿酒师", bandit: "强盗", archmage: "大法师", witch: "女巫" }
const CAT_MAP = (catFile) => {
  if (/^Weapons_/.test(catFile)) return { cat: "weapon", cls: catFile.split("_")[1].toLowerCase() }
  if (/^Accessories_/.test(catFile)) return { cat: "accessory" }
  if (catFile === "Potions") return { cat: "potion" }
  if (catFile === "SummonItems") return { cat: "summon" }
  if (catFile === "Pets") return { cat: "pet" }
  return { cat: "material" } // Ammo/Tools/Placeables 兜底归材料
}
const snake = (key) => key.replace(/([a-z0-9])([A-Z])/g, "$1_$2").replace(/([A-Z]+)([A-Z][a-z])/g, "$1_$2").toLowerCase()

global.wx = { getStorageSync: () => ({}) }
const cal = require("../pkg-cal/data/calamity-items")
const existIds = new Set(cal.items.map((i) => i.id))
const existIcons = require("../pkg-cal/data/calamity-item-icons")

const records = []
let idx = 0

function fetchOne(rec) {
  const page = rec.key.replace(/ /g, "_").replace(/'/g, "%27")
  const jf = path.join(TMP, rec.key + ".json")
  let rare = ""
  try {
    if (!fs.existsSync(jf) || fs.statSync(jf).size < 500) {
      execSync('curl -sL --max-time 35 -A "Mozilla/5.0 Chrome/126.0" -o "' + jf + '" "https://calamitymod.wiki.gg/api.php?action=parse&page=' + page + '&prop=text&format=json"', { stdio: "ignore" })
    }
    const j = JSON.parse(fs.readFileSync(jf, "utf8"))
    const html = j.parse.text["*"]
    // 稀有度：Rarity_color_N 图标 或 alt="N 级"
    const rm = html.match(/Rarity_color_(\d+)\.png/) || html.match(/alt="(\d+)\s*级"/)
    if (rm) rare = rm[1]
  } catch (e) { /* rare 留空 */ }
  // icon 下载
  const iconUrl = "https://calamitymod.wiki.gg/wiki/Special:FilePath/" + encodeURIComponent(rec.key) + ".png"
  const raw = path.join(TMP, "icon_" + rec.key + ".bin")
  let iconExt = ""
  try {
    execSync('curl -sL --max-time 25 -A "MicroMessenger/8.0" -o "' + raw + '" "' + iconUrl + '"', { stdio: "ignore" })
    const b = fs.readFileSync(raw)
    if (b[0] === 0x89) iconExt = "png"
    else if (b[0] === 0x47) iconExt = "gif"
  } catch (e) {}
  if (iconExt) fs.copyFileSync(raw, path.join(__dirname, "..", "pkg-cal", "assets", "item", snake(rec.key) + "." + iconExt))
  return { rare, iconExt }
}

function run() {
  const rec = lookup[idx]
  const id = snake(rec.key)
  const dup = existIds.has(id) ? "（id 冲突！）" : ""
  const { rare, iconExt } = fetchOne(rec)
  const { cat, cls } = CAT_MAP(rec.catFile)
  const ob = "从「" + (NPC_NAME[rec.npc] || rec.npc) + "」处购买" + (rec.p ? "（" + rec.p + "）" : "") + (rec.cond ? "。" + rec.cond : "") + "。"
  records.push({
    id, n: rec.n, en: rec.key, cat, cls: cls || "", rare: rare || "",
    ob, iconFile: iconExt ? snake(rec.key) + "." + iconExt : "", dup
  })
  console.log((iconExt ? "✓" : "·") + (dup ? "⚠冲突" : ""), id, "rare:" + (rare || "?"), rec.catFile)
  idx++
  if (idx < lookup.length) setTimeout(run, 450)
  else finish()
}

function finish() {
  const valid = records.filter((r) => !r.dup)
  // patch calamity-items.js：items 数组尾部插入
  const itemsFile = path.join(__dirname, "..", "pkg-cal", "data", "calamity-items.js")
  let t = fs.readFileSync(itemsFile, "utf8")
  const lines = valid.map((r) => {
    let s = '    { id:"' + r.id + '", n:"' + r.n + '", en:"' + r.en + '", cat:"' + r.cat + '"'
    if (r.cls) s += ', cls:"' + r.cls + '"'
    if (r.rare) s += ', rare:"' + r.rare + '"'
    s += ', ob:"' + r.ob + '" }'
    return s
  })
  const arrEnd = t.lastIndexOf("  ]\n}")
  t = t.slice(0, arrEnd) + "    ,\n" + lines.join(",\n") + "\n" + t.slice(arrEnd)
  t = t.replace("]\n}", "  ]\n}") // 规范缩进
  // 头部注释追加批次说明
  t = t.replace("// 材料/召唤", "// 44 条 NPC 商店商品补录（海王/酿酒师/强盗/大法师货单，2026-12-25，npc-goods 管线）\n// 材料/召唤")
  fs.writeFileSync(itemsFile, t, "utf8")

  // append icons 映射
  const iconsFile = path.join(__dirname, "..", "pkg-cal", "data", "calamity-item-icons.js")
  let it = fs.readFileSync(iconsFile, "utf8")
  const iconLines = valid.filter((r) => r.iconFile).map((r) => '"' + r.id + '":"/pkg-cal/assets/item/' + r.iconFile + '"')
  it = it.replace(/"\}$/, (iconLines.length ? "," + iconLines.join(",") : "") + "\n}")
  fs.writeFileSync(iconsFile, it, "utf8")

  fs.writeFileSync(path.join(__dirname, "npc-goods-records.json"), JSON.stringify(records, null, 1))
  console.log("\n补录:", valid.length, "条 | icon:", valid.filter((r) => r.iconFile).length, "张 | id 冲突:", records.filter((r) => r.dup).length)
}

run()
