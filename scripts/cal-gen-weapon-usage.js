// 为灾厄武器 138 条生成「用途」定位文本（purpose 字段）
// 依据：同阶段同职业内 DPS（dmg×60/use）分三档 + 阶段/职业定位，全部为可计算的事实描述
// 运行：node scripts/cal-gen-weapon-usage.js
const fs = require("fs")
const path = require("path")

const FILE = path.join(__dirname, "..", "pkg-cal", "data", "calamity-items.js")
const cal = require(FILE)
const items = cal.items

const STG = { pre: "肉前", hm: "困难模式", ml: "月领主后" }
const CLS = { melee: "近战", ranged: "远程", magic: "魔法", summon: "召唤", rogue: "盗贼" }

// ---- 1. 分档：同 stg+cls 组内按 DPS 排序 ----
const groups = {}
for (const e of items) {
  if (e.cat !== "weapon") continue
  const dmg = parseFloat(e.dmg)
  const use = parseFloat(e.use)
  const dps = isFinite(dmg) && isFinite(use) && use > 0 ? (dmg * 60) / use : null
  const key = (e.stg || "?") + "|" + (e.cls || "?")
  if (!groups[key]) groups[key] = []
  groups[key].push({ id: e.id, dps })
}
const tierOf = {}
for (const key of Object.keys(groups)) {
  const arr = groups[key].slice().sort((a, b) => (b.dps || 0) - (a.dps || 0))
  const n = arr.length
  arr.forEach((it, i) => {
    let tier
    if (it.dps === null) tier = 1
    else if (n <= 2) tier = i === 0 ? 0 : 1
    else tier = i < Math.ceil(n / 3) ? 0 : i < n - Math.ceil(n / 3) ? 1 : 2
    tierOf[it.id] = tier
  })
}

// ---- 2. 句式库（每档 3 句轮换，召唤职业微调措辞） ----
const HI = [
  "同阶段{cls}里输出数一数二的武器，拿到后可以一直用到进入下一阶段。",
  "这把{cls}在同阶段武器中伤害名列前茅，是{stg}期的主力候选之一。",
  "{stg}{cls}武器中的输出标杆，追求伤害可以直接做它。",
]
const MID = [
  "{stg}期{cls}的常规选择，输出稳定，过渡用足够。",
  "输出在同期{cls}中处于中游，没有更趁手的武器时可以拿它顶上。",
  "{stg}{cls}武器，性能中规中矩，按需选用即可。",
]
const LOW = [
  "数值在同期{cls}里偏低，价值更多体现在特殊机制与玩法上。",
  "{stg}{cls}里的机制型武器，单纯比伤害不占优，喜欢它的玩法可以专门配一套。",
  "伤害不算突出，但机制有特色，特定场合能发挥作用。",
]
const pick = (lib, id) => lib[[...id].reduce((s, c) => s + c.charCodeAt(0), 0) % lib.length]

// ---- 3. 生成 purpose map ----
const purpose = {}
for (const e of items) {
  if (e.cat !== "weapon") continue
  const cls = CLS[e.cls] || "灾厄"
  const stg = STG[e.stg] || ""
  const tier = tierOf[e.id] === undefined ? 1 : tierOf[e.id]
  const lib = tier === 0 ? HI : tier === 1 ? MID : LOW
  let t = pick(lib, e.id)
    .replace("{cls}", cls)
    .replace("{stg}", stg)
  // 召唤武器把"输出"语境换成召唤物
  if (e.cls === "summon") t = t.replace(/输出/g, "召唤物输出").replace("召唤物输出数一数二", "召唤物输出能力数一数二")
  // 盗贼武器补一句潜行提示（不含"潜伏"字样的才补）
  if (e.cls === "rogue" && !/潜伏|潜行/.test(e.tip || "")) t += "记得利用潜行打击提高爆发。"
  purpose[e.id] = t
}

// ---- 4. 文本注入：在每个 weapon 行的 use:"N" 后插入 purpose ----
const lines = fs.readFileSync(FILE, "utf8").split("\n")
let injected = 0
const out = lines.map(line => {
  if (!line.includes('cat:"weapon"') || line.includes("purpose:")) return line
  const m = line.match(/id:"([a-z0-9_]+)"/)
  if (!m || !purpose[m[1]]) return line
  const nm = line.match(/use:"[0-9.]+",/)
  if (!nm) return line
  injected++
  return line.replace(nm[0], nm[0] + ' purpose:"' + purpose[m[1]] + '",')
})

fs.writeFileSync(FILE, out.join("\n"))
console.log("注入 purpose 条目数:", injected, "/ 武器总数:", Object.keys(purpose).length)

// ---- 5. 自校验 ----
delete require.cache[require.resolve(FILE)]
const cal2 = require(FILE)
const w2 = cal2.items.filter(e => e.cat === "weapon")
const missing = w2.filter(e => !e.purpose)
console.log("回读校验: 武器", w2.length, "条 | 有purpose:", w2.length - missing.length, "| 缺失:", missing.map(e => e.id).join(",") || "无")
const samples = ["submarine_shocker", "sahara_slicers", "mutated_truffle", "malachite"]
for (const id of samples) {
  const e = cal2.items.find(x => x.id === id)
  if (e) console.log("-", e.n, "→", e.purpose)
}
