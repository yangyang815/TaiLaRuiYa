// 特效演示全量核验（99 把）
// 核验维度：
//  A. 配对三方对照：wiki infobox 弹幕标注 vs 清单 URL 文件名（归一互含）
//  B. 资源可达性：微信 UA 直链 HTTP 200 + 实际格式与 kind 字段一致
//  C. 本体撞车：弹幕文件与该武器图鉴头图 MD5 相同 → 弹幕=本体（剔除项）
//  D. 字段完整性：url/kind/proj 齐全
const { execSync } = require("child_process")
const fs = require("fs")
const path = require("path")
const os = require("os")
const crypto = require("crypto")

const TMP = path.join(os.tmpdir(), "cal-demo-audit")
fs.mkdirSync(TMP, { recursive: true })

global.wx = { getStorageSync: () => ({}) }
const DEMOS = require("../pkg-cal/data/calamity-demos")
const cal = require("../pkg-cal/data/calamity-items")
const ICONS = require("../pkg-cal/data/calamity-item-icons")

const ICON_DIR = path.join(__dirname, "..", "pkg-cal", "assets", "item")
const md5 = (f) => crypto.createHash("md5").update(fs.readFileSync(f)).digest("hex")

const ids = Object.keys(DEMOS.demos)
console.log("待核验:", ids.length, "把")

const issues = { pairSuspect: [], dead: [], kindMismatch: [], selfBody: [], fieldMissing: [] }
let done = 0

function audit(id) {
  const d = DEMOS.demos[id]
  const e = cal.items.find((i) => i.id === id)
  // D. 字段完整性
  if (!d.url || !d.kind || !d.proj) { issues.fieldMissing.push(id); return }
  if (d.kind !== "GIF" && d.kind !== "PNG") { issues.fieldMissing.push(id + "(kind非法)"); return }
  // B. 可达性 + 实际格式（已有缓存则复用）
  const raw = path.join(TMP, id + ".bin")
  let code = "000"
  try {
    if (!fs.existsSync(raw) || fs.statSync(raw).size === 0) {
      code = execSync('curl -sL --max-time 25 -A "MicroMessenger/8.0" -o "' + raw + '" -w "%{http_code}" "' + d.url + '"').toString().trim()
    } else {
      code = "200"
    }
  } catch (err) { code = "ERR" }
  if (code !== "200") { issues.dead.push(id + "(" + code + ")"); return }
  const b = fs.readFileSync(raw)
  const realKind = b[0] === 0x47 ? "GIF" : b[0] === 0x89 ? "PNG" : "?"
  if (realKind !== d.kind) { issues.kindMismatch.push(id + "(声明" + d.kind + "实际" + realKind + ")"); return }
  // C. 本体撞车（MD5 对比武器头图）
  if (e && ICONS[e.id]) {
    const iconF = path.join(ICON_DIR, e.id + ".png")
    if (fs.existsSync(iconF) && md5(raw) === md5(iconF)) {
      issues.selfBody.push(id)
      return
    }
  }
  // A. 配对三方对照（infobox 重抓，已有缓存则复用）
  const page = (e.en || "").replace(/ /g, "_").replace(/'/g, "%27")
  const jf = path.join(TMP, id + ".json")
  try {
    if (!fs.existsSync(jf) || fs.statSync(jf).size < 500) {
      execSync('curl -sL --max-time 35 -A "Mozilla/5.0 Chrome/126.0" -o "' + jf + '" "https://calamitymod.wiki.gg/api.php?action=parse&page=' + page + '&prop=text&format=json"', { stdio: "ignore" })
    }
    const j = JSON.parse(fs.readFileSync(jf, "utf8"))
    const html = j.parse.text["*"]
    const idx = html.indexOf("Projectile")
    const seg = idx >= 0 ? html.slice(idx, idx + 1200) : ""
    const linkM = seg.match(/>([A-Za-z' \-]{3,40})<\/a>/)
    const wikiProj = linkM ? norm(linkM[1]) : ""
    const urlBase = norm(decodeURIComponent(d.url.split("/").pop()).replace(/\.(gif|png)$/i, ""))
    if (wikiProj && urlBase.indexOf(wikiProj) < 0 && wikiProj.indexOf(urlBase) < 0) {
      issues.pairSuspect.push(id + "(wiki:" + linkM[1].trim() + " vs url:" + decodeURIComponent(d.url.split("/").pop()) + ")")
    }
  } catch (err) { /* A 项失败不阻塞，标记复核 */ issues.pairSuspect.push(id + "(infobox重抓失败)") }
}
const norm = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, "")

function run() {
  const id = ids[done]
  audit(id)
  done++
  if (done % 20 === 0) console.log("--- 进度", done + "/" + ids.length)
  if (done < ids.length) setTimeout(run, 150)
  else finish()
}

function finish() {
  console.log("\n===== 核验报告 =====")
  console.log("A 配对存疑:", issues.pairSuspect.length ? "\n  " + issues.pairSuspect.join("\n  ") : "0 ✓")
  console.log("B 失效/格式不符:", issues.dead.length + issues.kindMismatch.length ? "\n  " + issues.dead.concat(issues.kindMismatch).join("\n  ") : "0 ✓")
  console.log("C 本体撞车(MD5):", issues.selfBody.length ? "\n  " + issues.selfBody.join("\n  ") : "0 ✓")
  console.log("D 字段缺失:", issues.fieldMissing.length ? "\n  " + issues.fieldMissing.join("\n  ") : "0 ✓")
  fs.writeFileSync(path.join(__dirname, "demo-audit-report.json"), JSON.stringify(issues, null, 1))
  console.log("报告 → scripts/demo-audit-report.json")
}

run()
