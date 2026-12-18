// 灾厄武器弹幕资源全量配对（扩容）
// 输入：calamity-items.js 全部 cat=weapon 条目
// 流程：渲染 HTML infobox 找 Projectile 标注 → 提取 /images/ 图（GIF 优先）→ 微信 UA 直链 200 校验（-L）
// 输出：scripts/proj-full-report.json（id → { url, kind, projEn, size }）
const { execSync } = require("child_process")
const fs = require("fs")
const path = require("path")
const os = require("os")

const TMP = path.join(os.tmpdir(), "cal-proj-full")
fs.mkdirSync(TMP, { recursive: true })

global.wx = { getStorageSync: () => ({}) }
const cal = require("../pkg-cal/data/calamity-items")
const weapons = cal.items.filter(i => i.cat === "weapon" && i.en)

const SKIP = new Set(["photon_ripper", "the_jailor", "surge_driver", "vehemence", "heresy", "perdition", "condemnation"]) // 一期已入库
const targets = weapons.filter(w => !SKIP.has(w.id))
console.log("全量配对:", targets.length, "把（跳过已入库", SKIP.size, "）")

const out = {}
let idx = 0

function pair(id, en) {
  const page = en.replace(/ /g, "_").replace(/'/g, "%27")
  const f = path.join(TMP, id + ".json")
  execSync('curl -sL --max-time 35 -A "Mozilla/5.0 Chrome/126.0" -o "' + f + '" "https://calamitymod.wiki.gg/api.php?action=parse&page=' + page + '&prop=text&format=json"', { stdio: "ignore" })
  let html
  try {
    const j = JSON.parse(fs.readFileSync(f, "utf8"))
    html = j.parse.text["*"]
  } catch (e) { return null }
  if (!html) return null
  const idx = html.indexOf("Projectile")
  if (idx < 0) return null
  const seg = html.slice(idx, idx + 1500)
  // 弹幕英文名（infobox 行文字）
  const nameM = seg.match(/>([A-Za-z' \-]{3,40})<\/a>/)
  const projEn = nameM ? nameM[1].trim() : en
  // 图：GIF 优先（动画），其次 PNG
  const imgs = (seg.match(/src="(\/images\/[^"]+\.(?:gif|png))[^"]*"/gi) || []).map(m => m.slice(5, -1).split("?")[0])
  if (!imgs.length) return null
  const gif = imgs.find(i => /\.gif$/i.test(i))
  const pick = gif || imgs[0]
  // 直链校验（微信 UA + -L 跟随）
  const url = "https://calamitymod.wiki.gg" + encodeURI(pick)
  const raw = path.join(TMP, id + ".bin")
  let code = "000"
  try {
    // 注意：不能加 stdio:"ignore"——会吞掉 -w %{http_code} 的 stdout 导致 execSync 返回 null
    code = execSync('curl -sL --max-time 25 -A "MicroMessenger/8.0" -o "' + raw + '" -w "%{http_code}" "' + url + '"').toString().trim()
  } catch (e) {
    return null
  }
  if (code !== "200") return null
  const b = fs.readFileSync(raw)
  const kind = b[0] === 0x47 ? "GIF" : b[0] === 0x89 ? "PNG" : null
  if (!kind) return null
  return { url, kind, projEn, size: b.length }
}

function run() {
  const w = targets[idx]
  const r = pair(w.id, w.en)
  if (r) {
    out[w.id] = r
    console.log("✓", w.id, r.kind, (r.size / 1024).toFixed(1) + "KB", r.projEn)
  } else {
    console.log("·", w.id, "(无)")
  }
  idx++
  if (idx % 15 === 0) console.log("--- 进度", idx + "/" + targets.length, "命中", Object.keys(out).length)
  if (idx < targets.length) setTimeout(run, 700)
  else {
    fs.writeFileSync(path.join(__dirname, "proj-full-report.json"), JSON.stringify(out, null, 1))
    console.log("\n完成:", Object.keys(out).length + "/" + targets.length, "→ scripts/proj-full-report.json")
  }
}

run()
