// pair() 逐步复现调试
const { execSync } = require("child_process")
const fs = require("fs")
const path = require("path")
const os = require("os")
const TMP = path.join(os.tmpdir(), "cal-proj-full")
fs.mkdirSync(TMP, { recursive: true })
const id = "abyssal_tome", en = "Abyssal Tome"
const page = en.replace(/ /g, "_").replace(/'/g, "%27")
const f = path.join(TMP, id + ".json")
console.log("step1 渲染 curl page=", page)
execSync('curl -sL --max-time 35 -A "Mozilla/5.0 Chrome/126.0" -o "' + f + '" "https://calamitymod.wiki.gg/api.php?action=parse&page=' + page + '&prop=text&format=json"', { stdio: "ignore" })
const j = JSON.parse(fs.readFileSync(f, "utf8"))
const html = j.parse.text["*"]
const idx = html.indexOf("Projectile")
console.log("step2 idx:", idx)
if (idx >= 0) {
  const seg = html.slice(idx, idx + 1500)
  const nameM = seg.match(/>([A-Za-z' \-]{3,40})<\/a>/)
  console.log("step3 projEn:", nameM ? nameM[1].trim() : null)
  const imgs = (seg.match(/src="(\/images\/[^"]+\.(?:gif|png))[^"]*"/gi) || []).map((m) => m.slice(5, -1).split("?")[0])
  console.log("step4 imgs:", imgs.length, imgs.slice(0, 2))
  if (imgs.length) {
    const gif = imgs.find((i) => /\.gif$/i.test(i))
    const pick = gif || imgs[0]
    const url = "https://calamitymod.wiki.gg" + encodeURI(pick)
    console.log("step5 url:", url)
    const raw = path.join(TMP, id + ".bin")
    let code = "000"
    try {
      code = execSync('curl -sL --max-time 25 -A "MicroMessenger/8.0" -o "' + raw + '" -w "%{http_code}" "' + url + '"', { stdio: "ignore" }).toString().trim()
    } catch (e) {
      console.log("step6 curl 异常:", e.message.slice(0, 60))
    }
    console.log("step6 code:", code)
    if (code === "200") {
      const b = fs.readFileSync(raw)
      console.log("step7 kind:", b[0] === 0x47 ? "GIF" : b[0] === 0x89 ? "PNG" : "?", b.length + "B")
    }
  }
}
process.exit(0)
