// 贴吧主打帖生成：灾厄 26 Boss 深度攻略合集 → 贴吧楼层纯文本
// 数据源：pkg-cal/data/calamity-bosses.js + calamity-strategies.js（线上同源，已 Wiki 核对）
// 输出：outputs/贴吧-灾厄26Boss攻略.txt（UTF-8）
// 用法：node scripts/gen-tieba-post.js
const fs = require('fs')
const path = require('path')

const B = require('../pkg-cal/data/calamity-bosses.js').bosses
const S = require('../pkg-cal/data/calamity-strategies.js').strategies

const STAGE = { pre: '困难模式前', hm: '困难模式', ml: '月亮领主后' }
const LIMIT = 950 // 单楼字数软上限，超出自动拆上/下楼

const bossList = B.slice().sort((a, b) => a.order - b.order)
const floors = []

function pushFloor(text) {
  floors.push(text)
}

// 组装单个 Boss 的内容块（返回字符串，可能较长）
function bossBlock(b, idx) {
  const st = S[b.id] || {}
  const L = []
  L.push('【灾厄 Boss ' + (idx + 1) + '/' + bossList.length + '】' + b.n + '（' + b.en + '）')
  L.push('阶段：' + (STAGE[b.stage] || b.stage) + ' · 全站推进顺序第 ' + (idx + 1) + ' 只')
  L.push('')
  L.push('■ 基本信息')
  ;(b.info || []).forEach(kv => L.push(kv[0] + '：' + kv[1]))
  if (b.summon) L.push(b.summon)
  L.push('')
  if (st.phases) {
    L.push('■ 阶段机制')
    L.push(st.phases)
    L.push('')
  }
  if ((st.attacks || []).length) {
    L.push('■ 攻击方式与规避')
    st.attacks.forEach(a => {
      L.push('· ' + a[0] + '（伤害 ' + a[1] + '）：' + a[2])
    })
    L.push('')
  }
  if ((st.deaths || []).length) {
    L.push('■ 常见死因对策')
    st.deaths.forEach((d, i) => L.push((i + 1) + '. ' + d))
    L.push('')
  }
  if (st.after) {
    L.push('■ 战后发展')
    L.push(st.after)
  }
  return L.join('\n').trim()
}

// 按 950 字拆上/下楼（在段落边界断开，不切句子）
function splitFloor(text, label) {
  if (text.length <= LIMIT) return [text]
  const parts = text.split('\n\n')
  const top = []
  const bot = []
  let cur = top
  let len = 0
  parts.forEach(p => {
    if (len + p.length > LIMIT && cur === top) {
      cur = bot
      len = 0
    }
    cur.push(p)
    len += p.length
  })
  const half = bot.length ? label + '（上）' : label
  const out = []
  out.push(half + '\n' + top.join('\n\n'))
  if (bot.length) out.push(label + '（下）\n' + bot.join('\n\n'))
  return out
}

// 主楼
const byStage = { pre: [], hm: [], ml: [] }
bossList.forEach((b, i) => byStage[b.stage].push((i + 1) + '. ' + b.n))
const mainFloor = [
  '【灾厄】26 个 Boss 深度攻略图文合集（持续更新）',
  '',
  '开灾厄档不知道先打谁、Boss 二阶段转不过来、总在同一个地方翻车？这个合集把 26 个灾厄 Boss 逐一整理成速查卡：阶段机制、全攻击方式与规避、常见死因对策、战后发展，数据全部对照官方 Wiki 与汉化包逐条核对。',
  '',
  '■ 目录（按推进顺序）',
  '【困难模式前】',
  byStage.pre.join('\n'),
  '',
  '【困难模式】',
  byStage.hm.join('\n'),
  '',
  '【月亮领主后】',
  byStage.ml.join('\n'),
  '',
  '■ 使用说明',
  '1. 每楼一个 Boss，按推进顺序排列，Ctrl+F 搜 Boss 名直达',
  '2. 血量为经典/专家/复仇/死亡四档，以斜杠分隔',
  '3. 配装推荐、物品获取方式等完整数据太多放不下，我整理成了一个免费的查询小程序「向导之书」，小程序里直接搜就有，感兴趣的可以自己搜一下',
  '4. 有错误欢迎回楼指出，我会更新修正并注明'
].join('\n')
pushFloor(mainFloor)

// Boss 楼层
bossList.forEach((b, idx) => {
  const blocks = splitFloor(bossBlock(b, idx), '【灾厄 Boss ' + (idx + 1) + '/' + bossList.length + '】' + b.n)
  blocks.forEach(t => pushFloor(t))
})

// 尾楼
const tailFloor = [
  '【更新与数据说明】',
  '',
  '· 数据基准：灾厄 ' + '1.4.5.004 时代数据 + 泰拉瑞亚 1.4.4.9，全部内容对照官方英文 Wiki 与官方汉化包逐条核对（2026-11 版）',
  '· 本帖持续更新：小程序内容更新后我会同步修帖，纠错回楼必看',
  '· 帖内数据太多了放不下的一部分（五职业配装 19 节点全表、320 条灾厄物品获取方式、掉率精确值）我放在了免费的查询小程序里，小程序搜「向导之书」即可，不算打广告，就是给自己整理的工具顺便开放',
  '',
  '祝各位灾厄毕业顺利，记得给荒漠灾虫留点尊重。'
].join('\n')
pushFloor(tailFloor)

const out = floors
  .map((t, i) => '╔═ 第 ' + (i + 1) + ' 楼 ═╗\n\n' + t)
  .join('\n\n────────────────────\n\n')

const OUT = path.join(__dirname, '..', 'outputs')
fs.mkdirSync(OUT, { recursive: true })
const file = path.join(OUT, '贴吧-灾厄26Boss攻略.txt')
fs.writeFileSync(file, out, 'utf8')

const stats = floors.map((t, i) => ({ floor: i + 1, len: t.length }))
const over = stats.filter(s => s.len > 1000)
console.log('总楼数:', floors.length, '| 总字数:', out.length, '| 超 1000 字楼:', over.length ? JSON.stringify(over) : '无')
console.log('输出:', file)
