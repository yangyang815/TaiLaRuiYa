// NPC 商品补录 round 3：清坏缓存重抓（wiki.gg 间歇性 Cloudflare 挑战是 round1/2 失败根因）
// 策略：每请求间隔 2.2s + 失败重试 2 次（间隔 5s）+ 坏响应检测
const { execSync } = require("child_process")
const fs = require("fs")
const path = require("path")
const os = require("os")

const TMP = path.join(os.tmpdir(), "cal-npc-goods")
const records = require("./npc-goods-records.json")
global.wx = { getStorageSync: () => ({}) }

const sleep = (ms) => { const e = Date.now() + ms; while (Date.now() < e); }

function fetchHtml(page, jf) {
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      execSync('curl -sL --max-time 35 -A "Mozilla/5.0 Chrome/126.0" -o "' + jf + '" "https://calamitymod.wiki.gg/api.php?action=parse&page=' + page + '&prop=text&format=json"', { stdio: "ignore" })
      const t = fs.readFileSync(jf, "utf8")
      if (t.length > 500 && t.indexOf('"parse"') >= 0 && t.indexOf("challenge") < 0) {
        const j = JSON.parse(t)
        return j.parse.text["*"]
      }
      // 坏响应（挑战页/404 页），重试
    } catch (e) { /* 重试 */ }
    if (attempt < 2) sleep(5000)
  }
  return ""
}

function parseRare(html) {
  const m = html.match(/alt="Rarity Level:\s*(\d+)"/i) || html.match(/Rarity_color_(\d+)\.png/)
  return m ? m[1] : ""
}

function parseIcon(html) {
  const ib = html.indexOf("infobox")
  if (ib < 0) return ""
  const seg = html.slice(ib, ib + 3000)
  const m = seg.match(/src="(\/images\/[^"]+\.(?:png|gif))[^"]*"/i)
  if (!m) return ""
  const file = decodeURIComponent(m[1].split("/").pop().split("?")[0])
  if (/^(expert|master|journey)/i.test(file)) return ""
  return file
}

const itemsFile = path.join(__dirname, "..", "pkg-cal", "data", "calamity-items.js")
let itemsSrc = fs.readFileSync(itemsFile, "utf8")
const iconsFile = path.join(__dirname, "..", "pkg-cal", "data", "calamity-item-icons.js")
let iconsSrc = fs.readFileSync(iconsFile, "utf8")

const need = records.filter((r) => !r.dup && (!r.rare || !r.iconFile))
console.log("待修复:", need.length, "条")

let i = 0, fixedRare = 0, fixedIcon = 0, noPage = []

function run() {
  const r = need[i]
  const jf = path.join(TMP, "r3_" + r.en + ".json")
  const html = fetchHtml(r.en.replace(/ /g, "_").replace(/'/g, "%27"), jf)
  if (!html) {
    noPage.push(r.id)
    console.log("✗", r.id, "(3 次尝试失败)")
  } else {
    if (!r.rare) {
      const rare = parseRare(html)
      if (rare) {
        fixedRare++
        r.rare = rare
        const pat = new RegExp('(id:"' + r.id + '"[^}]*?)rare:""')
        if (pat.test(itemsSrc)) itemsSrc = itemsSrc.replace(pat, "$1rare:\"" + rare + "\"")
      }
    }
    if (!r.iconFile) {
      const file = parseIcon(html)
      if (file) {
        const ext = file.split(".").pop().toLowerCase()
        const raw = path.join(TMP, "r3icon_" + r.id + ".bin")
        try {
          const code = execSync('curl -sL --max-time 25 -A "MicroMessenger/8.0" -o "' + raw + '" -w "%{http_code}" "https://calamitymod.wiki.gg/images/' + encodeURI(file) + '"').toString().trim()
          if (code === "200") {
            const b = fs.readFileSync(raw)
            if ((b[0] === 0x89 && ext === "png") || (b[0] === 0x47 && ext === "gif")) {
              fs.copyFileSync(raw, path.join(__dirname, "..", "pkg-cal", "assets", "item", r.id + "." + ext))
              r.iconFile = r.id + "." + ext
              fixedIcon++
              iconsSrc = iconsSrc.replace(/"\}$/, ',"' + r.id + '":"/pkg-cal/assets/item/' + r.iconFile + '"\n}')
            }
          }
        } catch (e) {}
      }
    }
    console.log((r.rare ? "r" : "-") + (r.iconFile ? "i" : "-"), r.id, r.rare || "?", file ? "" : "")
  }
  i++
  if (i < need.length) { sleep(2200); run() }
  else finish()
}

let file = "" // parseIcon 返回值占位（打印用）

function finish() {
  fs.writeFileSync(itemsFile, itemsSrc, "utf8")
  fs.writeFileSync(iconsFile, iconsSrc, "utf8")
  fs.writeFileSync(path.join(__dirname, "npc-goods-records.json"), JSON.stringify(records, null, 1))
  console.log("\nround3: rare 修复", fixedRare, "| icon 修复", fixedIcon, "| 无页面", noPage.length)
  const noRare = records.filter((r) => !r.dup && !r.rare).length
  const noIcon = records.filter((r) => !r.dup && !r.iconFile).length
  console.log("终态: rare 缺失", noRare, "| icon 缺失", noIcon)
  if (noPage.length) console.log("无页面条目:", noPage.join(","))
}

run()
