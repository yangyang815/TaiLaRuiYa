// 查看 rec 区配方条目原文格式
const fs = require('fs')
const t = fs.readFileSync('pkg-recipe/data/recipes-wiki.js', 'utf8')
const pats = ['"Fish Finder":[', '"Depth Meter":[', '"Weather Radio":[', '"Fisherman\'s Pocket Guide":[', '"Stopwatch":[', '"Magic Mirror":[']
pats.forEach(p => {
  const i = t.indexOf(p)
  console.log('『' + p + '』@' + i + (i >= 0 ? ' => ' + JSON.stringify(t.slice(i, i + 400)) : ''))
  console.log()
})
