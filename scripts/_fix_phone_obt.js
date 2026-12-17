// obt 获取方式文本修正（手机链叶子，与官方 Wiki 对齐）
const fs = require('fs')
const FILE = 'pkg-recipe/data/recipes-wiki.js'
let t = fs.readFileSync(FILE, 'utf8')

const fix = [
  // 深度计：官方无配方（八配件页均无 Recipes 表），来源=洞穴层敌怪掉落
  [
    '"合成：铜锭 + 银锭 + 金锭 @ 桌子和椅子"',
    '"洞穴层蝙蝠类与甲壳类敌怪掉落：洞穴蝙蝠/巨穴蝙蝠/冰雪蝙蝠/丛林蝙蝠/孢子蝙蝠 1%、蝲蛄/巨型贝壳怪/蝾螈 1.25%"',
    'Depth Meter obt：假合成 → 官方掉落来源'
  ],
  // 渔夫三件套：官方排除清单证实三件套不参与微光直接转化；间接途径=合成探鱼器后分解
  [
    '；三件套（渔民袖珍宝典/天气收音机/六分仪）可在微光中互相嬗变',
    '；三件可合成探鱼器，探鱼器浸微光会分解回三件（等效互换）',
    '渔夫三件套微光表述改准确（×3）'
  ],
  // 雷达：官方来源=宝箱/木匣/珍珠木匣（无骷髅商人出售）
  [
    '"由 骷髅商人 出售（2 金 50 银）；开启宝藏袋获得"',
    '"各类地表宝箱 9.09% / 木匣、珍珠木匣 0.83% 开出"',
    'Radar obt：骷髅商人出售 → 官方宝箱来源'
  ]
]

fix.forEach(([a, b, why]) => {
  const n = t.split(a).length - 1
  if (!n) { console.log('⚠ 未找到：' + why); return }
  t = t.split(a).join(b)
  console.log('✓ ' + why + '（' + n + ' 处）')
})

fs.writeFileSync(FILE, t, 'utf8')
console.log('已写回 | 新大小:', t.length)
