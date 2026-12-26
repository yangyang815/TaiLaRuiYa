// NPC 商品详情页信息核对：rare / 价格 / 条件 vs 官方 Wiki
const fs = require("fs")
const path = require("path")
const os = require("os")

const TMP = path.join(os.tmpdir(), "cal-npc-goods")
const NPCS = [
  { id: "seaking", cn: "海王", page: "Sea King" },
  { id: "salesman", cn: "可疑猪贩", page: "Shady Salesman" },
  { id: "bandit", cn: "强盗", page: "Bandit" },
  { id: "archmage", cn: "大法师", page: "Archmage" }
]
const COIN = { "Platinum Coin": "白金", "Gold Coin": "金", "Silver Coin": "银", "Copper Coin": "铜" }
const norm = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9\u4e00-\u9fa5]/g, "")
const enNorm = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9]/g, "")

global.wx = { getStorageSync: () => ({}) }
const nd = require("../pkg-cal/data/calamity-npcs")
const cal = require("../pkg-cal/data/calamity-items")
const byId = {}
cal.items.forEach((i) => { byId[i.id] = i })

// 1) wiki 货单结构化：en → { coins, avail }
const wiki = {} // npcId:en → { coinsStr, availText, en }
for (const npc of NPCS) {
  const j = JSON.parse(fs.readFileSync(path.join(TMP, "npcpage_" + npc.id + ".json"), "utf8"))
  const html = j.parse.text["*"]
  const start = html.indexOf('id="Items_sold"')
  const seg = html.slice(start, start + 60000)
  const trRe = /<tr>([\s\S]*?)<\/tr>/g
  let m
  while ((m = trRe.exec(seg))) {
    const row = m[1]
    const tds = row.match(/<td[^>]*>([\s\S]*?)<\/td>/g)
    if (!tds || tds.length < 3) continue
    const aM = row.match(/<a[^>]*href="\/wiki\/([^"]+)"[^>]*title="([^"]+)"/)
    if (!aM) continue
    const en = aM[2].replace(/&amp;/g, "&").replace(/&#39;/g, "'")
    if (/^(Moon phase|Edit|Hardmode|Biome|Mechanical Bosses|Wall of Flesh|Nurse|Pirate|Goblin Invasion|Golem|Moon Lord|Calamitas|Devourer|Yharon|Plantera|Frost Moon|Minibosses|Dreadnautilus|Blood Moon|Any Pylon|Category)/i.test(en)) continue
    // Cost：数字 + coin alt
    const coinRe = /(\d+)\s*(?:<[^>]+>)*\s*(?:<img[^>]*alt="([^"]+)"|title="([^"]+)")/g
    let cm, coins = []
    const costTd = tds[1] || ""
    const nums = [...costTd.matchAll(/>(\d+)\s*</g)].map((x) => x[1])
    const units = [...costTd.matchAll(/alt="([^"]+Coin)"/g)].map((x) => x[1])
    nums.forEach((n2, k) => { coins.push(n2 + (COIN[units[k]] || units[k] || "?")) })
    const avail = tds[2] ? tds[2].replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim().replace(/&#160;/g, " ") : ""
    wiki[npc.id + "|" + enNorm(en)] = { coins: coins.join(" ") || "?", avail, npcCn: npc.cn }
  }
}

// 2) rare 索引：遍历缓存 JSON 建 en-title → rare
const rareIdx = {}
for (const f of fs.readdirSync(TMP)) {
  if (!/^(r3_|r4p_|r6_|npcpage_)/.test(f) || !f.endsWith(".json")) continue
  try {
    const j = JSON.parse(fs.readFileSync(path.join(TMP, f), "utf8"))
    if (!j.parse) continue
    const html = j.parse.text["*"]
    const rm = html.match(/alt="Rarity Level:\s*(\d+)"/i)
    if (rm) rareIdx[j.parse.title] = rm[1]
  } catch (e) {}
}

// 3) 本地商品全量（含 shop p/cond）
const localGoods = []
nd.npcs.forEach((n) => (n.shop || []).forEach((g) => {
  const e = byId[g.iid || ""] || cal.items.find((i) => norm(i.n) === norm(g.n) || (i.en && norm(i.en) === norm(g.n)))
  localGoods.push({ npc: n.id, npcCn: n.n, n: g.n, p: g.p || "", cond: g.cond || "", item: e })
}))

// 4) 逐条核对
const issues = []
localGoods.forEach((g) => {
  const e = g.item
  if (!e) return // 原版物品/未收录（已知的 6+21 部分）
  // wiki 行匹配：en 名
  const enKey = g.npc + "|" + enNorm(e.en || "")
  const w = wiki[enKey] || wiki[g.npc + "|" + enNorm(e.n)]
  if (!w) { issues.push({ t: "无wiki行", id: e.id, n: e.n, npc: g.npcCn }); return }
  // a. rare
  const wr = rareIdx[e.en] || ""
  if (wr && e.rare && wr !== e.rare) issues.push({ t: "稀有度", id: e.id, n: e.n, npc: g.npcCn, local: e.rare + " 级", wiki: wr + " 级" })
  else if (wr && !e.rare) issues.push({ t: "稀有度缺失", id: e.id, n: e.n, npc: g.npcCn, wiki: wr + " 级" })
  // b. 价格（数字+币种逐一比对）
  if (g.p && w.coins !== "?") {
    const lp = g.p.replace(/（|）/g, "").trim()
    if (norm(lp) !== norm(w.coins.replace(/\s+/g, ""))) {
      // 容差：wiki "10 银铜"混合单位 vs 本地"1金"等值换算——只报数字币种直译不符
      issues.push({ t: "价格", id: e.id, n: e.n, npc: g.npcCn, local: lp, wiki: w.coins })
    }
  }
  // c. 条件缺失检查（本地 cond 空但 wiki 有实质条件）
  if (!g.cond && w.avail && !/^Always available/i.test(w.avail)) {
    issues.push({ t: "条件缺失", id: e.id, n: e.n, npc: g.npcCn, wiki: w.avail.slice(0, 50) })
  }
})

// 5) 报告
const byT = {}
issues.forEach((x) => { byT[x.t] = (byT[x.t] || 0) + 1 })
console.log("核对商品:", localGoods.filter((g) => g.item).length, "条 | 差异:", issues.length)
Object.entries(byT).forEach(([t, n]) => console.log("  " + t + ": " + n))
issues.forEach((x) => {
  console.log("  [" + x.t + "] " + x.npc + "·" + x.n + (x.local ? " 本地:" + x.local : "") + (x.wiki ? " ↔ wiki:" + x.wiki : ""))
})
