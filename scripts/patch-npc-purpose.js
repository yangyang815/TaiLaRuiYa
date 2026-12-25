// NPC 武器 23 条用途文本补录（依据官方 Wiki 英文首段人工转写）
const fs = require("fs")
const path = require("path")

const PURPOSE = {
  shellshooter: "海王出售的远程步枪，发射高速螺壳弹射击敌人，最佳修饰语为虚幻。",
  snap_clam: "盗贼回旋镖，潜行攻击一次掷出五枚夹贝，夹伤减益会让敌人持续掉血。",
  sand_dollar: "盗贼投掷武器，潜行攻击额外掷出两枚沙钱，飞行更远且命中后生成珊瑚碎片。",
  waywasher: "海王出售的魔法枪械，喷吐水柱清扫成片敌人，不受魔力消耗影响。",
  amidias_trident: "海王的标志性三叉戟，投掷后贯穿敌人，无法获得影响尺寸的修饰语。",
  enchanted_conch: "召唤附魔海螺仆从协助作战，神话修饰语主要强化初始召唤体。",
  polyp_launcher: "召唤珊瑚息肉仆从协助作战，神话修饰语主要强化初始召唤体。",
  omni_gun: "交变万能枪，发射可切换形态的万能弹幕覆盖多种作战场景。",
  the_wand: "发射初始伤害极低的弹体，但生成的炼狱龙卷可穿透方块并持续造成高额伤害。",
  cinquedea: "盗贼短剑，潜行攻击令短剑短暂钉住敌人后以无限穿透暴射飞出。",
  glaive: "盗贼回旋刃，潜行攻击造成 40% 伤害但无限穿透并对首个敌人附加撕裂效果。",
  deep_wounder: "盗贼投斧，潜行攻击使下一枚斧头造成 210% 伤害并高速飞行留下深渊灼痕。",
  celestial_reaper: "盗贼镰刀，潜行攻击造成 90% 伤害并留下额外的伤害残影多段命中。",
  frostbite_blaster: "发射冻伤光束的远程枪械，持续侵蚀敌人生命。",
  icicle_trident: "发射冰锥弹幕的三叉戟法杖，冰锥落点会碎裂成冰晶。",
  ice_star: "盗贼投掷冰星，潜行攻击令冰星无限穿透四秒并释放旋转碎片。",
  arctic_bear_paw: "挥出极寒熊爪撕咬敌人的魔法武器，爪击带有冰霜之力。",
  frosty_flare: "盗贼冰系武器，潜行攻击改为降下追踪的幻影冰锥雨。",
  cryophobia: "发射恐寒波浪的法杖，寒潮会冻结接近的敌人。",
  cryogenic_staff: "召唤低温探针仆从协助作战，神话修饰语主要强化初始召唤体。",
  absolute_zero: "挥舞时绽放绝对零度寒光的近战巨剑，最佳修饰语为传说。",
  eternal_blizzard: "发射永恒暴风雪弹的远程弓，暴风雪弹会撕裂沿途的敌人。",
  winters_fury: "召唤凛冬风暴的法杖，风暴会在敌人位置反复炸裂。"
}

const itemsFile = path.join(__dirname, "..", "pkg-cal", "data", "calamity-items.js")
let t = fs.readFileSync(itemsFile, "utf8")
let n = 0
Object.entries(PURPOSE).forEach(([id, p]) => {
  // 目标条目：id 匹配且无 purpose
  const re = new RegExp('(id:"' + id + '"((?:(?!\\n    \\{)[^}])*)?)')
  if (t.includes('id:"' + id + '"') && !t.includes('id:"' + id + '", n:"' + id + '"')) {
    const segRe = new RegExp('(id:"' + id + '"[^}\\n]*?)\\}')
    if (!segRe.test(t)) { console.log("✗ 段定位失败:", id); return }
    if (t.match(segRe)[0].includes("purpose:")) { console.log("· 已有 purpose:", id); return }
    t = t.replace(segRe, "$1, purpose:\"" + p + "\" }")
    n++
  }
})
fs.writeFileSync(itemsFile, t, "utf8")
console.log("purpose 补录:", n, "条")
