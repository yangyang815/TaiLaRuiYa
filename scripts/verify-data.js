// 上传前检查清单：一次跑完所有上传前校验，有 FAIL 时退出码非 0
// 用法：node scripts/verify-data.js
// 检查项：数据完整性 / 搜索 / 精灵图映射 / app.json 路由 / 存储键合法性 / 引用图标有效性 / 体积红线
const fs = require('fs')
const path = require('path')
process.chdir(path.join(__dirname, '..'))

const fails = []
const warns = []
const oks = []
const ok = msg => oks.push(msg)
const fail = msg => fails.push(msg)
const warn = msg => warns.push(msg)
const sec = t => console.log('\n== ' + t + ' ==')

/* ========== 1. 数据完整性 ========== */
sec('1. 数据完整性')
let items, monsters, bosses, seeds, strats, SPRITES, dex, acq, fishData
try {
  items = require('../data/items')
  monsters = require('../data/monsters')
  bosses = require('../data/bosses')
  seeds = require('../data/seeds')
  strats = require('../data/strategies')
  SPRITES = require('../data/spritemap')
  dex = require('../utils/dex')
  acq = require('../utils/acq')
  fishData = require('../data/fishing')
  ok('语法加载: items=' + items.length + ' monsters=' + monsters.length + ' bosses=' + bosses.length + ' seeds=' + seeds.length)
} catch (e) {
  fail('数据模块加载失败: ' + e.message)
}

const entities = [...(items || []), ...(monsters || []), ...(bosses || []), ...(seeds || [])]

// id 唯一性
if (items) {
  const ids = new Set()
  let dup = 0
  entities.forEach(e => { if (ids.has(e.id)) { dup++; console.log('  [DUP]', e.id) } ids.add(e.id) })
  dup === 0 ? ok('id 无重复') : fail('重复 id: ' + dup)
}

// 搜索冒烟
if (dex) {
  const probes = ['南瓜王', '火星', '雨云魔杖', '奥术花', 'ny', 'hp']
  const bad = probes.filter(kw => dex.search(kw).length === 0)
  bad.length ? fail('搜索无结果: ' + bad.join(', ')) : ok('搜索冒烟 ' + probes.length + ' 关键词全部命中')
  ok('dex.ALL 总条目: ' + (dex.ALL || []).length)
}

/* ========== 2. 精灵图映射完整性（双向） ========== */
sec('2. 精灵图映射完整性')
const spriteDir = 'assets/sprites'
const diskSprites = new Set()
fs.readdirSync(spriteDir).forEach(f => {
  const m = f.match(/^(.+)\.(png|gif)$/i)
  if (m) diskSprites.add(m[1])
})
const mapKeys = new Set(Object.keys(SPRITES))
const notOnDisk = [...mapKeys].filter(k => !diskSprites.has(k))
const orphans = [...diskSprites].filter(k => !mapKeys.has(k))
notOnDisk.length === 0 ? ok('映射 → 磁盘: ' + mapKeys.size + ' 张全部存在') : fail('映射指向缺失文件 ' + notOnDisk.length + ' 张: ' + notOnDisk.slice(0, 8).join(', '))
orphans.length === 0 ? ok('磁盘 → 映射: 无孤儿文件') : warn('磁盘存在未映射孤儿文件 ' + orphans.length + ' 张: ' + orphans.slice(0, 8).join(', '))

// 条目 art 命中
let miss = 0
const missList = []
entities.forEach(e => {
  if (!e.art) return
  if (!SPRITES[e.art]) { miss++; missList.push(e.id + '->' + e.art) }
})
miss === 0 ? ok('条目精灵图 100% 命中') : fail('条目精灵图未命中 ' + miss + ' 条: ' + missList.slice(0, 8).join(', '))

/* ========== 3. art 引用有效性（数据 + 页面模板） ========== */
sec('3. art 引用有效性')
const ARTS = (() => { try { return require('../utils/pixelart').ARTS } catch (e) { return {} } })()
const refs = new Set()
const refScan = (dir, exts) => {
  ;(function walk (d) {
    fs.readdirSync(d).forEach(f => {
      const p = path.join(d, f)
      if (fs.statSync(p).isDirectory()) return walk(p)
      if (!exts.includes(path.extname(f))) return
      const s = fs.readFileSync(p, 'utf8')
      let m
      const re1 = /(?<![a-zA-Z])art:\s*'([^']+)'/g
      while ((m = re1.exec(s))) refs.add(m[1])
      const re2 = /art-id:\s*"([^"]+)"/g
      while ((m = re2.exec(s))) refs.add(m[1])
    })
  })(dir)
}
refScan('data', ['.js'])
refScan('pages', ['.wxml', '.js'])
refScan('components', ['.wxml', '.js'])
const badRefs = [...refs].filter(k => !SPRITES[k] && !ARTS[k] && !k.startsWith('{{'))
badRefs.length === 0 ? ok('art 引用 ' + refs.size + ' 个全部有效（精灵图或像素画）') : warn('无效 art 引用 ' + badRefs.length + ' 个（将回退石块图标）: ' + badRefs.slice(0, 8).join(', '))

/* ========== 4. app.json 路由有效性 ========== */
sec('4. app.json 路由有效性')
let appJson
try {
  appJson = JSON.parse(fs.readFileSync('app.json', 'utf8'))
  ok('app.json JSON 合法')
} catch (e) {
  fail('app.json 解析失败: ' + e.message)
}
if (appJson) {
  const pageSet = new Set()
  // 主包 + 分包页面统一校验
  const pkgList = [{ root: '', pages: appJson.pages || [] }].concat(appJson.subpackages || [])
  let pageFail = 0
  let pageTotal = 0
  pkgList.forEach(pkg => {
    (pkg.pages || []).forEach(pg => {
      pageTotal++
      const full = pkg.root ? pkg.root + '/' + pg : pg
      pageSet.add(full)
      ;['.js', '.wxml', '.json'].forEach(ext => {
        if (!fs.existsSync(full + ext)) { pageFail++; console.log('  [缺文件]', full + ext) }
      })
      if (!fs.existsSync(full + '.wxss')) warn('页面无样式文件: ' + full + '.wxss')
    })
  })
  pageFail === 0 ? ok('全部 ' + pageTotal + ' 个页面文件齐全（主包 ' + (appJson.pages || []).length + ' + 分包 ' + (pageTotal - (appJson.pages || []).length) + '）') : fail(pageFail + ' 个页面文件缺失')
  const tb = (appJson.tabBar && appJson.tabBar.list) || []
  const tbFail = tb.filter(t => !pageSet.has(t.pagePath))
  tbFail.length === 0 ? ok('tabBar ' + tb.length + ' 个页面均在路由表内') : fail('tabBar 引用未注册页面: ' + tbFail.map(t => t.pagePath).join(', '))
  // 自定义 tabBar 组件文件
  if (appJson.tabBar && appJson.tabBar.custom) {
    const cbOk = ['js', 'json', 'wxml', 'wxss'].every(ext => fs.existsSync('custom-tab-bar/index.' + ext))
    cbOk ? ok('custom-tab-bar 文件齐全') : fail('custom-tab-bar 文件缺失')
  }
  // 全项目相对引用可解析（含分包嵌套模块；分包内文件可跳出分包引用主包）
  let reqFail = 0, reqTotal = 0
  const checkFile = fp => {
    const src = fs.readFileSync(fp, 'utf8')
    const re = /require\('((?:\.+\/)[^']+)'\)/g
    let m
    while ((m = re.exec(src))) {
      reqTotal++
      const resolved = path.resolve(__dirname, '..', path.dirname(fp), m[1])
      if (!fs.existsSync(resolved) && !fs.existsSync(resolved + '.js') && !fs.existsSync(path.join(resolved, 'index.js'))) {
        reqFail++; console.log('  [引用失效]', fp.split(path.sep).join('/') + ' -> ' + m[1])
      }
    }
  }
  const roots = ['pages', 'components', 'utils', 'custom-tab-bar', 'data', 'app.js'].concat((appJson.subpackages || []).map(sp => sp.root))
  const walkReq = d => {
    fs.readdirSync(d).forEach(f => {
      const fp = path.join(d, f)
      if (fs.statSync(fp).isDirectory()) return walkReq(fp)
      if (!f.endsWith('.js')) return
      checkFile(fp)
    })
  }
  const walkReqSingle = fp => { if (fp.endsWith('.js')) checkFile(fp) }
  roots.forEach(rt => { const p = path.join(__dirname, '..', rt); if (!fs.existsSync(p)) return; if (fs.statSync(p).isFile()) walkReqSingle(p); else walkReq(p) })
  reqFail === 0 ? ok('全项目 ' + reqTotal + ' 处相对 require 全部可解析（含分包嵌套）') : fail(reqFail + ' 处相对引用失效（分包层级变化未适配）')
}

/* ========== 5. 存储 key 合法性 ========== */
sec('5. 存储 key 合法性')
let storeSrc
try { storeSrc = fs.readFileSync('utils/store.js', 'utf8') } catch (e) { storeSrc = '' }
const terrKeys = [...new Set((storeSrc.match(/terr_[a-z_0-9]+/g) || []))]
const badPrefix = terrKeys.filter(k => !/^terr_[a-z_0-9]+$/.test(k) || k.endsWith('_'))
terrKeys.length >= 16 && badPrefix.length === 0 ? ok('存储键 ' + terrKeys.length + ' 个，命名规范（terr_ 前缀）') : warn('存储键异常: ' + (badPrefix.join(', ') || '数量少于 16'))
const dupKeys = terrKeys.filter((k, i) => terrKeys.indexOf(k) !== i)
dupKeys.length === 0 ? ok('存储键无重复') : fail('存储键重复: ' + dupKeys.join(', '))
// 越过 store 直接操作 storage 的散落调用（pages/components 内不允许出现 terr_ 字面量）
let rogue = []
;['pages', 'components'].forEach(dir => {
  ;(function walk (d) {
    fs.readdirSync(d).forEach(f => {
      const p = path.join(d, f)
      if (fs.statSync(p).isDirectory()) return walk(p)
      if (!f.endsWith('.js')) return
      const s = fs.readFileSync(p, 'utf8')
      const found = s.match(/terr_[a-z_0-9]+/g)
      if (found) rogue.push(p + ': ' + found.join(', '))
    })
  })(dir)
})
rogue.length === 0 ? ok('页面/组件无绕过 store 的直接存储访问') : fail('发现绕过 store 的直接存储访问: ' + rogue.join(' | '))

/* ========== 6. 体积红线 ========== */
sec('6. 包体积红线')
let total = 0
const skipDirs = new Set(['.git', '.workbuddy', 'node_modules', 'scripts', '.sheet-materials'])
;((appJson && appJson.subpackages) || []).forEach(sp => skipDirs.add(sp.root))
let packIgnore = []
try {
  const pc = JSON.parse(fs.readFileSync('project.config.json', 'utf8'))
  ;((pc.packOptions && pc.packOptions.ignore) || []).forEach(r => {
    if (r.type === 'folder') { skipDirs.add(r.value); return }
    if (r.type === 'regexp') packIgnore.push(new RegExp(r.value))
  })
} catch (e) { /* 配置缺失则忽略 */ }
  ;(function walk (d) {
    fs.readdirSync(d).forEach(f => {
      const p = path.join(d, f)
      if (fs.statSync(p).isDirectory()) {
        if (!skipDirs.has(f)) walk(p)
        return
      }
      if (packIgnore.some(re => re.test(p.replace(/^\.\//, '').replace(/\\/g, '/')))) return
      total += fs.statSync(p).size
    })
  })('.')
const kb = Math.round(total / 1024)
if (kb > 2048) fail('主包体积 ' + kb + 'KB，超过 2048KB 上限，无法上传！')
else if (kb > 1900) warn('主包体积 ' + kb + 'KB，接近 2048KB 上限（余量 ' + (2048 - kb) + 'KB），暂缓新增大资源')
else ok('主包体积 ' + kb + 'KB / 2048KB，余量 ' + (2048 - kb) + 'KB')
// 分包体积（独立 2MB 额度）
const pkgSizes = {}
;((appJson && appJson.subpackages) || []).forEach(sp => {
  let sz = 0
  ;(function w (d) {
    fs.readdirSync(d).forEach(f => {
      const fp = path.join(d, f)
      fs.statSync(fp).isDirectory() ? w(fp) : sz += fs.statSync(fp).size
    })
  })(sp.root)
  pkgSizes[sp.root] = Math.round(sz / 1024)
  if (Math.round(sz / 1024) > 2048) fail('分包 ' + sp.root + ' 体积 ' + Math.round(sz / 1024) + 'KB 超 2048KB')
})
Object.keys(pkgSizes).forEach(k => ok('分包 ' + k + ': ' + pkgSizes[k] + 'KB / 2048KB'))

/* ========== 7. 图鉴分卷版本一致性 ========== */
sec('7. 图鉴分卷版本一致性')
try {
  const crypto = require('crypto')
  const catvols = require('../utils/cat-vols')
  const dv = require('../utils/cat-data-ver')
  if (typeof dv !== 'object' || dv === null) {
    fail('cat-data-ver 仍是旧字符串格式，请运行 node scripts/bump-cat-ver.js 更新为分卷对象')
  } else {
    let verOk = 0
    for (let i = 1; i <= catvols; i++) {
      const df = path.join('pkg-cat-' + i, 'data', 'data-v' + i + '.js')
      const cur = crypto.createHash('md5').update(fs.readFileSync(df)).digest('hex').slice(0, 10)
      if (dv['v' + i] === cur) {
        verOk++
        ok('卷 ' + i + ' 版本一致 (' + cur + ')')
      } else {
        fail('卷 ' + i + ' 版本过期：cat-data-ver=' + dv['v' + i] + ' 数据文件当前 hash=' + cur + '，请运行 node scripts/bump-cat-ver.js')
      }
    }
    verOk === catvols ? ok('分卷版本与数据文件全部一致') : null
  }
} catch (e) {
  fail('分卷版本检查异常: ' + e.message)
}

/* ========== 8. 微光嬗变数据一致性 ========== */
sec('8. 微光嬗变数据一致性')
try {
  const shimmer = require('../data/shimmer.js')
  const nameSet = new Set()
  entities.forEach((e) => { if (e.n) nameSet.add(e.n) })
  const catMods = [1, 2, 3].map((i) => {
    const mod = { exports: null }
    new Function('module', fs.readFileSync(path.join('pkg-cat-' + i, 'data', 'data-v' + i + '.js'), 'utf8'))(mod)
    return mod.exports
  })
  catMods.forEach((arr) => arr.forEach((x) => { if (x.n) nameSet.add(x.n) }))
  const miss = []
  shimmer.pairs.forEach((p) => {
    if (!nameSet.has(p.from)) miss.push('from:' + p.from)
    if (!nameSet.has(p.to)) miss.push('to:' + p.to)
  })
  const totalEnds = shimmer.pairs.length * 2
  const okEnds = totalEnds - miss.length
  const rate = Math.round((okEnds / totalEnds) * 100)
  if (rate >= 90) ok('微光嬗变 ' + shimmer.pairs.length + ' 对，名称匹配率 ' + rate + '%')
  else fail('微光嬗变名称匹配率仅 ' + rate + '%（' + miss.length + ' 端缺失）: ' + miss.slice(0, 6).join(', '))
  if (!shimmer.aether || shimmer.aether.length < 20) warn('缺少以太位置说明')
} catch (e) {
  fail('微光嬗变检查异常: ' + e.message)
}

/* ========== 9. 灾厄专区数据 ========== */
try {
  const cal = require('../pkg-cal/data/calamity-bosses')
  const calMech = require('../pkg-cal/data/calamity-mechanics')
  if (cal.mode !== 'calamity') throw new Error('mode 字段应为 calamity')
  const ids = cal.bosses.map(b => b.id)
  const dup = ids.filter((x, i) => ids.indexOf(x) !== i)
  if (dup.length) fail('灾厄 Boss id 重复: ' + dup.join(', '))
  else ok('灾厄 Boss id 无重复（' + ids.length + ' 个）')
  const bad = cal.bosses.filter(b => !b.n || !b.en || !['pre', 'hm', 'ml'].includes(b.stage) || !b.summon || !b.points || b.points.length < 3 || !b.drops || b.drops.length < 2)
  if (bad.length) fail('灾厄 Boss 卡字段缺失: ' + bad.map(b => b.id).join(', '))
  else if (cal.bosses.length !== 26) fail('灾厄 Boss 数量应为 26，实际 ' + cal.bosses.length)
  else ok('灾厄 Boss 卡 26 张字段完整')
  const stageCnt = { pre: 5, hm: 9, ml: 12 }
  Object.keys(stageCnt).forEach(k => {
    const c = cal.bosses.filter(b => b.stage === k).length
    if (c !== stageCnt[k]) fail('灾厄阶段 ' + k + ' 数量不符: ' + c + '（应为 ' + stageCnt[k] + '）')
  })
  const badNext = cal.bosses.filter(b => b.nextId && !ids.includes(b.nextId))
  if (badNext.length) fail('灾厄 nextId 指向不存在的 Boss: ' + badNext.map(b => b.id).join(', '))
  else ok('灾厄下一站链路有效')
  if (calMech.guides.length !== 11) fail('灾厄机制应为 11 篇，实际 ' + calMech.guides.length)
  else if (calMech.faq.length < 6) fail('灾厄 FAQ 不足 6 条')
  else {
    const mechIds = calMech.guides.map(g => g.id)
    const mechDup = mechIds.filter((v, i, a) => a.indexOf(v) !== i)
    const mechBad = calMech.guides.filter(g => !g.id || !g.n || !Array.isArray(g.paras) || !g.paras.length || g.paras.some(p => /\[\[|\{\{物品链接|\{\{n2/.test(p)))
    if (mechDup.length) fail('灾厄机制 id 重复: ' + mechDup.join(', '))
    else if (mechBad.length) fail('灾厄机制字段异常: ' + mechBad.map(g => g.id || g.n).join(', '))
    else ok('灾厄机制 11 篇 + FAQ ' + calMech.faq.length + ' 条')
  }
  const calNpcs = require('../pkg-cal/data/calamity-npcs')
  if (calNpcs.npcs.length !== 5) fail('灾厄 NPC 应为 5 位，实际 ' + calNpcs.npcs.length)
  else {
    const badNpc = calNpcs.npcs.filter(x => !x.id || !x.n || !x.en || !x.role || !x.moveIn || !Array.isArray(x.feat) || !x.feat.length || !Array.isArray(x.shop) || x.shop.some(s => !s.n || !s.p))
    if (badNpc.length) fail('灾厄 NPC 字段异常: ' + badNpc.map(x => x.id).join(', '))
    else ok('灾厄 NPC 图鉴 5 位 · 货单 ' + calNpcs.npcs.reduce((a, x) => a + x.shop.length, 0) + ' 行')
  }

  // 物品图鉴（批次1：Boss 掉落武器/饰品/药水/召唤物）
  const calItems = require('../pkg-cal/data/calamity-items')
  if (!Array.isArray(calItems.items) || calItems.items.length < 250) throw new Error('物品条目应 ≥ 250，实际 ' + (calItems.items || []).length)
  const badItems = calItems.items.filter(i => !i.id || !i.n || !i.cat)
  if (badItems.length) throw new Error('物品字段缺失: ' + badItems.slice(0, 5).map(i => i.id || i.n).join(', '))
  const dupItems = calItems.items.map(i => i.id).filter((v, i, a) => a.indexOf(v) !== i)
  if (dupItems.length) throw new Error('物品 id 重复: ' + dupItems.join(', '))
  const badBoss = calItems.items.filter(i => i.boss && !ids.includes(i.boss))
  if (badBoss.length) throw new Error('物品 boss 引用悬空: ' + badBoss.map(i => i.id).join(', '))
  ok('灾厄物品图鉴 ' + calItems.items.length + ' 条字段完整、boss 引用有效')
  // 武器条目必须有 purpose 用途文本（防止详情页用途区块显示使用时间数字）
  const wItems = calItems.items.filter(i => i.cat === 'weapon')
  const noPurpose = wItems.filter(i => !i.purpose || /^[0-9.]+$/.test(String(i.purpose)))
  if (noPurpose.length) throw new Error('武器缺用途文本: ' + noPurpose.slice(0, 5).map(i => i.id).join(', '))
  const badCls = wItems.filter(i => !i.cls)
  if (badCls.length) throw new Error('武器缺职业定位: ' + badCls.map(i => i.id).join(', '))
  ok('灾厄武器 ' + wItems.length + ' 条用途文本与职业定位全覆盖')
  // 模块 B：26 篇深度攻略全覆盖断言
  const strat = require('../pkg-cal/data/calamity-strategies')
  const stratMiss = ids.filter(id => !strat.strategies[id])
  if (stratMiss.length) throw new Error('深度攻略缺篇: ' + stratMiss.join(', '))
  const stratBad = Object.entries(strat.strategies).filter(([k, v]) => !v.phases || !(v.attacks || []).length || !v.prep || !(v.deaths || []).length || !v.after)
  if (stratBad.length) throw new Error('攻略字段不完整: ' + stratBad.map(([k]) => k).join(', '))
  ok('Boss 深度攻略 ' + Object.keys(strat.strategies).length + ' 篇全覆盖、字段完整')
  // 模块 C：职业配装断言（5 职业 × 每组 5/7/7 节点，物品名非空）
  const careers = require('../pkg-cal/data/calamity-careers')
  if (careers.classes.length !== 5) throw new Error('职业配装应为 5 职业，实际 ' + careers.classes.length)
  const EXPECT = { pre: 5, hm: 7, ml: 7 }
  const carBad = []
  careers.classes.forEach((c) => {
    EXPECT.pre !== void 0 && ['pre', 'hm', 'ml'].forEach((g) => {
      const n = c.nodes.filter((nd) => nd.g === g).length
      if (n !== EXPECT[g]) carBad.push(c.id + '/' + g + '=' + n)
    })
    c.nodes.forEach((nd) => {
      if (!nd.n || !nd.tip) carBad.push(c.id + '/' + nd.n + ' 缺 n/tip')
      ;[].concat(nd.armor || [], nd.weapons || [], nd.accs || []).forEach((x) => { if (!x || typeof x !== 'string') carBad.push(c.id + ' 空物品名') })
    })
  })
  if (carBad.length) throw new Error('职业配装异常: ' + carBad.slice(0, 6).join('; '))
  ok('职业配装 5 职业 × ' + careers.classes[0].nodes.length + ' 节点全覆盖、字段完整')
  const iconManifest = require('../pkg-cal/data/calamity-item-icons')
  const iconKeys = Object.keys(iconManifest)
  const iconMissing = iconKeys.filter(k => !fs.existsSync(path.join(__dirname, '..', 'pkg-cal', 'assets', 'item', k + '.png')))
  if (iconMissing.length) throw new Error('图标清单与文件不一致: ' + iconMissing.slice(0, 5).join(', '))
  ok('灾厄物品图标清单 ' + iconKeys.length + ' 条与文件一致')
} catch (e) {
  fail('灾厄专区检查异常: ' + e.message)
}

/* ========== 汇总 ========== */
console.log('\n========== 检查结果 ==========')
oks.forEach(m => console.log('  [PASS] ' + m))
warns.forEach(m => console.log('  [WARN] ' + m))
fails.forEach(m => console.log('  [FAIL] ' + m))
console.log('------------------------------')
console.log('通过 ' + oks.length + ' | 警告 ' + warns.length + ' | 失败 ' + fails.length)
if (fails.length) {
  console.log('❌ 存在失败项，请修复后再上传')
  process.exit(1)
}
console.log(warns.length ? '⚠️ 有警告项，可上传但建议关注' : '✅ 全部通过，可以上传')
