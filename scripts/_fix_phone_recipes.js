// 手机链配方核对与修正（pkg-recipe/data/recipes-wiki.js）
// 依据：terraria.wiki.gg 渲染页（Cell Phone/PDA/GPS/Fish Finder/Goblin Tech/R.E.K. 3000/Magic Mirrors + 微光排除清单）
const fs = require('fs')
const FILE = 'pkg-recipe/data/recipes-wiki.js'
let t = fs.readFileSync(FILE, 'utf8')

// 1) Fish Finder 材料：Stopwatch → Sextant（官方：渔民袖珍宝典 + 天气收音机 + 六分仪）
const fishOld = /Fish Finder:\s*\[\s*\{\s*s:\s*"工匠作坊",\s*i:\s*\[\s*\[\s*"Fisherman's Pocket Guide",\s*1\s*\],\s*\[\s*"Weather Radio",\s*1\s*\],\s*\[\s*"Stopwatch",\s*1\s*\]\s*\]\s*\}\s*\]/
const fishM = t.match(fishOld)
if (!fishM) { console.log('✗ Fish Finder 原文未匹配'); process.exit(1) }
t = t.replace(fishOld, 'Fish Finder: [{ s: "工匠作坊", i: [["Fisherman\'s Pocket Guide", 1], ["Weather Radio", 1], ["Sextant", 1]] }]')
console.log('✓ Fish Finder：秒表 → 六分仪')

// 2) 删除三条错误条目（Depth Meter 桌椅合成 / Weather Radio 微光 / Fisherman's Pocket Guide 微光）
const dropKeys = ['Depth Meter', 'Weather Radio', "Fisherman's Pocket Guide"]
dropKeys.forEach(k => {
  const re = new RegExp('\\n\\s*"' + k.replace(/'/g, "\\'") + '":\\s*\\[[\\s\\S]{0,400}?\\],?')
  const m = t.match(re)
  if (!m) { console.log('⚠ 未找到待删条目：' + k); return }
  t = t.replace(m[0], '')
  console.log('✓ 删除错误条目：' + k + '（' + JSON.stringify(m[0]).slice(0, 120) + '…）')
})

fs.writeFileSync(FILE, t, 'utf8')
console.log('已写回', FILE, '| 新大小:', t.length)
