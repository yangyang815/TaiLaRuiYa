// NPC 商品 round6：剩余 28 件未命中商品补录（en 名从 wiki 货单行直接获取）
const { execSync } = require("child_process")
const fs = require("fs")
const path = require("path")
const os = require("os")

const TMP = path.join(os.tmpdir(), "cal-npc-goods")
const sleep = (ms) => { const e = Date.now() + ms; while (Date.now() < e); }
global.wx = { getStorageSync: () => ({}) }
const nd = require("../pkg-cal/data/calamity-npcs")
const cal = require("../pkg-cal/data/calamity-items")
const norm = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9\u4e00-\u9fa5]/g, "")
const enNorm = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9]/g, "")

// 已收录（n/en 双向）
const have = new Set()
cal.items.forEach((i) => { have.add(norm(i.n)); have.add(enNorm(i.en)) })

// NPC 中文名映射
const NPC_NAME = { seaking: "海王", salesman: "可疑猪贩", bandit: "强盗", archmage: "大法师", witch: "硫火女巫" }

// 1) 从 5 个 NPC wiki 页 dump 货单行（en 名 + 价格 + 条件），建立 中文名→wiki行 映射
const NPCS = [
  { id: "seaking", page: "Sea King" },
  { id: "salesman", page: "Shady Salesman" },
  { id: "bandit", page: "Bandit" },
  { id: "archmage", page: "Archmage" }
]
const wikiRows = {} // norm(本地中文) → { en, p, cond }
NPCS.forEach((npc) => {
  const jf = path.join(TMP, "npcpage_" + npc.id + ".json")
  const j = JSON.parse(fs.readFileSync(jf, "utf8"))
  const html = j.parse.text["*"]
  const start = html.indexOf('id="Items_sold"')
  const seg = html.slice(start, start + 60000)
  const trRe = /<tr>([\s\S]*?)<\/tr>/g
  let m
  while ((m = trRe.exec(seg))) {
    const row = m[1]
    const tds = row.match(/<td[^>]*>([\s\S]*?)<\/td>/g)
    if (!tds || tds.length < 2) continue
    const aM = row.match(/<a[^>]*href="\/wiki\/([^"]+)"[^>]*title="([^"]+)"/)
    if (!aM) continue
    const en = aM[2].replace(/&amp;/g, "&").replace(/&#39;/g, "'")
    if (/^(Category|File|Template|Moon phase|Edit|Hardmode|Biome|Mechanical Bosses|Wall of Flesh|Nurse|Pirate Invasion|Goblin Invasion|Golem|Moon Lord|Calamitas Clone|The Devourer of Gods|Yharon|Plantera|Wall|Frost Moon|Minibosses|Dreadnautilus|Blood Moon)/i.test(en)) continue
    const cost = tds[1] ? tds[1].replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim() : ""
    const cond = tds[2] ? tds[2].replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim().slice(0, 80) : ""
    wikiRows[npc.id + "|" + enNorm(en)] = { en, cost, cond }
    // 双向：中文名在行文本里出现的（如"冰立方"对应 Frozen Cube 无法直接对应——用本地中文名找不到 wiki en……）
  }
  sleep && null
})
console.log("wiki 货单行:", Object.keys(wikiRows).length)

// 2) 未命中商品清单（本地 n 有，图鉴无）
const pending = []
nd.npcs.forEach((n) => (n.shop || []).forEach((g) => {
  if (!have.has(norm(g.n))) pending.push({ npc: n.id, n: g.n, p: g.p || "" })
}))
console.log("待补录:", pending.length, "件")
pending.forEach((p) => console.log("  " + p.npc + ":" + p.n))

// 3) en 名人工映射表（依据本轮 wiki 货单核对结论）
const EN_MAP = {
  冰立方: "Frozen Cube", 气功念珠: "Trinket of Chi", 黑暗之心: "Heart of Darkness", 压力药丸: "Stress Pills",
  老旧骰子: "Old Die", 猛虎攀爬装备: "Tiger Climbing Gear", 冰点滴: "IV Drip on the Rocks",
  精准手套: "Glove of Precision", 鲁莽手套: "Glove of Recklessness", 虚空掠夺者: "Ethereal Extorter",
  敬天神盗盒: "Venerated Locket", 浴火龙鳞: "Dragon Scales", 永冻秘药: "Permafrost's Concoction",
  魔法围巾帽: "Magic Scarf and Hat", 红温诱饵: "Rage Bait", 老伙计钓竿: "Trusty Old Rod",
  强欲之瓮: "Urn of Avarice", 钓鱼大盘: "Fish Stocks", 契约: "The Pact", 丰碑: "The Monument",
  魔猪的礼物: "The Gift", 角斗士金锁: "Gladiator's Locket", 卢克索的礼物: "Luxor's Gift",
  真菌共生体: "Fungal Symbiote", 不稳定花岗岩核心: "Unstable Granite Core"
}

const snake = (key) => key.replace(/'/g, "").replace(/([a-z0-9])([A-Z])/g, "$1_$2").replace(/([A-Z]+)([A-Z][a-z])/g, "$1_$2").toLowerCase()
const plan = pending.map((p) => {
  const en = EN_MAP[p.n] || ""
  return Object.assign({}, p, { en, id: en ? snake(en) : "" })
})
fs.writeFileSync(path.join(__dirname, "npc-goods-r6-plan.json"), JSON.stringify(plan, null, 1))
console.log("\n补录计划:", plan.filter((p) => p.en).length, "条有 en |", plan.filter((p) => !p.en).length, "条无法定 en（保持纯文本）")
plan.filter((p) => !p.en).forEach((p) => console.log("  ✗ 无 en:", p.npc + ":" + p.n))
