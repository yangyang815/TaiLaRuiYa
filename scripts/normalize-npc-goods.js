// round6 收尾：22 条 id 规范化（空格→下划线）+ icon 文件重命名 + cat/cls 修正
const fs = require("fs")
const path = require("path")

const done = require("./npc-goods-r6-done.json")
const itemsFile = path.join(__dirname, "..", "pkg-cal", "data", "calamity-items.js")
const iconsFile = path.join(__dirname, "..", "pkg-cal", "data", "calamity-item-icons.js")

const FIX = {
  frozen_cube: { cat: "weapon", cls: "rogue", purpose: "盗贼投掷武器，掷出冰块冻结敌人并碎裂成冰晶。" },
  the_omnigun: { cat: "weapon", cls: "ranged", purpose: "交变万能枪，六种射击模式随进度自动切换的全能远程枪械。" },
  the_wand: { cat: "weapon", cls: "magic", purpose: "发射初始伤害极低的弹体，但生成的炼狱龙卷可穿透方块并持续造成高额伤害。" },
  trinket_of_chi: { cat: "accessory", purpose: "气功念珠饰品，提供气功增益强化生存。" },
  heart_of_darkness: { cat: "accessory", purpose: "黑暗之心饰品，在黑暗中强化视野与输出。" },
  stress_pills: { cat: "accessory", purpose: "压力药丸饰品，受击时反弹伤害。" },
  old_die: { cat: "accessory", purpose: "老旧骰子饰品，为运气型的暴击带来变数。" },
  tiger_climbing_gear: { cat: "accessory", purpose: "猛虎攀爬装备，允许抓附墙面并加速攀爬。" },
  iv_drip_on_the_rocks: { cat: "accessory", purpose: "冰点滴饰品，持续恢复生命值。" },
  glove_of_precision: { cat: "accessory", purpose: "精准手套，显著提升远程武器的弹幕速度。" },
  glove_of_recklessness: { cat: "accessory", purpose: "鲁莽手套，以防御换取更高的弹幕速度。" },
  ethereal_extorter: { cat: "summon", purpose: "召唤虚空掠夺者仆从，吸取敌人的生命。" },
  venerated_locket: { cat: "accessory", purpose: "敬天神盗盒饰品，盗贼职业的毕业级配件。" },
  dragon_scales: { cat: "accessory", purpose: "浴火龙鳞饰品，受击时喷发龙炎反伤。" },
  permafrosts_concoction: { cat: "potion", purpose: "大法师特制的永冻秘药，饮用后获得强力增益。" },
  magic_scarf_and_hat: { cat: "armor", purpose: "魔法围巾帽套装，法师的仪式装备。" },
  rage_bait: { cat: "material", purpose: "红温诱饵，钓鱼时吸引更强的敌怪。" },
  trusty_old_rod: { cat: "material", purpose: "老伙计钓竿，可疑猪贩推荐的强力钓竿。" },
  fish_stocks: { cat: "material", purpose: "钓鱼大盘装置，实时显示鱼市行情。" },
  the_pact: { cat: "accessory", purpose: "契约饰品，与死神签订的保命契约。" },
  the_monument: { cat: "material", purpose: "丰碑雕像，提升附近房屋的价值。" },
  gluttony_blender: { cat: "material", purpose: "暴食搅拌器装置，可把任意物品搅成美味。" }
}

const snake = (s) => s.replace(/'/g, "").replace(/\s+/g, "_").toLowerCase()

let t = fs.readFileSync(itemsFile, "utf8")
let it = fs.readFileSync(iconsFile, "utf8")
let nId = 0, nIcon = 0, nPurpose = 0, nCat = 0

done.forEach((d) => {
  const oldId = d.id
  const newId = snake(oldId)
  if (!FIX[newId]) { console.log("✗ 无修正配置:", oldId); return }
  const fix = FIX[newId]
  // 1) 数据文件：id 替换 + cat/cls/purpose
  const segRe = new RegExp('(id:"' + oldId.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + '"[^}\\n]*?)\\}')
  const m = t.match(segRe)
  if (!m) { console.log("✗ 条目未找到:", oldId); return }
  let seg = m[1]
  if (oldId !== newId) { seg = seg.replace('id:"' + oldId + '"', 'id:"' + newId + '"'); nId++ }
  if (seg.includes('cat:"material"')) {
    seg = seg.replace('cat:"material"', 'cat:"' + fix.cat + '"')
    nCat++
  }
  if (fix.cls && !seg.includes("cls:")) seg = seg.replace('cat:"' + fix.cat + '"', 'cat:"' + fix.cat + '", cls:"' + fix.cls + '"')
  if (fix.purpose && !seg.includes("purpose:")) { seg += ', purpose:"' + fix.purpose + '"'; nPurpose++ }
  else if (fix.purpose && seg.includes('purpose:""')) seg = seg.replace('purpose:""', 'purpose:"' + fix.purpose + '"')
  t = t.replace(segRe, seg + " }")
  // 2) icon 文件重命名 + 映射键替换
  if (d.iconFile) {
    const newIcon = newId + "." + d.iconFile.split(".").pop()
    const oldIconPath = path.join(__dirname, "..", "pkg-cal", "assets", "item", d.iconFile)
    const newIconPath = path.join(__dirname, "..", "pkg-cal", "assets", "item", newIcon)
    if (fs.existsSync(oldIconPath) && oldIconPath !== newIconPath) fs.renameSync(oldIconPath, newIconPath)
    it = it.replace('"' + oldId + '":"/pkg-cal/assets/item/' + d.iconFile + '"', '"' + newId + '":"/pkg-cal/assets/item/' + newIcon + '"')
    nIcon++
  }
})

fs.writeFileSync(itemsFile, t, "utf8")
fs.writeFileSync(iconsFile, it, "utf8")
console.log("id 规范化:", nId, "| icon 重命名:", nIcon, "| cat 修正:", nCat, "| purpose 补录:", nPurpose)
