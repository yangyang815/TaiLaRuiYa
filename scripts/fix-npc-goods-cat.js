// 22 条 NPC 商品 cat/cls 修正（基于物品类型的知识判定）
const fs = require("fs")
const path = require("path")

const FIX = {
  frozen_cube: { cat: "weapon", cls: "rogue" },        // 冰立方：盗贼投掷冰块
  the_omnigun: { cat: "weapon", cls: "ranged" },       // 交变万能枪：六模式远程枪
  the_wand: { cat: "weapon", cls: "magic" },           // 神杖·暴风灼炎：魔法杖
  trinket_of_chi: { cat: "accessory" },                // 气功念珠：饰品
  heart_of_darkness: { cat: "accessory" },             // 黑暗之心：饰品
  stress_pills: { cat: "accessory" },                  // 压力药丸：反弹饰品
  old_die: { cat: "accessory" },                       // 老旧骰子：暴击骰子饰品
  tiger_climbing_gear: { cat: "accessory" },           // 猛虎攀爬装备：攀爬饰品
  iv_drip_on_the_rocks: { cat: "accessory" },          // 冰点滴：回血饰品
  glove_of_precision: { cat: "accessory" },            // 精准手套
  glove_of_recklessness: { cat: "accessory" },         // 鲁莽手套
  ethereal_extorter: { cat: "summon" },                // 虚空掠夺者：吸魂召唤
  venerated_locket: { cat: "accessory" },              // 敬天神盗盒：饰品
  dragon_scales: { cat: "accessory" },                 // 浴火龙鳞：龙鳞护符饰品
  permafrosts_concoction: { cat: "potion" },           // 永冻秘药：大法师特制药水
  magic_scarf_and_hat: { cat: "armor" },               // 魔法围巾帽：装备
  rage_bait: { cat: "material" },                      // 红温诱饵：钓鱼诱饵
  trusty_old_rod: { cat: "material" },                 // 老伙计钓竿：钓竿（图鉴无 tool 类）
  fish_stocks: { cat: "material" },                    // 钓鱼大盘：装置
  the_pact: { cat: "accessory" },                      // 契约：复活饰品
  the_monument: { cat: "material" },                   // 丰碑：建筑
  gluttony_blender: { cat: "material" }                // 暴食搅拌器：装置
}

const f = path.join(__dirname, "..", "pkg-cal", "data", "calamity-items.js")
let t = fs.readFileSync(f, "utf8")
let n = 0
Object.entries(FIX).forEach(([id, fix]) => {
  const segRe = new RegExp('(id:"' + id + '"[^}\\n]*?)\\}')
  const m = t.match(segRe)
  if (!m) { console.log("✗ 未找到:", id); return }
  let seg = m[1]
  // 替换 cat
  if (seg.includes('cat:"material"')) {
    seg = seg.replace('cat:"material"', 'cat:"' + fix.cat + '"')
  } else {
    console.log("· cat 非兜底值，跳过:", id)
    return
  }
  // cls：武器加 cls，非武器删 cls
  if (fix.cls && !seg.includes("cls:")) seg = seg.replace('cat:"' + fix.cat + '"', 'cat:"' + fix.cat + '", cls:"' + fix.cls + '"')
  t = t.replace(segRe, seg + " }")
  n++
})
fs.writeFileSync(f, t, "utf8")
console.log("cat/cls 修正:", n, "条")
