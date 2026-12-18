// NPC 商店表提取：从 wiki 渲染 HTML 提取 Items sold 表（物品|价格|条件）
const fs = require('fs')
const path = require('path')

const D = process.argv[2] || '.'
const pages = {
  seaking: 'npchtml_Sea_King.json',
  salesman: 'npchtml_Shady_Salesman.json',
  bandit: 'npchtml_Bandit.json',
  archmage: 'npchtml_Archmage.json',
  witch: 'npchtml_Brimstone_Witch.json'
}

for (const [id, f] of Object.entries(pages)) {
  const j = JSON.parse(fs.readFileSync(path.join(D, f), 'utf8'))
  const html = j.parse.text['*']
  console.log('===== ' + id + ' =====')
  // 找 Items sold 标题
  const marker = html.match(/id="Items_sold"/)
  if (!marker) { console.log('  (无 Items sold 标题，可能无商店)'); continue }
  const seg = html.slice(marker.index, marker.index + 60000)
  // 每个 table 一组（该 NPC 可能有多个表格段）
  const tables = seg.match(/<table[\s\S]*?<\/table>/g) || []
  let rows = []
  tables.forEach(tb => {
    const trs = tb.match(/<tr[^>]*>[\s\S]*?<\/tr>/g) || []
    trs.forEach((tr, i) => {
      if (i === 0) return // 表头
      const cells = (tr.match(/<t[dh][^>]*>[\s\S]*?<\/t[dh]>/g) || [])
        .map(c => c.replace(/<br\s*\/?>/g, ' / ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim())
      if (cells.length >= 2) rows.push(cells)
    })
  })
  rows.forEach(r => console.log('  ' + r.slice(0, 3).join(' ‖ ').slice(0, 240)))
  console.log('  共 ' + rows.length + ' 行')
}
