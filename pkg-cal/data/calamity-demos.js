// 灾厄武器特效演示：弹幕资源清单（一期验证 8 把，五职业覆盖）
// 资源：官方 Wiki infobox 弹幕图直链（/images/ 路径对小程序 image 可直连；Special:FilePath 端点有 UA 防护不可用）
// kind: GIF=弹幕动画循环播放 / PNG=弹幕静帧（舞台轨迹动画补足动感）
// 配对来源：渲染 HTML infobox 的 Projectiles 行（scripts/pair-cal-projectiles.js 可复跑扩容）
module.exports = {
  ver: "2026-12-17",
  demos: {
    photon_ripper: { url: "https://calamitymod.wiki.gg/images/Photon_Ripper_(projectile).gif", kind: "GIF", proj: "棱镜齿" },
    the_jailor: { url: "https://calamitymod.wiki.gg/images/Prism_Mine.gif", kind: "GIF", proj: "棱镜地雷" },
    surge_driver: { url: "https://calamitymod.wiki.gg/images/Prism_Laser.gif", kind: "GIF", proj: "棱镜激光" },
    vehemence: { url: "https://calamitymod.wiki.gg/images/Vehemence_(projectile).png", kind: "PNG", proj: "狞桀弹体" },
    heresy: { url: "https://calamitymod.wiki.gg/images/Lost_Soul_Gold.gif", kind: "GIF", proj: "失落之魂" },
    perdition: { url: "https://calamitymod.wiki.gg/images/Lost_Soul_Gold.gif", kind: "GIF", proj: "失落之魂" },
    condemnation: { url: "https://calamitymod.wiki.gg/images/Condemnation_Arrow.png", kind: "PNG", proj: "诘责之箭" },
    the_atom_splitter: { url: "https://calamitymod.wiki.gg/images/The_Atom_Splitter_(projectile).png", kind: "PNG", proj: "原子裂片" }
  }
}
