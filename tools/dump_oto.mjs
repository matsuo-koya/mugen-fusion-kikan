// ikkyoku.mjs の DUMP(小節ごとのギターの音)を、niteru.py に渡す並び [[始まり, 終わり, 高さ, 強さ, 重ねた数, ビブラート, 押し上げ, 滑り, 左手, 小節], …] にする。使い方: node tools/dump_oto.mjs dump.json 出力.json
import { readFileSync, writeFileSync } from "node:fs";
const d = JSON.parse(readFileSync(process.argv[2])), bs = 240 / d.tempo, tk = bs / 48, ev = []; let mae = null;
d.gtr.forEach((b, i) => { for (const e of [...(b || [])].sort((x, y) => x.t - y.t)) { const p = Math.max(...e.p), a = i * bs + (e.t) * tk + (e.n || 0), z = i * bs + (e.t + e.d) * tk;
  if (mae && mae[2] === p && a - mae[1] < 0.02 && (e.tsuzuki || e.bg != null)) { mae[1] = z; mae[5] = e.vb || 0; mae[6] = e.bg || 0; continue; }
  mae = [a, z, p, e.v, e.p.length, e.vb || 0, e.bg || 0, e.sl || 0, e.hidari ? 1 : 0, i]; ev.push(mae); } });
writeFileSync(process.argv[3], JSON.stringify(ev)); console.log(ev.length, "音");
