// NPC 商品补录 round 4：驼峰拆词 → 搜索 API 反查真实页面名 → rare/icon
const { execSync } = require("child_process")
const fs = require("fs")
const path = require("path")
const os = require("os")

const TMP = path.join(os.tmpdir(), "cal-npc-goods")
const records = require("./npc-goods-records.json")
global.wx = { getStorageSync: () => ({}) }

const sleep = (ms) => { const e = Date.now() + ms; while (Date.now() < e); }

function apiGet(url, jf) {
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      execSync('curl -sL --max-time 30 -A "Mozilla/5.0 Chrome/126.0" -o "' + jf + '" "' + url + '"', { stdio: "ignore" })
      const t = fs.readFileSync(jf, "utf8")
      if (t.length > 300 && t.indexOf('"parse"') >= 0) return { type: "parse", html: JSON.parse(t).parse.text["*"] }
      if (t.length > 100 && t.indexOf('"search"') >= 0) return { type: "search", data: JSON.parse(t) }
    } catch (e) { /* 重试 */ }
    if (attempt < 1) sleep(4000)
  }
  return null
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
console.log("待反查:", need.length, "条")

let i = 0, fixed = 0, noPage = []
let fixedRare = 0, fixedIcon = 0

function run() {
  const r = need[i]
  // 驼峰拆词：AmidiasTrident → Amidias Trident
  const words = r.en.replace(/([a-z0-9])([A-Z])/g, "$1 $2").replace(/([A-Z]+)([A-Z][a-z])/g, "$1 $2")
  const searchUrl = "https://calamitymod.wiki.gg/api.php?action=query&list=search&srsearch=" + encodeURIComponent(words) + "&srlimit=3&format=json"
  const sf = path.join(TMP, "r4s_" + r.id + ".json")
  const res = apiGet(searchUrl, sf)

  let pageTitle = ""
  if (res && res.type === "search") {
    const hits = (res.data.query && res.data.query.search) || []
    if (hits.length) {
      // 优先取标题含全部拆词的
      const wordsN = norm(words)
      pageTitle = (hits.find((h) => norm(h.title).indexOf(wordsN.replace(/ /g, "")) >= 0) || hits[0]).title
    }
  }
  if (!pageTitle) {
    noPage.push(r.id + "（搜索无结果: " + words + "）")
    console.log("✗", r.id)
  } else {
    const pf = path.join(TMP, "r4p_" + r.id + ".json")
    const pageUrl = "https://calamitymod.wiki.gg/api.php?action=parse&page=" + encodeURIComponent(pageTitle.replace(/ /g, "_")) + "&prop=text&format=json"
    const res2 = apiGet(pageUrl, pf)
    if (res2 && res2.type === "parse") {
      const html = res2.html
      let changed = false
      if (!r.rare) {
        const rare = parseRare(html)
        if (rare) {
          r.rare = rare; changed = true; fixedRare++
          const pat = new RegExp('(id:"' + r.id + '"[^}]*?)rare:""')
          if (pat.test(itemsSrc)) itemsSrc = itemsSrc.replace(pat, "$1rare:\"" + rare + "\"")
        }
      }
      if (!r.iconFile) {
        const file = parseIcon(html)
        if (file) {
          const ext = file.split(".").pop().toLowerCase()
          const raw = path.join(TMP, "r4icon_" + r.id + ".bin")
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
      console.log((r.rare ? "r" : "-") + (r.iconFile ? "i" : "-"), r.id, "→", pageTitle, changed ? "" : "")
      if (r.rare && r.iconFile) fixed++
    } else {
      noPage.push(r.id + "（parse 失败: " + pageTitle + "）")
      console.log("✗", r.id, pageTitle)
    }
  }
  i++
  if (i < need.length) { sleep(2000); run() }
  else finish()
}

function norm(s) { return String(s || "").toLowerCase().replace(/[^a-z0-9]/g, "") }

function finish() {
  fs.writeFileSync(itemsFile, itemsSrc, "utf8")
  fs.writeFileSync(iconsFile, iconsSrc, "utf8")
  fs.writeFileSync(path.join(__dirname, "npc-goods-records.json"), JSON.stringify(records, null, 1))
  const noRare = records.filter((r) => !r.dup && !r.rare).length
  const noIcon = records.filter((r) => !r.dup && !r.iconFile).length
  console.log("\nround4: rare 修复", fixedRare, "| icon 修复", fixedIcon, "| 终态 rare 缺失", noRare, "| icon 缺失", noIcon)
  if (noPage.length) console.log("无页面:", noPage.join(" | "))
}

run()
