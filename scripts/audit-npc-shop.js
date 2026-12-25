// NPC 货单核对：官方 Wiki 商店表 vs 本地 calamity-npcs.shop
const { execSync } = require("child_process")
const fs = require("fs")
const path = require("path")
const os = require("os")

const TMP = path.join(os.tmpdir(), "cal-npc-goods")
const PROJ = process.argv[2] // calloc 路径（Items 汉化类目）

const norm = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9\u4e00-\u9fa5]/g, "")

// 汉化包：en-key-norm → 中文名（桥接 wiki 英文标题 ↔ 本地中文）
const en2cn = {}
for (const f of fs.readdirSync(PROJ)) {
  if (!/^zh-Hans\.Items\./.test(f)) continue
  const t = fs.readFileSync(path.join(PROJ, f), "utf8")
  let m
  const re1 = /^([A-Za-z0-9_]+): \{[\s\S]{0,200}?\n\s*DisplayName: (.+)$/gm
  while ((m = re1.exec(t))) en2cn[norm(m[1])] = m[2].trim().replace(/,\$/, "")
  const re2 = /^([A-Za-z0-9_]+)\.DisplayName: (.+)$/gm
  while ((m = re2.exec(t))) en2cn[norm(m[1])] = m[2].trim().replace(/,\$/, "")
}

const NPCS = [
  { id: "seaking", page: "Sea King" },
  { id: "salesman", page: "Shady Salesman" },
  { id: "bandit", page: "Bandit" },
  { id: "archmage", page: "Archmage" },
  { id: "witch", page: "Brimstone Witch" }
]

// 从渲染页提取货单：Items_sold / Inventory 段表格里的商品链接（Item 列）
function extractShop(html) {
  const items = []
  const re = /<a[^>]*href="\/wiki\/([^"]+)"[^>]*title="([^"]+)"/gi
  // 锚点列表：Items_sold（主货单）与 Inventory（库存段，部分 NPC 有）
  ;["Items_sold"].forEach((anchor) => {
    const start = html.indexOf('id="' + anchor + '"')
    if (start < 0) return
    const seg = html.slice(start, start + 40000)
    // 段结束：下一个 h2/h3 标题
    const endM = seg.match(/<h2[^>]*>/)
    const body = endM ? seg.slice(0, seg.indexOf(endM[0]) + 200) : seg.slice(0, 60000)
    let m
    while ((m = re.exec(body))) {
      const title = m[2].replace(/&amp;/g, "&").replace(/&#39;/g, "'")
      if (/^(Category|File|Template|Terraria Wiki|Calamity Mod Wiki|NPCs|Buffs|Debuffs|Expert|Master)/i.test(title)) continue
      items.push(title)
    }
    re.lastIndex = 0
  })
  return [...new Set(items)]
}

const nd = require("../pkg-cal/data/calamity-npcs")
const report = []

for (const npc of NPCS) {
  const jf = path.join(TMP, "npcpage_" + npc.id + ".json")
  try {
    execSync('curl -sL --max-time 40 -A "Mozilla/5.0 Chrome/126.0" -o "' + jf + '" "https://calamitymod.wiki.gg/api.php?action=parse&page=' + npc.page.replace(/ /g, "_") + '&prop=text&format=json"', { stdio: "ignore" })
    const j = JSON.parse(fs.readFileSync(jf, "utf8"))
    const html = j.parse.text["*"]
    const wikiItems = extractShop(html)
    const local = nd.npcs.find((n) => n.id === npc.id)
    const localCn = (local.shop || []).map((g) => g.n)
    // wiki 英文 → 中文（经汉化包）
    const wikiCn = (wikiItems || []).map((t) => en2cn[norm(t)] || "【未译:" + t + "】")
    // 噪音过滤：编辑链接 / 月相图标 / 机械 Boss 等非商品项
    const isNoise = (c) => c.includes("Edit section") || /^【未译:(Moon phase|Mechanical Bosses|Wall of Flesh|Plantera)/.test(c)
    const shopCn = wikiCn.filter((c) => !isNoise(c))
    console.log("  [debug] localCn 前6:", localCn.slice(0, 6).join(" | "))
    // 对比：以 wiki 为基准找本地遗漏；以本地为基准找 wiki 没有（疑似多余）
    const wikiCnNorm = new Set(shopCn.map(norm))
    const localCnNorm = new Set(localCn.map(norm))
    const missed = shopCn.filter((c) => !localCnNorm.has(norm(c)))
    const extra = localCn.filter((c) => !wikiCnNorm.has(norm(c)))
    report.push({
      npc: npc.id + " (" + npc.page + ")",
      wikiCount: wikiItems === null ? "页面无 Shop 段" : (wikiItems || []).length,
      localCount: localCn.length,
      missed: missed,
      extra: extra
    })
  } catch (e) {
    report.push({ npc: npc.id, error: e.message.slice(0, 60) })
  }
  // 等待防限流
  const e2 = Date.now() + 2200
  while (Date.now() < e2);
}

let bad = 0
report.forEach((r) => {
  if (r.error) { console.log("✗ " + r.npc + " 抓取失败: " + r.error); bad++; return }
  const miss = r.missed.length, extra = r.extra.length
  console.log((miss + extra === 0 ? "✓ " : "⚠ ") + r.npc + " | wiki " + r.wikiCount + " 件 vs 本地 " + r.localCount + " 件")
  if (miss) { console.log("    本地遗漏 " + miss + ": " + r.missed.join("、")); bad++ }
  if (extra) { console.log("    本地多出 " + extra + ": " + r.extra.join("、")); bad++ }
})
console.log(bad === 0 ? "\n结论：5 个 NPC 货单与 Wiki 全部一致 ✓" : "\n结论：存在 " + bad + " 处差异")
