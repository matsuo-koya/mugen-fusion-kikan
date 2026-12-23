// サンプル採取用の譜面: ギターだけで、決まった高さの長い音を 1 つずつ鳴らす。これを別の音源(Suno など)に弾き直してもらい、ステムから音を切り出す
// 使い方: node tools/saishu.mjs 出力.music.js 。1 小節 4 秒(60 bpm)、3 秒鳴らして 1 秒休む。各高さを 2 回ずつ。時刻は 小節番号 × 4 秒
import { writeFileSync } from "node:fs";
import { ransuu, tsukuruKyoku, kaku } from "../fusion.js";
export const TAKASA = [47, 50, 53, 56, 59, 62, 65, 68, 71, 74, 77, 80, 83, 86];   // B2 から D6 まで短 3 度おき。1 回目(E2…C6 の 12 個)は Suno が C4 から上を 1 オクターブ高く弾き、C4〜E5 が取れなかった。上にずらされても真ん中が残るように低い側から並べる
const k = tsukuruKyoku(ransuu(1), null, null, "shissou"), gtr = [[]];
for (const p of TAKASA) for (let i = 0; i < 2; i++) gtr.push([{ t: 0, d: 36, p: [p], v: 0.8, rl: 0.12, sl: 0, sd: 0.012, at: 0.006, vb: 0, le: 0.9, n: 0, pg: 0.85 }]);
gtr.push([]);
writeFileSync(process.argv[2], 'import { note, song, sound, samples } from "walzerjs";\n' + kaku({ gtr }, gtr.length, 60, 0, "Guitar Notes", "http://127.0.0.1:4188/audio/gtr/", k));
console.log(process.argv[2], gtr.length, "小節", gtr.length * 4, "秒");
