// 輪(44 小節。web/main.js の WA と合わせる)の文字数の最大を調べる。使い方: node tools/wa_ookisa.mjs [曲数]
import * as m from "../fusion.js";
const WA = 44; let mx = 0, doko = "";
for (let seed = 1; seed <= (+process.argv[2] || 40); seed++) { const r = m.ransuu(seed), wa = {}, jou = {}; let bar = 0;
  for (let kai = 0, mae = null; kai < 2; kai++) { const k = m.tsukuruKyoku(r, mae); mae = k;
    const put = (tr, n) => { m.ireru(wa, tr, bar % WA, n, WA); bar += n; if (bar >= WA) { const l = m.kaku(wa, WA, k.tempo, k.swing, k.dai, "x", k).length; if (l > mx) { mx = l; doko = `種 ${seed} ${k.kata.na}`; } } };
    put(m.hairi(k, r), 1); for (const y of m.shinkou(k, r)) put(m.ensou(k, y, r, jou), y.nagasa); put(m.owari(k, r), 2); } }
console.log("輪の最大", mx, "文字", doko);
