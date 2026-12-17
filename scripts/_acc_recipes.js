// 八配件页 Recipes 表提取
const fs = require('fs')
const pages = ['Depth_Meter', 'Compass', 'Radar', 'Tally_Counter', 'Lifeform_Analyzer', 'DPS_Meter', 'Metal_Detector', 'Stopwatch']
pages.forEach(p => {
  const j = JSON.parse(fs.readFileSync('acc_' + p + '.json', 'utf8'))
  const html = j.parse.text['*']
  console.log('===== ' + p + ' =====')
  const idx = html.indexOf('id="Recipes"')
  if (idx < 0) { console.log('  (无 Recipes 表)'); return }
  const seg = html.slice(idx, idx + 9000)
  const rows = seg.match(/<tr[^>]*>[\s\S]*?<\/tr>/g) || []
  rows.forEach((r, i) => {
    if (i === 0) return
    const cells = (r.match(/<t[dh][^>]*>[\s\S]*?<\/t[dh]>/g) || []).map(c => c.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim())
    if (cells.length) console.log('  [' + i + '] ' + cells.join(' ‖ ').slice(0, 230))
  })
})
