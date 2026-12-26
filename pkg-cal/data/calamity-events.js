// 灾厄事件图鉴数据：强化事件 + 灾厄专属事件/区域（对照官方 Wiki Events/Abyss/Sunken Sea/Astral Infection 核对 2026-12-25）
module.exports = {
  ver: "2026-12-25",
  intro: "灾厄对原版事件做了大量强化（新敌怪、新掉落、新机制），并新增了酸雨、Boss Rush 等专属事件与深渊、硫磺海、星辉瘟疫三大特殊区域。本图鉴按「灾厄专属 → 特殊区域 → 强化事件」整理，说明对照官方 Wiki（2026-12 版）核对。",
  cats: [
    { k: "calamity", n: "灾厄专属事件" },
    { k: "biomes", n: "特殊区域" },
    { k: "vanilla", n: "强化事件" }
  ],
  groups: {
    calamity: ["acid_rain", "boss_rush"],
    biomes: ["abyss", "sunken_sea", "astral_infection"],
    vanilla: ["blood_moon", "solar_eclipse", "frost_moon", "pumpkin_moon", "sandstorm", "martian_madness", "lunar_events", "pirate_invasion", "goblin_army"]
  },
  events: {
    acid_rain: {
      n: "酸雨", en: "Acid Rain",
      intro: "灾厄新增的天气事件，是硫磺海生物群系的专属降雨，雨滴带腐蚀性并对无防护玩家造成伤害。",
      points: [
        "自然发生概率极低（约 1/6000 每秒），也可通过 Torrential Tear（倾盆之泪）手动召唤雨后在硫磺海触发对应形态。",
        "事件专属敌怪随进度解锁，击败渊海灾虫（Aquatic Scourge）与波尔加斯西坦后出现更强变体。",
        "酸雨专属敌怪掉落硫磺海系合成材料，是深渊与硫磺海发育线的关键补给。",
        "完成波尔加斯西坦击杀后酸雨敌怪完全停止生成。"
      ],
      drops: ["Caustic Tear 腐蚀之泪", "硫磺海系材料", "酸雨专属敌怪掉落物"]
    },
    boss_rush: {
      n: "Boss Rush", en: "Boss Rush",
      intro: "灾厄终极挑战事件：使用终结者（Terminus，由深渊祭坛碎片合成）召唤，连续挑战全部灾厄 Boss，无中途休整。",
      points: [
        "终结者（Terminus）在深渊的暗影祭坛合成，需要大量后期材料。",
        "从史莱姆王开始按进度连续召唤全部 Boss，全程不间断。",
        "按完成时间分档结算奖励，是速通与操作水平的终极检验。",
        "复仇模式下挑战 Boss Rush 是全游戏最高难度内容。"
      ],
      drops: ["Terminus 终结者", "全 Boss 掉落", "分档结算奖励"]
    },
    abyss: {
      n: "深渊", en: "The Abyss",
      intro: "灾厄专属的深海巨型生物群系，位于世界的左右两侧海洋之下，层数越深敌怪越强、环境越危险。",
      points: [
        "三层结构：浅层 / 深层 / 最深层，需要逐层解锁装备才能安全下潜。",
        "核心机制是呼吸条：水下持续消耗，出水面或使用呼吸类道具恢复；深层的『黑暗』会同时限制视野。",
        "深渊敌怪普遍具有高伤害与特殊 AI（如盲视掠食者依赖移动感知），静止不动可大幅降低被侦测概率。",
        "底层住着渊海灾虫等关键 Boss 的召唤物与孵化生态，深渊宝箱提供强力过渡装备。"
      ],
      drops: ["深渊宝箱", "渊海灾虫召唤物", "深渊专属饰品与材料"]
    },
    sunken_sea: {
      n: "硫磺海", en: "Sunken Sea",
      intro: "灾厄专属的水下生物群系，位于地下沙漠一侧的沙岩层中，围绕硫磺物质形成的幽蓝海域。",
      points: [
        "由硫磺礁岩构成的水下生态，敌怪以腐蚀与毒素攻击为主。",
        "渊海灾虫在此活动，击败后解锁硫磺海合成线的核心材料。",
        "硫磺海宝箱与植物提供灾厄早期药水与饰品的重要来源。",
        "酸雨事件的敌怪与掉落和硫磺海生态同源。"
      ],
      drops: ["硫磺海宝箱", "硫磺系合成材料", "渊海灾虫掉落"]
    },
    astral_infection: {
      n: "星辉瘟疫", en: "Astral Infection",
      intro: "灾厄专属的天外来客生物群系：击败克苏鲁之眼后的流星雨夜会坠入世界，形成一片紫晶色的异星感染区。",
      points: [
        "由坠落的世界之心（World Heart）触发，感染地表一片区域并蔓延。",
        "感染区敌怪均由星空物质构成，掉落星辉材料，是月光线发育的核心。",
        "星辉矿（Astral Ore）可在感染区内采集，配合星辉感染 Boss（阿斯特拉姆·多斯 Astrum Deus）推进。",
        "星辉信标（Astral Beacon）等专属合成物品也在此解锁。"
      ],
      drops: ["星辉矿", "星辉系材料", "Astrum Deus 掉落"]
    },
    blood_moon: {
      n: "血月", en: "Blood Moon",
      intro: "原版血月在灾厄下敌怪更强、生成更密，是前期最大的生存压力事件。",
      points: [
        "死亡模式下血月期间敌人生成率大幅提升。",
        "血腥之泪（Bloody Tear）作为召唤物可在任意时间手动召唤血月。",
        "新增复仇强化敌怪与专属掉落，如 Dreadnautilus（恐惧鹦鹉螺）相关生态。",
        "血月钓鱼可钓出血月专属敌怪，掉落强力的前期武器。"
      ],
      drops: ["血腥之泪", "血月钓鱼敌怪掉落", "Dreadnautilus 系物品"]
    },
    solar_eclipse: {
      n: "日食", en: "Solar Eclipse",
      intro: "击败任意机械 Boss 后有概率自动发生的白天入侵事件，灾厄为其加入了强力的专属掉落。",
      points: [
        "日食敌怪掉落暗阳碎片（Darksun Fragment），是灾厄月光线合成的重要材料。",
        " Deadly Sphere（致命球）等原版日食敌怪在灾厄下被强化。",
        "变异球（Defective Sphere）等新增宠物/仆从来源。"
      ],
      drops: ["暗阳碎片", "日食专属武器"]
    },
    frost_moon: {
      n: "冰霜月", en: "Frost Moon",
      intro: "用顽皮的礼物（Naughty Present）召唤的波次事件，灾厄在吞噬神巨像（DoG）后解锁其强化版形态。",
      points: [
        "击败吞噬神巨像后，冰霜月的敌怪波次获得灾厄强化变体。",
        "冰女王等 Boss 级敌怪掉落吸热能（Endothermic Energy），是吸热系合成线的核心材料。"
      ],
      drops: ["吸热能（Endothermic Energy）", "冰霜月专属武器"]
    },
    pumpkin_moon: {
      n: "南瓜月", en: "Pumpkin Moon",
      intro: "用南瓜月勋章召唤的波次事件，灾厄同样在 DoG 后解锁强化形态。",
      points: [
        "南瓜王等敌怪在灾厄强化波次中掉落噩梦燃料（Nightmare Fuel）。",
        "噩梦燃料是灾厄诅咒系合成线的核心材料。"
      ],
      drops: ["噩梦燃料（Nightmare Fuel）", "南瓜月专属武器"]
    },
    sandstorm: {
      n: "沙尘暴", en: "Sandstorm",
      intro: "原版沙漠天气事件，灾厄为其绑定了沙漠灾虫与沙暴系敌怪的发育线。",
      points: [
        "大沙鲨（Great Sand Shark）等敌怪在沙尘暴期间出没。",
        "干旱神器（Arid Artifact）与沙漠灾虫（Desert Scourge）的召唤生态与沙尘暴相关。",
        "强力之风（Mighty Wind）debuff 在沙尘暴中影响玩家移动。"
      ],
      drops: ["干旱神器", "沙漠灾虫掉落", "禁忌碎片"]
    },
    martian_madness: {
      n: "火星暴乱", en: "Martian Madness",
      intro: "用火星遥控装置召唤的入侵事件，灾厄为其配置了三类职业的专属掉落。",
      points: [
        "击败事件敌怪可分别掉落一把魔法枪、一枚盗贼炸弹与一件独特远程武器。",
        "火星军官（Martian Officer）等新敌怪强化了事件难度与收益。",
        "火星飞碟（UFO）相关生态不变，仍是月亮事件前的飞行手段来源。"
      ],
      drops: ["火星系魔法枪", "盗贼炸弹", "独特远程武器"]
    },
    lunar_events: {
      n: "天界事件", en: "Lunar Events",
      intro: "击败教徒后的四柱事件，灾厄为月事件加入了专属材料与召唤生态。",
      points: [
        "事件敌怪有概率掉落月碎片（Lunar Fragment）。",
        "熔合团块（Meld Blob）与熔合构造体（Meld Construct）是灾厄新增的月事件生态，掉落熔合系材料。",
        "四柱（星旋/星尘/星云/星耀）与月亮领主的推进逻辑不变。"
      ],
      drops: ["月碎片", "熔合系材料", "四柱碎片"]
    },
    pirate_invasion: {
      n: "海盗入侵", en: "Pirate Invasion",
      intro: "原版海盗入侵在灾厄下新增了一件由海盗神射手掉落的远程武器。",
      points: [
        "海盗神射手（Pirate Deadeye）掉落点金术·尊主（Midas Prime）。",
        "海盗地图（Pirate Map）召唤方式不变。"
      ],
      drops: ["Midas Prime 点金术·尊主"]
    },
    goblin_army: {
      n: "哥布林军团", en: "Goblin Army",
      intro: "原版哥布林入侵在灾厄的复仇模式下获得强化敌怪与专属掉落。",
      points: [
        "复仇模式下新增哥布林巫师（Goblin Sorcerer）与哥布林术士（Goblin Warlock）。",
        "暗影焰幻影（Shadowflame Apparition）是复仇模式的专属敌怪，掉落暗影焰系材料。"
      ],
      drops: ["暗影焰系材料", "哥布林召唤物"]
    }
  }
}
