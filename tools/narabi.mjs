// こちらの機関が弾く主役の音の並びを、採譜と同じ形 [[始まり秒, 終わり秒, 高さ, 強さ], …] で出す(senritsu.py に渡して相手と比べる)
// 使い方: node tools/narabi.mjs 曲調 楽器(gtr|lyr|syn) 出力.json [曲数=12] [shu=solo|tema]
import { writeFileSync } from "node:fs";
import { ransuu, tsukuruKyoku, shinkou, ensou, hairi, setNerai } from "../fusion.js";
if (process.env.NERAI) setNerai(JSON.parse(process.env.NERAI));
const [fuu, dare, out, kazu = 12, shu = "solo"] = process.argv.slice(2), ev = []; let T = 0, tempo = 0, n = 0;
for (let seed = 1; n < +kazu && seed < 400; seed++) {
  const r = ransuu(seed), k = tsukuruKyoku(r, null, null, fuu), jou = {}; hairi(k, r); let deta = false;
  for (const y of shinkou(k, r)) { const tr = ensou(k, y, r, jou), byou = 240 / k.tempo / 48;
    if (y.shu === shu && (shu !== "solo" || y.dare === dare) && tr[dare]?.length) { deta = true; tempo += k.tempo * y.nagasa; n += 0;
      const es = [...tr[dare]].sort((a, b) => a.t - b.t); let mae = null;
      for (const e of es) { const p = Math.max(...e.p), a = T + e.t * byou, b = a + e.d * byou;
        if (mae && mae[2] === p && a - mae[1] < 0.02 && (e.tsuzuki || e.bg != null)) { mae[1] = b; continue; }   // 1 つの音を 2 つに分けて書いた続き
        mae = [a, b, p, e.v]; ev.push(mae); }
      T += y.nagasa * 48 * byou + 2; ev.bars = (ev.bars || 0) + y.nagasa; } }
  if (deta) n++;
}
writeFileSync(out, JSON.stringify(ev)); console.log(out, ev.length, "音", n, "曲", "平均の速さ", Math.round(tempo / ev.bars));
