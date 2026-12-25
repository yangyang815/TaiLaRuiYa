// 精确修复 5 条：按 n 中文名定位条目与映射，id/cat/cls/purpose/icon 一次到位
const fs = require("fs")
const path = require("path")

const FIX = {
  角斗士金锁: { en: "Gladiator's Locket", cat: "accessory", purpose: "角斗士金锁饰品，盗贼职业的毕业级配件。" },
  卢克索的礼物: { en: "Luxor's Gift", cat: "accessory", purpose: "卢克索的礼物饰品，按月相周期提供增益。" },
  真菌共生体: { en: "Fungal Symbiote", cat: "accessory", purpose: "真菌共生体饰品，提供真菌增益协助生存。" },
  不稳定花岗岩核心: { en: "Unstable Granite Core", cat: "accessory", purpose: "不稳定花岗岩核心饰品，花岗岩能量护体。" },
  黑暗之心: { en: "Heart of Darkness", cat: "accessory", purpose: "黑暗之心饰品，在黑暗中强化视野与输出。" }
}

const itemsFile = path.join(__dirname, "..", "pkg-cal", "data", "calamity-items.js")
const iconsFile = path.join(__dirname, "..", "pkg-cal", "data", "calamity-item-icons.js")
let t = fs.readFileSync(itemsFile, "utf8")
let it = fs.readFileSync(iconsFile, "utf8")

Object.entries(FIX).forEach(([cn, fix]) => {
  const snakeId = fix.en.replace(/'/g, "").replace(/\s+/g, "_").toLowerCase() // gladiators_locket
  const oldIdRe = new RegExp('id:"([^"]*)"[^\\n]*?n:"' + cn + '"')
  const m = t.match(oldIdRe)
  if (!m) { console.log("✗ 未找到:", cn); return }
  const oldId = m[1]
  const segRe = new RegExp('(id:"' + oldId.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + '"[^}\\n]*?)\\}')
  const sm = t.match(segRe)
  if (!sm) { console.log("✗ 段定位失败:", cn); return }
  let seg = sm[1]
  seg = seg.replace('id:"' + oldId + '"', 'id:"' + snakeId + '"')
  if (seg.includes('cat:"material"')) seg = seg.replace('cat:"material"', 'cat:"' + fix.cat + '"')
  if (!seg.includes("purpose:")) seg += ', purpose:"' + fix.purpose + '"'
  t = t.replace(segRe, seg + " }")
  // icons 映射：任意旧键（含该中文对应形式）→ 新键
  const iconRe = new RegExp('"' + oldId.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + '":"(/pkg-cal/assets/item/[^"]+)"')
  const im = it.match(iconRe)
  if (im) {
    const ext = im[1].split(".").pop()
    const newIconFile = snakeId + "." + ext
    const oldF = path.join(__dirname, "..", "pkg-cal", "assets", "item", oldId + "." + ext)
    const newF = path.join(__dirname, "..", "pkg-cal", "assets", "item", newIconFile)
    if (fs.existsSync(oldF) && oldF !== newF) fs.renameSync(oldF, newF)
    it = it.replace(iconRe, '"' + snakeId + '":"/pkg-cal/assets/item/' + newIconFile + '"')
    console.log("✓", cn, "→", snakeId, "(icon 同步)")
  } else {
    console.log("✓", cn, "→", snakeId, "(icons 无旧键，跳过)")
  }
})

fs.writeFileSync(itemsFile, t, "utf8")
fs.writeFileSync(iconsFile, it, "utf8")
console.log("修复完成")
