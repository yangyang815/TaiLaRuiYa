// 灾厄合成树配方表 spec：77 条配方清单（记录型，单 sheet）
import { readFileSync } from "node:fs"

const SRC = "D:/小程序库/泰拉瑞亚/.sheet-materials/20261225_222411/recipes.json"
const rows = JSON.parse(readFileSync(SRC, "utf8"))

// 表头
const header = ["序号", "产物名称", "产物ID", "产出数量", "合成站", "材料明细", "材料1", "材料2", "材料3", "材料4", "在图鉴"]

// 数据行（数字列写原生数值）
const dataRows = rows.map((r, i) => {
  const cells = [
    i + 1,
    r["产物名称"],
    r["产物ID"],
    r["产出数量"],
    r["合成站"],
    r["材料明细"],
    r["材料1"] || null,
    r["材料2"] || null,
    r["材料3"] || null,
    r["材料4"] || null,
    r["在图鉴"]
  ]
  return cells.map((x) => (typeof x === "object" && x !== null ? x : { v: x, style: "td" })).map((c, k) => (k === 0 || k === 3 ? { ...c, style: "num" } : c))
})

// 合计行：配方总数
const last = dataRows.length + 1
const totalRow = [{ v: "合计", style: "sum" }, { v: rows.length + " 条配方", style: "sum" }, null, { f: "=SUM(D2:D" + last + ")", style: "sum" }, { v: "材料引用合计", style: "sum" }, null, null, null, null, null, { v: rows.filter((r) => r["在图鉴"] === "是").length + " 条在图鉴", style: "sum" }]

export default {
  sheets: [
    {
      name: "灾厄配方",
      rows: [[...header.map((h) => ({ v: h, style: "th" }))], ...dataRows, totalRow],
      styles: {
        th: { bold: true, fill: "#4472C4", color: "#FFFFFF", align: "center", valign: "center" },
        td: { valign: "center" },
        num: { align: "center", valign: "center" },
        sum: { bold: true, fill: "#D9E2F3", valign: "center" },
        noBook: { color: "#9C0006" }
      },
      styleRanges: [],
      freeze: { rows: 1, cols: 0 },
      filter: "A1:K78",
      columns: { A: 8, B: 20, C: 24, D: 10, E: 16, F: 38, G: 15, H: 15, I: 15, J: 15, K: 10 },
      conditionalFormats: [
        { range: "K2:K78", op: "==", value: "否", style: { color: "#9C0006" } }
      ]
    }
  ]
}
