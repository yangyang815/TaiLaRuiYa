// round5：34 条 rare 字段插入（round4 只更新了 records 未插入数据文件——round1 写入时 rare 空则省略字段）
const fs = require("fs")
const path = require("path")
const rec = require("./npc-goods-records.json")
const f = path.join(__dirname, "..", "pkg-cal", "data", "calamity-items.js")
let t = fs.readFileSync(f, "utf8")
let n = 0
const miss = []
rec.filter((r) => !r.dup && r.rare).forEach((r) => {
  const segRe = new RegExp('(id:"' + r.id + '"[^}\\n]*?)\\}')
  const m = t.match(segRe)
  if (!m) { miss.push(r.id + "(条目未找到)"); return }
  if (m[1].includes("rare:")) return // 已有
  t = t.replace(segRe, '$1, rare:"' + r.rare + '" }')
  n++
})
fs.writeFileSync(f, t, "utf8")
console.log("rare 字段插入:", n, "条", miss.length ? "| 异常: " + miss.join(",") : "")

// 终验
global.wx = { getStorageSync: () => ({}) }
const cal = require("../pkg-cal/data/calamity-items")
const byId = {}
cal.items.forEach((i) => { byId[i.id] = i })
let ok = 0
const no = []
rec.filter((r) => !r.dup).forEach((r) => {
  const e = byId[r.id]
  if (e && e.rare) ok++
  else no.push(r.id + "(" + (e ? e.rare || "无rare" : "不在图鉴") + ")")
})
console.log("39 条补录 rare 覆盖:", ok + "/39", no.length ? "| 缺失: " + no.join(",") : "✓")
