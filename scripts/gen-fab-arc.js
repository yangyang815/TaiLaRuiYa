// 悬浮球金色光弧 PNG 生成（纯 node zlib，无第三方依赖）
// 产物：images/cal_fab_arc.png（96×96 RGBA，一段 115° 光弧：角向渐隐 + 径向羽化软边）
const zlib = require("zlib")
const fs = require("fs")
const path = require("path")

const W = 96, H = 96
const CX = 48, CY = 48
const R1 = 40, R2 = 47          // 环带内外半径（球 56px 直径，弧贴外缘）
const ARC = 90 * Math.PI / 180  // 弧长
const GOLD = [255, 226, 176]

// ---------- CRC32 ----------
const CRC_TABLE = (() => {
  const t = new Uint32Array(256)
  for (let n = 0; n < 256; n++) {
    let c = n
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    t[n] = c >>> 0
  }
  return t
})()
function crc32(buf) {
  let c = 0xffffffff
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}
function chunk(type, data) {
  const len = Buffer.alloc(4)
  len.writeUInt32BE(data.length)
  const body = Buffer.concat([Buffer.from(type, "ascii"), data])
  const crc = Buffer.alloc(4)
  crc.writeUInt32BE(crc32(body))
  return Buffer.concat([len, body, crc])
}

// ---------- 像素 ----------
const raw = Buffer.alloc(H * (1 + W * 4))
for (let y = 0; y < H; y++) {
  const rowStart = y * (1 + W * 4)
  raw[rowStart] = 0 // filter: none
  for (let x = 0; x < W; x++) {
    const dx = x - CX, dy = y - CY
    const d = Math.sqrt(dx * dx + dy * dy)
    let a = 0
    if (d >= R1 && d <= R2) {
      // 角度：0° 指向正上，顺时针展开（rotate 动画方向一致）
      let th = Math.atan2(dx, -dy)
      if (th < 0) th += Math.PI * 2
      if (th <= ARC) {
        // 恒亮：弧内不做角向渐隐（用户要求），仅径向羽化抗锯齿
        const rIn = Math.min(1, (d - R1) / 2.5)
        const rOut = Math.min(1, (R2 - d) / 2.5)
        const radial = Math.max(0, Math.min(rIn, rOut))
        a = radial
      }
    }
    const o = rowStart + 1 + x * 4
    raw[o] = GOLD[0]
    raw[o + 1] = GOLD[1]
    raw[o + 2] = GOLD[2]
    raw[o + 3] = Math.round(a * 255)
  }
}

// ---------- PNG 打包 ----------
const ihdr = Buffer.alloc(13)
ihdr.writeUInt32BE(W, 0)
ihdr.writeUInt32BE(H, 4)
ihdr[8] = 8   // bit depth
ihdr[9] = 6   // color type RGBA
const png = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  chunk("IHDR", ihdr),
  chunk("IDAT", zlib.deflateSync(raw, { level: 9 })),
  chunk("IEND", Buffer.alloc(0))
])

const out = path.join(__dirname, "..", "assets", "cal_fab_arc.png")
fs.writeFileSync(out, png)
console.log("生成", out, png.length, "bytes")
