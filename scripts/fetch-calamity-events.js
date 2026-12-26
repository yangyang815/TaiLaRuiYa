// 灾厄事件图鉴：8 事件/区域页批量提取（首段 + 段落结构 + 敌怪链接）
const { execSync } = require("child_process")
const fs = require("fs")
const path = require("path")
const os = require("os")

const TMP = path.join(os.tmpdir(), "cal-npc-goods")
const sleep = (ms) => { const e = Date.now() + ms; while (Date.now() < e); }
const EVENTS = ["Blood_Moon", "Solar_Eclipse", "Blizzard", "Sandstorm", "Astral_Infection", "The_Abyss", "Sunken_Sea", "Halloween"]
const out = []

EVENTS.forEach((p) => {
  const jf = path.join(TMP, "ev_" + p + ".json")
  try {
    if (!fs.existsSync(jf) || fs.statSync(jf).size < 500) {
      execSync('curl -sL --max-time 35 -A "Mozilla/5.0 Chrome/126.0" -o "' + jf + '" "https://calamitymod.wiki.gg/api.php?action=parse&page=' + p + '&prop=text&format=json"', { stdio: "ignore" })
      sleep(1500)
    }
    const j = JSON.parse(fs.readFileSync(jf, "utf8"))
    const html = j.parse.text["*"]
    const heads = [...html.matchAll(/<span[^>]*id="([^"]+)"/g)].map((m) => m[1])
    const firstP = html.match(/<p>([\s\S]{50,900}?)<\/p>/)
    const intro = firstP ? firstP[1].replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim().slice(0, 500) : ""
    // NPC 敌怪链接（去重，前 10）
    const npcs = [...html.matchAll(/<a[^>]*href="\/wiki\/([^"]+)"[^>]*title="([^"]+)"/g)]
      .map((m) => m[2].replace(/&#39;/g, "'").replace(/&amp;/g, "&"))
      .filter((t, k, a) => a.indexOf(t) === k)
      .filter((t) => !/^(Category|File|Template|Terraria Wiki|Calamity Mod Wiki|Boss|NPC|Enemy|Buff|Debuff|Items|Weapon)/i.test(t))
      .slice(0, 12)
    out.push({ page: p, title: j.parse.title, heads: heads.join("|").slice(0, 160), intro, npcs })
    console.log("✓", p, "| 段落", heads.length, "| 敌怪链接", npcs.length)
  } catch (e) {
    console.log("✗", p, e.message.slice(0, 40))
  }
})
fs.writeFileSync(path.join(__dirname, "cal-events-raw.json"), JSON.stringify(out, null, 1))
console.log("→ scripts/cal-events-raw.json")
