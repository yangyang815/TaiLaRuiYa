// 手机链配方修正 v2：仅删除三条错误条目
// 依据：terraria.wiki.gg 八个配件页均无 Recipes 表（当前版本不可合成）；
//      Shimmer 页 excludeFromIDs 明确排除 Weather Radio/Fisherman's Pocket Guide/Sextant（微光不转化）
// Fish Finder 本地已是正确配方（渔民袖珍宝典+天气收音机+六分仪），不动
const fs = require('fs')
const FILE = 'pkg-recipe/data/recipes-wiki.js'
let t = fs.readFileSync(FILE, 'utf8')

const drops = [
  ['"Depth Meter":[{"s":"Table and Chair","i":[["Copper Bar"],["Silver Bar"],["Gold Bar"]]}],', '深度计桌椅合成（官方 wiki 无此配方，深度计不可合成）'],
  ['"Weather Radio":[{"s":"微光","i":[["Sextant"]]}],', '天气收音机微光转化（官方排除清单证实微光不转化）'],
  ['"Fisherman\'s Pocket Guide":[{"s":"微光","i":[["Weather Radio"]]}],', '渔民袖珍宝典微光转化（同上）']
]

drops.forEach(([pat, why]) => {
  if (!t.includes(pat)) { console.log('⚠ 未找到：' + pat.slice(0, 60)); return }
  t = t.replace(pat, '')
  console.log('✓ 已删：' + why)
})

fs.writeFileSync(FILE, t, 'utf8')
console.log('已写回 | 新大小:', t.length)
