// NPC 商店商品批量反查：CalamityCN 汉化包（中文 → key + 类目）
const fs = require("fs")
const path = require("path")

const PROJ = process.argv[2] // /tmp/calloc 的 Windows 路径
const nd = require("../pkg-cal/data/calamity-npcs")

const norm = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9\u4e00-\u9fa5]/g, "")

// 汉化包：类目 → { key: 中文名 }
const catalog = {}
for (const f of fs.readdirSync(PROJ)) {
  if (!/^zh-Hans\.(Items\.)/.test(f)) continue
  const catFile = f.replace("zh-Hans.Items.", "").replace(".hjson", "")
  const t = fs.readFileSync(path.join(PROJ, f), "utf8")
  let m
  // 两种格式：Key: { ... DisplayName: xxx } / Key.DisplayName: xxx
  const re1 = /^([A-Za-z0-9_]+): \{[\s\S]{0,200}?\n\s*DisplayName: (.+)$/gm
  while ((m = re1.exec(t))) {
    const cn = m[2].trim().replace(/,\$/, "")
    if (!catalog[norm(cn)]) catalog[norm(cn)] = { key: m[1], cat: catFile }
  }
  const re2 = /^([A-Za-z0-9_]+)\.DisplayName: (.+)$/gm
  while ((m = re2.exec(t))) {
    const cn = m[2].trim().replace(/,\$/, "")
    if (!catalog[norm(cn)]) catalog[norm(cn)] = { key: m[1], cat: catFile }
  }
}

// NPC 商品反查
const out = { hit: [], miss: [] }
nd.npcs.forEach((n) => (n.shop || []).forEach((g) => {
  const c = catalog[norm(g.n)]
  if (c) out.hit.push({ npc: n.id, n: g.n, p: g.p, cond: g.cond || "", key: c.key, catFile: c.cat })
  else out.miss.push(n.id + ":" + g.n)
}))

console.log("反查命中:", out.hit.length, "| 未命中:", out.miss.length)
console.log("未命中:", out.miss.join(" | "))
// 类目分布
const cats = {}
out.hit.forEach((h) => { cats[h.catFile] = (cats[h.catFile] || 0) + 1 })
console.log("类目分布:", JSON.stringify(cats, null, 1))
fs.writeFileSync(path.join(__dirname, "npc-goods-lookup.json"), JSON.stringify(out, null, 1))
console.log("→ scripts/npc-goods-lookup.json")
