// 无特效武器二次配对（改进版）：infobox 全图扫描 + 命名猜测直链
// 过滤规则：排除武器本体图（文件名≈en）、地图图、指示器图；GIF 优先
const { execSync } = require("child_process")
const fs = require("fs")
const path = require("path")
const os = require("os")

const TMP = path.join(os.tmpdir(), "cal-demo2")
fs.mkdirSync(TMP, { recursive: true })

global.wx = { getStorageSync: () => ({}) }
const cal = require("../pkg-cal/data/calamity-items")
const DEMOS = require("../pkg-cal/data/calamity-demos")

const targets = cal.items.filter((i) => i.cat === "weapon" && i.en && !DEMOS.demos[i.id])
console.log("二次配对:", targets.length, "把")

const norm = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, "")
const out = {}
let idx = 0

function probe(url, raw) {
  let code = "000"
  try {
    code = execSync('curl -sL --max-time 20 -A "MicroMessenger/8.0" -o "' + raw + '" -w "%{http_code}" "' + url + '"').toString().trim()
  } catch (e) { return null }
  if (code !== "200") return null
  const b = fs.readFileSync(raw)
  if (b[0] === 0x47) return { kind: "GIF", size: b.length, raw }
  if (b[0] === 0x89) return { kind: "PNG", size: b.length, raw }
  return null
}

function pair(id, en) {
  const page = en.replace(/ /g, "_").replace(/'/g, "%27")
  const jf = path.join(TMP, id + ".json")
  if (!fs.existsSync(jf) || fs.statSync(jf).size < 500) {
    execSync('curl -sL --max-time 35 -A "Mozilla/5.0 Chrome/126.0" -o "' + jf + '" "https://calamitymod.wiki.gg/api.php?action=parse&page=' + page + '&prop=text&format=json"', { stdio: "ignore" })
  }
  let html = ""
  try {
    const j = JSON.parse(fs.readFileSync(jf, "utf8"))
    html = j.parse.text["*"]
  } catch (e) { return null }
  if (!html) return null

  const enN = norm(en)
  // 1) infobox 全图扫描：从首图到 Crafting/Notes 标题（infobox 结束区）
  let window = html.slice(0, 40000)
  const cut = window.search(/id="(Crafting|Usage|Notes|Triva|History)"/)
  if (cut > 500) window = window.slice(0, cut)
  const all = (window.match(/src="(\/images\/[^"]+\.(?:gif|png))[^"]*"/gi) || []).map((m) => m.slice(5, -1).split("?")[0])
  const cands = all.filter((u) => {
    const base = norm(decodeURIComponent(u.split("/").pop()).replace(/\.(gif|png)$/i, ""))
    if (base === enN) return false                                  // 武器本体
    if (/^(expert|master|journey)[a-z]*indicator/.test(base)) return false
    if (/map$/.test(base)) return false                             // 地图图标
    if (/^(usedin|craftedfrom)/.test(base)) return false
    return true
  })
  const gifC = cands.find((u) => /\.gif$/i.test(u))
  const pick = gifC || cands[0]
  if (pick) {
    const r = probe("https://calamitymod.wiki.gg" + encodeURI(pick), path.join(TMP, id + ".bin"))
    if (r) {
      const base = decodeURIComponent(pick.split("/").pop()).replace(/\.(gif|png)$/i, "")
      return { url: "https://calamitymod.wiki.gg" + encodeURI(pick), kind: r.kind, size: r.size, projEn: base }
    }
  }
  // 2) 命名猜测直链：<en> (projectile).png/.gif、<en>.gif
  const guesses = [
    "/images/" + encodeURIComponent(en) + "_%28projectile%29.png",
    "/images/" + encodeURIComponent(en) + "_%28projectile%29.gif",
    "/images/" + encodeURIComponent(en.replace(/ /g, "_")) + ".gif"
  ]
  for (const g of guesses) {
    const r = probe("https://calamitymod.wiki.gg" + g, path.join(TMP, id + ".bin"))
    if (r) {
      return { url: "https://calamitymod.wiki.gg" + g, kind: r.kind, size: r.size, projEn: decodeURIComponent(g.split("/").pop()).replace(/\.(gif|png)$/i, "") }
    }
  }
  return null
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
  if (idx < targets.length) setTimeout(run, 450)
  else {
    fs.writeFileSync(path.join(__dirname, "proj-round2.json"), JSON.stringify(out, null, 1))
    console.log("\n完成:", Object.keys(out).length + "/" + targets.length, "→ scripts/proj-round2.json")
  }
}

run()
