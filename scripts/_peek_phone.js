// 查看 Fish Finder 及三条待删条目的原文格式
const fs = require('fs')
const t = fs.readFileSync('pkg-recipe/data/recipes-wiki.js', 'utf8')
const pats = ['Fish Finder', 'Depth Meter', 'Weather Radio', "Fisherman's Pocket Guide", 'Stopwatch']
pats.forEach(p => {
  const i = t.indexOf(p)
  console.log('『' + p + '』@' + i)
  if (i >= 0) console.log(JSON.stringify(t.slice(i - 20, i + 320)))
  console.log()
})
