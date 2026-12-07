// trackPage/statsReport 本地 mock 测试（require hook 注入假 wx-server-sdk）
const Module = require('module')
const origLoad = Module._load

let dbState = {}            // _id -> doc
let opLog = []              // 操作日志
let failUpdateIds = new Set() // 模拟 update 时文档不存在（updated: 0）

function fakeCollection(name) {
  return {
    doc(id) {
      return {
        async update({ data }) {
          opLog.push({ op: 'update', coll: name, id, keys: Object.keys(data) })
          if (failUpdateIds.has(id) || !dbState[id]) return { stats: { updated: 0 } }
          const doc = dbState[id]
          for (const k of Object.keys(data)) {
            const v = data[k]
            if (v && v.__inc !== undefined) {
              // 点路径：counts.pv:xxx → doc.counts["pv:xxx"]
              const parts = k.split('.')
              const sub = parts.slice(1).join('.')
              doc[parts[0]] = doc[parts[0]] || {}
              doc[parts[0]][sub] = (doc[parts[0]][sub] || 0) + v.__inc
            } else {
              doc[k] = v
            }
          }
          return { stats: { updated: 1 } }
        }
      }
    },
    async add({ data }) {
      opLog.push({ op: 'add', coll: name, id: data._id })
      if (dbState[data._id]) throw new Error('duplicate _id')
      dbState[data._id] = JSON.parse(JSON.stringify(data))
      return { _id: data._id }
    },
    async get() {
      return { data: Object.keys(dbState).map(k => Object.assign({ _id: k }, dbState[k])) }
    },
    skip() { return this },
    limit() { return this }
  }
}

const fakeSDK = {
  init() {},
  database() {
    const cmd = { inc: n => ({ __inc: n }) }
    return { command: cmd, collection: fakeCollection }
  },
  DYNAMIC_CURRENT_ENV: 'x',
  createCollection: async () => {}
}

Module._load = function (request, parent, isMain) {
  if (request === 'wx-server-sdk') return fakeSDK
  return origLoad.apply(this, arguments)
}

async function main() {
  const tp = require('D:/小程序库/泰拉瑞亚/cloudfunctions/trackPage/index.js')

  // 用例 1：3 键上报 → 一次 update（3 个点路径 inc）
  let r = await tp.main({ items: [
    { k: 'pv:pages/home/home', n: 1 },
    { k: 'pv:pages/detail/detail?id=star_wrath&type=item', n: 2 },
    { k: 'ev:perf_launch_2', n: 1 }
  ] })
  console.log('用例1（首日 update 分支）:', JSON.stringify(r), '| 操作数:', opLog.length)
  console.log('  日文档:', JSON.stringify(dbState['2026-12-07']))

  // 用例 2：同键合并 + 新键 → 仍一次 update
  opLog = []
  r = await tp.main({ items: [
    { k: 'pv:pages/home/home', n: 3 },
    { k: 'pv:pages/home/home', n: 2 },
    { k: 'ev:perf_launch_9', n: 1 }
  ] })
  const upd = opLog[0]
  console.log('用例2（合并）:', JSON.stringify(r), '| 操作数:', opLog.length, '| update 键数:', upd.keys.length)
  console.log('  home PV =', dbState['2026-12-07'].counts['pv:pages/home/home'], '（应为 6）')

  // 用例 3：非法键丢弃
  r = await tp.main({ items: [
    { k: 'pv:bad.key.with.dot', n: 1 },
    { k: 'pv:pages/codex/codex', n: 1 },
    { k: 'xxx', n: 1 }
  ] })
  console.log('用例3（非法键）:', JSON.stringify(r), '| codex PV =', dbState['2026-12-07'].counts['pv:pages/codex/codex'], '| 恶意键未入库:', !dbState['2026-12-07'].counts['pv:bad.key.with.dot'])

  // 用例 4：跨日文档独立
  process.env.TZ = 'Asia/Shanghai'
  r = await tp.main({ items: [ { k: 'pv:pages/my/my', n: 1 } ] })
  console.log('用例4:', JSON.stringify(r))

  // 用例 5：statsReport 兼容读（新旧混合）
  // 注入一条旧格式 v1 文档
  dbState['md5old'] = { d: '2026-12-06', k: 'pv:pages/home/home', n: 99 }
  failUpdateIds.clear()
  const sr = require('D:/小程序库/泰拉瑞亚/cloudfunctions/statsReport/index.js')
  // hook db.get 返回混合数据
  fakeCollection = null // 已闭包，改用直接替换：重新 require 不便，改为直接验证解析逻辑
  const rep = await sr.main()
  const seg = rep.report.split('\n').filter(l => l.includes('home') || l.includes('总览') || l.includes('perf_launch') || l.includes('启动耗时')).slice(0, 8)
  console.log('--- statsReport 混合读取 ---')
  seg.forEach(l => console.log(' ', l))
  console.log('总览应含 v1 的 99 + v2 计数 →', rep.totalPV > 100 ? '✓ 合计 ' + rep.totalPV : '✗')
}

main().catch(e => { console.error('测试异常:', e.message); process.exit(1) })
