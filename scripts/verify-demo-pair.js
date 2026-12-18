// 抽查核验：弹幕名与武器的配对准确性（三方对照）
// A = Wiki infobox 弹幕标注（权威） / B = 清单 URL 文件名 / C = 汉化反查英文键
const { execSync } = require("child_process")
const fs = require("fs")
const path = require("path")
const os = require("os")

const TMP = path.join(os.tmpdir(), "cal-proj-verify")
fs.mkdirSync(TMP, { recursive: true })

global.wx = { getStorageSync: () => ({}) }
const DEMOS = require("../pkg-cal/data/calamity-demos")
const cal = require("../pkg-cal/data/calamity-items")

// 汉化反查：中文名 → 英文键（从 11 个 Projectiles 类目）
const PROJ_DIR = process.argv[2]
const revZh = {}
for (const f of fs.readdirSync(PROJ_DIR)) {
  if (!/^zh-Hans\.Proj\./.test(f)) continue
  const t = fs.readFileSync(path.join(PROJ_DIR, f), "utf8")
  let m
  const re1 = /^([A-Za-z0-9_]+): \{[\s\S]{0,150}?\n\s*DisplayName: (.+)$/gm
  while ((m = re1.exec(t))) revZh[m[2].trim().replace(/,\$/, "")] = m[1]
}

const SAMPLE = ["barinade", "icebreaker", "wrathwing", "yharons_kindle_staff", "star_sputter", "vesuvius"]
const norm = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, "")

for (const id of SAMPLE) {
  const e = cal.items.find((i) => i.id === id)
  const d = DEMOS.demos[id]
  if (!e || !d) { console.log("✗", id, "缺数据"); continue }
  const page = e.en.replace(/ /g, "_").replace(/'/g, "%27")
  const f = path.join(TMP, id + ".json")
  try {
    execSync('curl -sL --max-time 35 -A "Mozilla/5.0 Chrome/126.0" -o "' + f + '" "https://calamitymod.wiki.gg/api.php?action=parse&page=' + page + '&prop=text&format=json"', { stdio: "ignore" })
    const j = JSON.parse(fs.readFileSync(f, "utf8"))
    const html = j.parse.text["*"]
    const idx = html.indexOf("Projectile")
    const seg = idx >= 0 ? html.slice(idx, idx + 1200) : ""
    // A：infobox 弹幕标注名
    const nameM = seg.match(/title="([^"]{3,50})"/)
    const linkM = seg.match(/>([A-Za-z' \-]{3,40})<\/a>/)
    const wikiProj = (linkM ? linkM[1].trim() : "") || (nameM ? nameM[1].replace(/\(.*\)/, "").trim() : "")
    // B：清单 URL 文件名
    const urlBase = decodeURIComponent(d.url.split("/").pop()).replace(/\.(gif|png)$/i, "")
    // C：汉化反查英文键
    const zhKey = revZh[d.proj] || "(未命中)"
    const urlNorm = norm(urlBase)
    const zhKeyNorm = norm(zhKey)
    const wikiNorm = norm(wikiProj)
    // 一致性判定：URL 文件名 与 汉化键 / wiki 标注 任一归一相同
    const hitZh = zhKeyNorm && (urlNorm.indexOf(zhKeyNorm) >= 0 || zhKeyNorm.indexOf(urlNorm) >= 0)
    const hitWiki = wikiNorm && (urlNorm.indexOf(wikiNorm) >= 0 || wikiNorm.indexOf(urlNorm) >= 0)
    console.log("◆ " + e.n + " (" + id + ", " + e.cls + ")")
    console.log("  A wiki弹幕标注:", wikiProj || "(提取不到)", "| B URL文件名:", urlBase)
    console.log("  C 汉化[" + d.proj + "] → 键:", zhKey, hitZh ? "✓" : "—")
    console.log("  判定:", hitZh || hitWiki ? "✓ 弹幕名与武器配对成立" : "⚠ 需人工看图")
  } catch (err) {
    console.log("✗", id, err.message.slice(0, 50))
  }
}
