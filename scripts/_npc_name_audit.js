// NPC 货单译名全量复核：汉化包 resolve 英文名 vs 本地中文名
const fs = require('fs')
const path = require('path')

const D = process.argv[2] // calloc 汉化包目录
const zh = {}
for (const f of fs.readdirSync(D)) {
  if (!/^zh-Hans/.test(f) || !f.endsWith('.hjson')) continue
  const t = fs.readFileSync(path.join(D, f), 'utf8')
  let m
  const re1 = /^([A-Za-z0-9_]+): \{[\s\S]{0,120}?\n\s*DisplayName: (.+)$/gm
  while ((m = re1.exec(t))) zh[m[1].toLowerCase()] = m[2].trim().replace(/,\$/, '')
  const re2 = /^([A-Za-z0-9_]+)\.DisplayName: (.+)$/gm
  while ((m = re2.exec(t))) zh[m[1].toLowerCase()] = m[2].trim().replace(/,\$/, '')
}

// Wiki 英文名 → 本地中文名（从 calamity-npcs.js 抄）
const pairs = {
  // 海王
  'Shellshooter': '螺壳重弓', 'Snap Clam': '夹贝', 'Sand Dollar': '沙钱',
  'Waywasher': '清道夫', "Amidias' Trident": '海王三叉戟', 'Enchanted Conch': '附魔海螺',
  'Polyp Launcher': '珊瑚召唤杖', 'Truffle Worm': '松露虫', 'Bloodworm': '血虫',
  // 猪贩
  'The Concoction': '绝命合剂', 'The Elixir': '灵疸妙药', 'Bacon Oil': '培根油',
  'The Sandwich': '三冥治', 'Rage Bait': '红温诱饵',
  'Combat Voucher': '强袭重铸券', 'Aggressive Voucher': '好斗重铸券',
  'Odd Voucher': '奇异重铸券', 'Unbreakable Voucher': '永固重铸券', 'Hurried Voucher': '急迫重铸券',
  'Trusty Old Rod': '老伙计钓竿', 'Gluttony Blender': '暴食搅拌器', 'Urn of Avarice': '强欲之瓮',
  'Fish Stocks': '钓鱼大盘', 'The Gift': '魔猪的礼物', 'The Pact': '契约',
  'The Monument': '丰碑', 'The Housing Contract': '猪猪许可证', 'The Omnigun': '交变万能枪',
  'The Wand': '神杖·暴风灼炎',
  "Gladiator's Locket": '角斗士金锁', "Luxor's Gift": '卢克索的礼物',
  'Crimson Effigy': '血腥雕像', 'Fungal Symbiote': '真菌共生体',
  'Unstable Granite Core': '不稳定花岗岩核心', 'Frozen Cube': '冰立方',
  'Corruption Effigy': '腐化雕像', 'Trinket of Chi': '气功念珠',
  'Heart of Darkness': '黑暗之心', 'Stress Pills': '压力药丸',
  // 强盗
  'Cinquedea': '五指剑', 'Glaive': '回飞刃', 'Old Die': '老旧骰子',
  'Tiger Climbing Gear': '猛虎攀爬装备', 'IV Drip on the Rocks': '冰点滴',
  "Thief's Dime": '盗贼铸币', 'Momentum Capacitor': '动量电容器',
  'Deep Wounder': '深渊裂斧', 'Glove of Precision': '精准手套', 'Glove of Recklessness': '鲁莽手套',
  'Ethereal Extorter': '虚空掠夺者', 'Celestial Reaper': '掠星镰',
  'Venerated Locket': '敬天神盗盒', 'Dragon Scales': '浴火龙鳞', "Bear's Eye": '猫眼石',
  // 大法师
  'Frostbite Blaster': '霜牙冲击波', 'Icicle Trident': '冰锥三叉戟', 'Ice Star': '冰花',
  'Arctic Bear Paw': '北极熊爪', 'Frosty Flare': '霜冻引信', 'Cryophobia': '恐寒症',
  'Cryogenic Staff': '寒极法杖', 'Absolute Zero': '绝对零度', 'Eternal Blizzard': '恒吹雪',
  "Winter's Fury": '凛冬之怒', "Permafrost's Concoction": '永冻秘药',
  'Super Mana Potion': '超级魔力药水', 'Magic Scarf and Hat': '魔法围巾帽',
  'Frigid Monolith': '霜冻天塔柱', 'Blood Rune': '血之符文'
}

process.chdir('D:/小程序库/泰拉瑞亚')
global.wx = { getStorageSync: () => ({}) }
const van = {}
try { const it = require('./data/items.js').items || require('./data/items.js'); it.forEach(i => { if (i.en) van[i.en.toLowerCase()] = i.name }) } catch (e) {}
for (const v of ['1', '2', '3']) {
  try {
    const d = require('./pkg-cat-' + v + '/data/data-v' + v + '.js')
    const arr = Array.isArray(d) ? d : d.items || []
    arr.forEach(e => { if (e.en && e.n) van[e.en.toLowerCase()] = e.n })
  } catch (e) {}
}

const norm = s => s.toLowerCase().replace(/[^a-z0-9]/g, '')
let miss = 0, diff = 0, ok = 0
for (const [en, local] of Object.entries(pairs)) {
  const r = zh[norm(en)] || van[en.toLowerCase()] || null
  if (!r) { miss++; console.log('✗ 未解析: ' + en + ' (本地: ' + local + ')') }
  else if (r !== local) { diff++; console.log('⚠ 名称差异: ' + en + ' | 汉化包: ' + r + ' | 本地: ' + local) }
  else ok++
}
console.log('一致 ' + ok + ' | 差异 ' + diff + ' | 未解析 ' + miss + ' / 共 ' + Object.keys(pairs).length)
