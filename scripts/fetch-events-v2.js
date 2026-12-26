// Events 页事件段落全量提取（v2）
const fs = require("fs")
const path = require("path")
const os = require("os")
const TMP = path.join(os.tmpdir(), "cal-npc-goods")
const strip = (s) => s.replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim()

const j = JSON.parse(fs.readFileSync(path.join(TMP, "ev2_Events.json"), "utf8"))
const html = j.parse.text["*"]
// 所有段落锚点（span id），按位置排序
const marks = [...html.matchAll(/<span[^>]*id="([^"]+)"[^>]*>/g)].map((m) => ({ id: m[1], pos: m.index })).filter((m) => !/^(\d|\.) /.test(m.id) && !/^(References|History|Trivia|Bugs|See_also)/.test(m.id))
console.log("锚点数:", marks.length, "|", marks.map((m) => m.id).join(", "))
const out = []
marks.forEach((mk, i) => {
  const end = i + 1 < marks.length ? marks[i + 1].pos : mk.pos + 20000
  const seg = html.slice(mk.pos, end)
  const p = seg.match(/<p>([\s\S]{30,700}?)<\/p>/)
  const intro = p ? strip(p[1]).slice(0, 300) : ""
  const npcs = [...seg.matchAll(/<a[^>]*href="\/wiki\/([^"]+)"[^>]*title="([^"]+)"/g)]
    .map((m) => m[2].replace(/&#39;/g, "'").replace(/&amp;/g, "&"))
    .filter((t, k, a) => a.indexOf(t) === k)
    .filter((t) => !/^(Category|Edit|Buff|Debuff|NPC|Boss|Item|Events|Achievement)/i.test(t))
    .slice(0, 6)
  if (intro || npcs.length) {
    out.push({ id: mk.id, intro, npcs })
    console.log("◆", mk.id, "|", intro.slice(0, 90))
    if (npcs.length) console.log("   ", npcs.join(", "))
  }
})
fs.writeFileSync(path.join(__dirname, "cal-events-raw2.json"), JSON.stringify(out, null, 1))
console.log("→", out.length, "段 → scripts/cal-events-raw2.json")
