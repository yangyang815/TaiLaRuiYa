// 灾厄武器特效演示 GIF 批量探测与下载（一期验证）
// 来源：calamitymod.wiki.gg 武器页官方 (demo).gif（实际使用演示动图）
// 产物：pkg-cal/assets/demo/<id>.gif + 探测报告
const { execSync } = require("child_process")
const fs = require("fs")
const path = require("path")

const OUT_DIR = path.join(__dirname, "..", "pkg-cal", "assets", "demo")
const TMP = process.env.TEMP + "\\cal-demo-gif"
fs.mkdirSync(OUT_DIR, { recursive: true })
fs.mkdirSync(TMP, { recursive: true })

// 一期候选：五职业 × 毕业级（rare 13~18）30 把
const CANDIDATES = [
  ["photon_ripper", "Photon Ripper"],
  ["spine_of_thanatos", "Spine of Thanatos"],
  ["violence", "Violence"],
  ["the_burning_sky", "The Burning Sky"],
  ["maw_of_infinity", "Maw of Infinity"],
  ["cosmic_discharge", "Cosmic Discharge"],
  ["the_jailor", "The Jailor"],
  ["surge_driver", "Surge Driver"],
  ["condemnation", "Condemnation"],
  ["dragons_breath", "Dragon's Breath"],
  ["chicken_cannon", "Chicken Cannon"],
  ["thread_of_eradication", "Thread of Eradication"],
  ["vehemence", "Vehemence"],
  ["heresy", "Heresy"],
  ["phoenix_flame_barrage", "Phoenix Flame Barrage"],
  ["hyperdeath_rift_scepter", "Hyperdeath Rift Scepter"],
  ["fates_reveal", "Fate's Reveal"],
  ["ares_exoskeleton", "Ares' Exoskeleton"],
  ["atlas_munitions_beacon", "Atlas Munitions Beacon"],
  ["perdition", "Perdition"],
  ["vigilance", "Vigilance"],
  ["yharons_kindle_staff", "Yharon's Kindle Staff"],
  ["ethereal_subjugator", "Ethereal Subjugator"],
  ["the_atom_splitter", "The Atom Splitter"],
  ["refraction_rotor", "Refraction Rotor"],
  ["sacrifice", "Sacrifice"],
  ["wrathwing", "Wrathwing"],
  ["the_final_dawn", "The Final Dawn"],
  ["dimension_tearing_disk", "Dimension-Tearing Disk"],
  ["ghastly_gouger", "Ghastly Gouger"]
]

const results = []
let idx = 0

function probe(id, en) {
  const url = "https://calamitymod.wiki.gg/wiki/Special:FilePath/" + encodeURIComponent(en + " (demo).gif")
  const raw = path.join(TMP, id + ".gif")
  try {
    execSync('curl -sL --max-time 30 -A "TerrariaGuideBot/1.0 (mini-program dev)" -o "' + raw + '" "' + url + '"', { stdio: "ignore" })
    const b = fs.readFileSync(raw)
    // GIF 头：GIF8
    if (b.length > 200 && b[0] === 0x47 && b[1] === 0x49 && b[2] === 0x46) return { id, en, size: b.length, raw }
    return null
  } catch (e) {
    return null
  }
}

function run() {
  const [id, en] = CANDIDATES[idx]
  const r = probe(id, en)
  if (r) {
    results.push(r)
    console.log("✓", id, r.size + "B")
  } else {
    console.log("·", id, "(无 demo)")
  }
  idx++
  if (idx < CANDIDATES.length) setTimeout(run, 1100)
  else finish()
}

function finish() {
  const total = results.reduce((s, r) => s + r.size, 0)
  console.log("\n探测完成:", results.length + "/" + CANDIDATES.length, "有 demo | 总体积", (total / 1024).toFixed(0) + "KB")
  // 按体积预算入库（分包余量预算 900KB）
  const BUDGET = 900 * 1024
  let used = 0
  const picked = []
  // 小体积优先入库，保证数量；同体积按候选顺序
  const sorted = [...results].sort((a, b) => a.size - b.size)
  for (const r of sorted) {
    if (used + r.size <= BUDGET) {
      fs.copyFileSync(r.raw, path.join(OUT_DIR, r.id + ".gif"))
      used += r.size
      picked.push({ id: r.id, en: r.en, size: r.size })
    }
  }
  console.log("入库:", picked.length, "张 | 占用", (used / 1024).toFixed(0) + "KB / 预算 900KB")
  fs.writeFileSync(path.join(__dirname, "demo-gif-report.json"), JSON.stringify({ picked, probed: results.length }, null, 1))
  console.log("报告: scripts/demo-gif-report.json")
}

run()
