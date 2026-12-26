// en 字段修正：GreedPot→Urn of Avarice、OmniGun→The Omnigun（对齐 wiki 页面名）
const fs = require("fs")
const path = require("path")
const f = path.join(__dirname, "..", "pkg-cal", "data", "calamity-items.js")
let t = fs.readFileSync(f, "utf8")

const FIX = [
  ["GreedPot", "Urn of Avarice"],      // 强欲之瓮
  ["OmniGun", "The Omnigun"]           // 交变万能枪
]
FIX.forEach(([oldEn, newEn]) => {
  const re = new RegExp('(id:"[^"]*", n:"[^"]*", en:")' + oldEn + '(")')
  if (!re.test(t)) { console.log("✗ 未找到 en:", oldEn); return }
  t = t.replace(re, "$1" + newEn + "$2")
  console.log("✓", oldEn, "→", newEn)
})
fs.writeFileSync(f, t, "utf8")
console.log("en 修正完成")
