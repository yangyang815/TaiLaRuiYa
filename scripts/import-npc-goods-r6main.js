// NPC 商品 round6 主流程：抓 rare/icon/cat + 入库 22 条
const { execSync } = require("child_process")
const fs = require("fs")
const path = require("path")
const os = require("os")

const TMP = path.join(os.tmpdir(), "cal-npc-goods")
const sleep = (ms) => { const e = Date.now() + ms; while (Date.now() < e); }
const plan = require("./npc-goods-r6-plan.json").filter((p) => p.en)
const NPC_NAME = { seaking: "海王", salesman: "可疑猪贩", bandit: "强盗", archmage: "大法师", witch: "硫火女巫" }

const itemsFile = path.join(__dirname, "..", "pkg-cal", "data", "calamity-items.js")
const iconsFile = path.join(__dirname, "..", "pkg-cal", "data", "calamity-item-icons.js")

let i = 0
const done = []

function fetchPage(en, jf) {
  try {
    execSync('curl -sL --max-time 35 -A "Mozilla/5.0 Chrome/126.0" -o "' + jf + '" "https://calamitymod.wiki.gg/api.php?action=parse&page=' + encodeURIComponent(en.replace(/ /g, "_")) + '&prop=text&format=json"', { stdio: "ignore" })
    const t = fs.readFileSync(jf, "utf8")
    if (t.length > 500 && t.indexOf('"parse"') >= 0) return JSON.parse(t).parse.text["*"]
  } catch (e) {}
  return ""
}

function run() {
  const p = plan[i]
  const jf = path.join(TMP, "r6_" + p.id + ".json")
  const html = fetchPage(p.en, jf)
  let rare = "", cat = "", cls = "", iconFile = ""
  if (html) {
    const rm = html.match(/alt="Rarity Level:\s*(\d+)"/i) || html.match(/Rarity_color_(\d+)\.png/)
    if (rm) rare = rm[1]
    const ib = html.indexOf("infobox")
    const seg = html.slice(ib, ib + 3000)
    const im = seg.match(/src="(\/images\/[^"]+\.(?:png|gif))[^"]*"/i)
    if (im) {
      const file = decodeURIComponent(im[1].split("/").pop().split("?")[0])
      if (!/^(expert|master|journey)/i.test(file)) {
        const ext = file.split(".").pop().toLowerCase()
        const raw = path.join(TMP, "r6icon_" + p.id + ".bin")
        try {
          const code = execSync('curl -sL --max-time 25 -A "MicroMessenger/8.0" -o "' + raw + '" -w "%{http_code}" "https://calamitymod.wiki.gg/images/' + encodeURI(file) + '"').toString().trim()
          const b = fs.readFileSync(raw)
          if (code === "200" && ((b[0] === 0x89 && ext === "png") || (b[0] === 0x47 && ext === "gif"))) {
            fs.copyFileSync(raw, path.join(__dirname, "..", "pkg-cal", "assets", "item", p.id + "." + ext))
            iconFile = p.id + "." + ext
          }
        } catch (e) {}
      }
    }
    // 分类：页面 Categories 链接
    const cats = [...html.matchAll(/\/wiki\/Category:([^"]+)"/gi)].map((m) => decodeURIComponent(m[1]))
    const has = (k) => cats.some((c) => c.toLowerCase().includes(k))
    if (has("magic weapon")) { cat = "weapon"; cls = "magic" }
    else if (has("melee weapon")) { cat = "weapon"; cls = "melee" }
    else if (has("ranged weapon")) { cat = "weapon"; cls = "ranged" }
    else if (has("rogue weapon")) { cat = "weapon"; cls = "rogue" }
    else if (has("summon weapon")) { cat = "weapon"; cls = "summon" }
    else if (has("accessory")) cat = "accessory"
    else if (has("potion")) cat = "potion"
    else if (has("pet")) cat = "pet"
    else cat = "material"
    console.log("✓", p.id, "| cat:" + cat + (cls ? "/" + cls : "") + "| rare:" + (rare || "?") + "| icon:" + (iconFile ? "✓" : "✗"))
  } else {
    console.log("✗", p.id, "页面抓取失败")
  }
  done.push({ id: p.id, n: p.n, en: p.en, npc: p.npc, cat, cls, rare, iconFile, ob: "从「" + (NPC_NAME[p.npc] || p.npc) + "」处购买" + (p.p ? "（" + p.p + "）" : "") + "。" })
  i++
  if (i < plan.length) { sleep(2200); run() }
  else finish()
}

function finish() {
  const okItems = done.filter((d) => d.cat)
  // patch calamity-items.js
  let t = fs.readFileSync(itemsFile, "utf8")
  const lines = okItems.map((d) => {
    let s = '    { id:"' + d.id + '", n:"' + d.n + '", en:"' + d.en + '", cat:"' + d.cat + '"'
    if (d.cls) s += ', cls:"' + d.cls + '"'
    if (d.rare) s += ', rare:"' + d.rare + '"'
    s += ', ob:"' + d.ob + '" }'
    return s
  })
  const arrEnd = t.lastIndexOf("  ]\n}")
  t = t.slice(0, arrEnd) + "    ,\n" + lines.join(",\n") + "\n" + t.slice(arrEnd)
  t = t.replace("// 材料/召唤", "// 22 条 NPC 商品二期补录（round6：冰立方/气功念珠/黑暗之心等，2026-12-25）\n// 材料/召唤")
  fs.writeFileSync(itemsFile, t, "utf8")
  // icons
  let it = fs.readFileSync(iconsFile, "utf8")
  const iconLines = done.filter((d) => d.iconFile).map((d) => '"' + d.id + '":"/pkg-cal/assets/item/' + d.iconFile + '"')
  it = it.replace(/\}\s*$/, "," + iconLines.join(",") + "\n}")
  fs.writeFileSync(iconsFile, it, "utf8")
  fs.writeFileSync(path.join(__dirname, "npc-goods-r6-done.json"), JSON.stringify(done, null, 1))
  console.log("\n入库:", okItems.length, "条 | icon:", done.filter((d) => d.iconFile).length, "张")
}

run()
