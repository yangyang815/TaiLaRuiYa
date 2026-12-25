// NPC 商品补录 round 2：修复稀有度与 icon（复用渲染页缓存 JSON）
// 1) rare 从 alt="Rarity Level: N" 抓  2) icon 从 infobox 首图拿真实文件名
// 3) 页面不存在的条目尝试页面名变体（首字母大写+其余小写）
const { execSync } = require("child_process")
const fs = require("fs")
const path = require("path")
const os = require("os")

const TMP = path.join(os.tmpdir(), "cal-npc-goods")
const records = require("./npc-goods-records.json")
global.wx = { getStorageSync: () => ({}) }
const cal = require("../pkg-cal/data/calamity-items")
const byId = {}
cal.items.forEach((i) => { byId[i.id] = i })

function fetchHtml(page, jf) {
  try {
    if (!fs.existsSync(jf) || fs.statSync(jf).size < 500) {
      execSync('curl -sL --max-time 35 -A "Mozilla/5.0 Chrome/126.0" -o "' + jf + '" "https://calamitymod.wiki.gg/api.php?action=parse&page=' + page + '&prop=text&format=json"', { stdio: "ignore" })
    }
    const j = JSON.parse(fs.readFileSync(jf, "utf8"))
    if (!j.parse) return ""
    return j.parse.text["*"]
  } catch (e) { return "" }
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

let fixedRare = 0, fixedIcon = 0, stillMissing = []
const itemsFile = path.join(__dirname, "..", "pkg-cal", "data", "calamity-items.js")
let itemsSrc = fs.readFileSync(itemsFile, "utf8")
const iconsFile = path.join(__dirname, "..", "pkg-cal", "data", "calamity-item-icons.js")
let iconsSrc = fs.readFileSync(iconsFile, "utf8")

records.forEach((r) => {
  if (r.dup) return
  const jf = path.join(TMP, r.en + ".json")
  let html = fetchHtml(r.en.replace(/ /g, "_").replace(/'/g, "%27"), jf)
  if (!html) {
    // 页面名变体：首字母大写+其余小写
    const alt = r.en.charAt(0).toUpperCase() + r.en.slice(1).toLowerCase()
    html = fetchHtml(alt.replace(/ /g, "_").replace(/'/g, "%27"), jf)
  }
  if (!html) { stillMissing.push(r.id + "(页面不存在)"); return }

  // rare 修复
  if (!r.rare || r.rare === "") {
    const rare = parseRare(html)
    if (rare) {
      fixedRare++
      // patch calamity-items.js 该条目的 rare
      const pat = new RegExp('(id:"' + r.id + '"[^}]*?)rare:""')
      if (pat.test(itemsSrc)) itemsSrc = itemsSrc.replace(pat, "$1rare:\"" + rare + "\"")
      else {
        const p2 = new RegExp('(id:"' + r.id + '"[^}]*?)(\\s*})')
        itemsSrc = itemsSrc.replace(p2, "$1, rare:\"" + rare + "\"$2")
      }
      r.rare = rare
    }
  }
  // icon 修复
  if (!r.iconFile) {
    const file = parseIcon(html)
    if (file) {
      const ext = file.split(".").pop().toLowerCase()
      const raw = path.join(TMP, "icon2_" + r.id + ".bin")
      let ok = false
      try {
        const code = execSync('curl -sL --max-time 25 -A "MicroMessenger/8.0" -o "' + raw + '" -w "%{http_code}" "https://calamitymod.wiki.gg/images/' + encodeURI(file) + '"').toString().trim()
        if (code === "200") {
          const b = fs.readFileSync(raw)
          ok = (b[0] === 0x89 && ext === "png") || (b[0] === 0x47 && ext === "gif")
        }
      } catch (e) {}
      if (ok) {
        fs.copyFileSync(raw, path.join(__dirname, "..", "pkg-cal", "assets", "item", r.id + "." + ext))
        r.iconFile = r.id + "." + ext
        fixedIcon++
        iconsSrc = iconsSrc.replace(/"\}$/, ',"' + r.id + '":"/pkg-cal/assets/item/' + r.iconFile + '"\n}')
      }
    }
  }
})

fs.writeFileSync(itemsFile, itemsSrc, "utf8")
fs.writeFileSync(iconsFile, iconsSrc, "utf8")
fs.writeFileSync(path.join(__dirname, "npc-goods-records.json"), JSON.stringify(records, null, 1))
console.log("rare 修复:", fixedRare, "| icon 修复:", fixedIcon, "| 仍缺失:", stillMissing.length)
if (stillMissing.length) console.log("  " + stillMissing.join(" | "))
const noRare = records.filter((r) => !r.dup && !r.rare).length
const noIcon = records.filter((r) => !r.dup && !r.iconFile).length
console.log("当前状态: rare 缺失", noRare, "| icon 缺失", noIcon)
