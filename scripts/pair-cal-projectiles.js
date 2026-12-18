// 灾厄武器弹幕资源配对：渲染 HTML infobox → 直链 URL → 200 校验 → 清单输出
const { execSync } = require("child_process")
const fs = require("fs")
const path = require("path")
const os = require("os")

const TMP = path.join(os.tmpdir(), "cal-proj-pair")
fs.mkdirSync(TMP, { recursive: true })

const CANDIDATES = [
  ["photon_ripper", "Photon_Ripper"],
  ["vehemence", "Vehemence"],
  ["perdition", "Perdition"],
  ["the_atom_splitter", "The_Atom_Splitter"],
  ["the_jailor", "The_Jailor"],
  ["condemnation", "Condemnation"],
  ["surge_driver", "Surge_Driver"],
  ["heresy", "Heresy"],
  ["pristine_fury", "Pristine_Fury"],
  ["fates_reveal", "Fate's_Reveal"],
  ["sacrifice", "Sacrifice"],
  ["the_final_dawn", "The_Final_Dawn"]
]

const out = {}
for (const [id, page] of CANDIDATES) {
  const f = path.join(TMP, id + ".json")
  try {
    execSync('curl -sL --max-time 40 -A "Mozilla/5.0 Chrome/126.0" -o "' + f + '" "https://calamitymod.wiki.gg/api.php?action=parse&page=' + page + '&prop=text&format=json"', { stdio: "ignore" })
    const j = JSON.parse(fs.readFileSync(f, "utf8"))
    const html = j.parse.text["*"]
    const idx = html.indexOf("Projectile")
    if (idx < 0) { console.log("·", id, "(infobox 无 Projectile)"); continue }
    const seg = html.slice(idx, idx + 1200)
    const imgs = (seg.match(/src="(\/images\/[^"]+)"/g) || []).map(m => m.slice(5, -1).split("?")[0])
    if (!imgs.length) { console.log("·", id, "(Projectile 行无 /images/ 图)"); continue }
    // 校验第一张直链（微信 UA）
    const test = "https://calamitymod.wiki.gg" + encodeURI(imgs[0])
    const raw = path.join(TMP, id + ".bin")
    const code = execSync('curl -s --max-time 25 -A "MicroMessenger/8.0" -o "' + raw + '" -w "%{http_code}" "' + test + '"').toString().trim()
    const b = fs.readFileSync(raw)
    const kind = b[0] === 0x47 ? "GIF" : b[0] === 0x89 ? "PNG" : "?"
    if (code === "200" && kind !== "?") {
      out[id] = { url: test, kind: kind, size: b.length }
      console.log("✓", id, kind, (b.length / 1024).toFixed(1) + "KB", imgs[0].slice(0, 60))
    } else {
      console.log("✗", id, "HTTP", code, kind)
    }
  } catch (e) {
    console.log("✗", id, e.message.slice(0, 50))
  }
}
fs.writeFileSync(path.join(__dirname, "proj-pair-report.json"), JSON.stringify(out, null, 1))
console.log("\n配对成功:", Object.keys(out).length + "/" + CANDIDATES.length)
