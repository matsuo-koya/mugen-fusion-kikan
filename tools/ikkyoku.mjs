// 1 曲を walzer の曲ファイルにする。使い方: node tools/ikkyoku.mjs 種 出力.music.js [様式] 。KAZU=n で頭から n 場面だけ、DAKE=楽器,楽器 でその楽器だけ
import { writeFileSync } from "node:fs";
import { ransuu, tsukuruKyoku, shinkou, ensou, owari, hairi, kaku, ireru, yakuNa, GAKKI, setNerai, setGtrHizumi, setGtrMoto, setRokuon, setSynIro, setGtrMukashi } from "../fusion.js";
if (process.env.MUKASHI) setGtrMukashi();   // リードギターを 2026-12-23 より前の音(walzer の歪み)に戻す
if (process.env.HIZUMI) setGtrHizumi(process.env.HIZUMI);
if (process.env.ROKUON) setRokuon(+process.env.ROKUON);
if (process.env.MOTO) setGtrMoto(process.env.MOTO, process.env.ADSR);   // ギターの元の音を差し替える(ADSR は音量の形。空文字なら付けない)
if (process.env.SYN) setSynIro(+process.env.SYN);   // シンセリードの音色を番号で決め打ち
if (process.env.NERAI) setNerai(JSON.parse(process.env.NERAI));
const seed = +process.argv[2] || 1, r = ransuu(seed), kyoku = tsukuruKyoku(r, null, null, process.argv[4] || null), yaku = shinkou(kyoku, r).slice(+process.env.KARA || 0, +process.env.KAZU || 99), jou = {};
if (process.env.OWARI) kyoku.owariKata = +process.env.OWARI;   // 終わり方を番号で決め打ち
const wa = {}; let bar = 0; const hyou = [];
const oku = (tr, n, na) => { ireru(wa, tr, bar, n, 9999); hyou.push(`${String(bar).padStart(4)} ${na} ` + GAKKI.filter(g => tr[g]?.length).map(g => g + ":" + tr[g].length).join(" ")); bar += n; };
oku(hairi(kyoku, r), 1, "入り");
for (const y of yaku) oku(ensou(kyoku, y, r, jou), y.nagasa, yakuNa(y) + ` 熱 ${y.netsu}`);
oku(owari(kyoku, r), 2, "終わり");
if (process.env.DUMP) writeFileSync(process.env.DUMP, JSON.stringify({ tempo: kyoku.tempo, gtr: wa.gtr, lyr: wa.lyr }));
if (process.env.DAKE) { const d = process.env.DAKE.split(","); for (const g of GAKKI) if (!d.some(x => g.startsWith(x))) delete wa[g]; }
const src = 'import { note, song, sound, samples } from "walzerjs";\n' + kaku(wa, bar, kyoku.tempo, kyoku.swing, kyoku.dai, process.env.GTR || "http://127.0.0.1:4188/audio/gtr/", kyoku);
writeFileSync(process.argv[3], src);
console.log(`${kyoku.dai} | ${kyoku.kata.na} ${kyoku.henseiNa} ${kyoku.chou} ${kyoku.tempo} bpm`);
for (const n of "IABCSE") console.log(" ", n, kyoku.bu[n].map(b => b.map(c => c.na).join(" ")).join(" | "));
console.log(hyou.join("\n"));
const nagai = Math.max(...src.split("\n").flatMap(l => [...l.matchAll(/"<[^"]*>"/g)].map(m => m[0].length)));
console.log(`${process.argv[3]} ${src.length} 文字 ${bar} 小節 ${Math.round(bar * 240 / kyoku.tempo)} 秒 最長の列 ${nagai}`);
