// 無限フュージョン機関: 70〜80 年代の日本のフュージョンの様式で、曲(進行・メロディ・キメ)を作り、場面ごとにバンドの演奏を音の並びとして書き出す。
// ブラウザでは web/audio.js が鳴らす。ここは音を出さず、{位置, 長さ, 音高, 強さ, …} の並びだけを作る。
// 位置の単位: 1 拍 = 12、1 小節 = 48、16 分 = 3。跳ねない。
// 様式だけを借りる。特定の曲の旋律や構成は写さない。

export function ransuu(seed) {                    // 種から決まる乱数(同じ種なら同じ演奏)
  let a = (Math.imul(seed ^ 0x9E3779B9, 0x85EBCA6B) ^ (seed >>> 13)) >>> 0;
  const r = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  r.int = (lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
  r.pick = (xs) => xs[Math.floor(r() * xs.length)];
  r.chance = (p) => r() < p;
  r.omomi = (pairs) => { let s = 0; for (const [, w] of pairs) s += w; let x = r() * s; for (const [v, w] of pairs) { if ((x -= w) < 0) return v; } return pairs[pairs.length - 1][0]; };
  return r;
}
const mod = (n, m) => ((n % m) + m) % m;
const S = 3;                                      // 16 分 1 つ

// ---- 和音 ----  t = 和音の音、sc = 合う音階、pn = 5 音の音階、v = 鍵盤の押さえ方(根音からの半音)
const DO = { "1": 0, "b2": 1, "2": 2, "b3": 3, "3": 4, "4": 5, "#4": 6, "5": 7, "b6": 8, "6": 9, "b7": 10, "7": 11 };
const SHITSU = {
  maj7: { t: [0, 4, 7, 11], sc: [0, 2, 4, 7, 9, 11], pn: [0, 2, 4, 7, 9], v: [4, 7, 11, 14], na: "maj7" },
  m7: { t: [0, 3, 7, 10], sc: [0, 2, 3, 5, 7, 10], pn: [0, 3, 5, 7, 10], v: [3, 7, 10, 14], na: "m7" },
  "7": { t: [0, 4, 7, 10], sc: [0, 2, 4, 7, 9, 10], pn: [0, 2, 4, 7, 9], v: [4, 9, 10, 14], na: "7" },
  "9": { t: [0, 4, 7, 10], sc: [0, 2, 4, 7, 9, 10], pn: [0, 2, 4, 7, 10], v: [4, 7, 10, 14], na: "9" },
  sus: { t: [0, 5, 7, 10], sc: [0, 2, 5, 7, 9, 10], pn: [0, 2, 5, 7, 10], v: [5, 7, 10, 14], na: "7sus4" },
  "7alt": { t: [0, 4, 8, 10], sc: [0, 1, 3, 4, 8, 10], pn: [0, 3, 4, 8, 10], v: [4, 8, 10, 15], na: "7alt" },
  m7b5: { t: [0, 3, 6, 10], sc: [0, 3, 5, 6, 8, 10], pn: [0, 3, 5, 6, 10], v: [3, 6, 10, 12], na: "m7b5" },
};
const ONMEI = ["C", "Db", "D", "Eb", "E", "F", "Gb", "G", "Ab", "A", "Bb", "B"];
function yomu(bun, key) {                         // "1:m7 5:7 | ..." → 小節ごとの和音の並び
  return bun.split("|").map(s => s.trim().split(/\s+/).map(tok => { const [d, q] = tok.split(":"); const root = mod(key + DO[d], 12); return { root, q, na: ONMEI[root] + SHITSU[q].na }; }));
}

// ---- 曲の型。様式ごとに、速さ・主役・ノリ・進行の候補を持つ ----
const SHINKOU = {
  major: {
    I: ["4:maj7 | 5:sus | 4:maj7 | 5:sus", "1:maj7 | b7:maj7 | 1:maj7 | b7:maj7", "b6:maj7 | b7:maj7 | b6:maj7 | b7:sus", "2:m7 | 5:sus | 2:m7 | 5:sus"],
    A: ["4:maj7 | 3:m7 | 2:m7 | 1:maj7 | 4:maj7 | 3:m7 | 2:m7 | 5:sus 5:7", "1:maj7 | 6:m7 | 2:m7 | 5:sus | 1:maj7 | 6:m7 | 4:maj7 | 5:sus",
      "1:maj7 | 1:maj7 | b7:maj7 | b7:maj7 | 1:maj7 | 1:maj7 | b6:maj7 | b7:sus", "2:m7 | 5:sus | 1:maj7 | 6:m7 | 2:m7 | 5:sus | 1:maj7 | 1:maj7"],
    B: ["4:maj7 | 5:7 | 3:m7 | 6:m7 | 2:m7 | 3:m7 | 4:maj7 | 5:sus", "6:m7 | 3:m7 | 4:maj7 | 1:maj7 | 6:m7 | 3:m7 | 4:maj7 | 5:sus 5:7", "b6:maj7 | b7:7 | 1:maj7 | 1:maj7 | b6:maj7 | b7:7 | 5:sus | 5:7"],
    C: ["4:maj7 | 5:7 | 3:m7 | 6:m7 | 2:m7 | 5:sus | 1:maj7 | 1:maj7", "4:maj7 5:7 | 3:m7 6:m7 | 2:m7 5:7 | 1:maj7 | 4:maj7 5:7 | 3:m7 6:7alt | 2:m7 5:sus | 1:maj7",
      "1:maj7 | 5:m7 1:7 | 4:maj7 | 4:m7 b7:7 | 3:m7 | 6:m7 | 2:m7 5:sus | 1:maj7", "4:maj7 | 3:m7 | 2:m7 | 1:maj7 | 4:maj7 | 3:m7 6:7alt | 2:m7 | 5:sus"],
    S: ["2:m7 | 5:sus | 1:maj7 | 6:m7 | 2:m7 | 5:sus | 1:maj7 | 3:m7b5 6:7alt", "1:maj7 | 1:maj7 | b7:maj7 | b7:maj7 | 1:maj7 | 1:maj7 | b6:maj7 | b7:sus", "6:m7 | 6:m7 | 2:9 | 2:9 | 6:m7 | 6:m7 | 4:maj7 | 5:sus"],
    E: ["4:maj7 | 5:sus | b6:maj7 b7:maj7 | 1:maj7", "2:m7 | 5:sus | 4:maj7 5:sus | 1:maj7"],
  },
  minor: {
    I: ["1:m7 | b6:maj7 b7:7 | 1:m7 | b6:maj7 b7:7", "1:m7 | 1:m7 | 1:m7 | 1:m7", "b6:maj7 | b7:sus | b6:maj7 | b7:sus"],
    A: ["1:m7 | 1:m7 | b6:maj7 | b7:7 | 1:m7 | 1:m7 | b6:maj7 | 5:7alt", "1:m7 | 4:m7 | b7:7 | b3:maj7 | b6:maj7 | 2:m7b5 | 5:7alt | 1:m7", "1:m7 | b7:sus | b6:maj7 | b7:sus | 1:m7 | b7:sus | b6:maj7 | 5:7alt"],
    B: ["4:m7 | b7:7 | b3:maj7 | b6:maj7 | 4:m7 | b7:7 | 5:sus | 5:7alt", "b6:maj7 | b7:7 | 1:m7 | 1:m7 | b6:maj7 | b7:7 | b3:maj7 | 5:7alt"],
    C: ["b6:maj7 | b7:7 | 5:m7 | 1:m7 | b6:maj7 | b7:7 | 1:m7 | 1:m7", "1:m7 | b6:maj7 | b3:maj7 | b7:7 | 1:m7 | b6:maj7 | 2:m7b5 5:7alt | 1:m7", "b3:maj7 | b7:7 | 1:m7 | 1:m7 | b6:maj7 | b7:7 | 5:sus 5:7alt | 1:m7"],
    S: ["1:m7 | 1:m7 | 4:9 | 4:9 | 1:m7 | 1:m7 | b6:maj7 | 5:7alt", "1:m7 | b7:sus | b6:maj7 | b7:sus | 1:m7 | b7:sus | b6:maj7 | 5:7alt"],
    E: ["b6:maj7 | b7:7 | b6:maj7 b7:7 | 1:m7", "4:m7 | 5:7alt | b6:maj7 b7:7 | 1:m7"],
  },
};
// ベースの型(16 分 16 個)。R = 根音(親指)、o = オクターブ上(はじく)、5 = 5 度、7 = 7 度、g = 空ピック、a = 次の和音へ寄る音、- = 伸ばす、. = 休み
const KATA = {
  shissou: { na: "疾走 16 ビート", mode: [["major", 3], ["minor", 2]], tempo: [126, 148], lead: [["gtr", 3], ["lyr", 2]], slap: true, hat: "h16",
    bass: ["R--R..o...R.o.a.", "R.gR.o..R..R.o.a", "R-..R.o.g.R-o.a.", "R--o.R.o..R-.5a."], cut: ["x.mx.mx.m.x.x.m.", "..x.mx.m..x.mxm.", "xmmxmmx.mmx.xmm."], ep: ["x..x..x...x..x..", "..x..x..x...x.x.", "x.....x..x....n-"] },
  sawayaka: { na: "爽快ポップ", mode: [["major", 5], ["minor", 1]], tempo: [118, 138], lead: [["lyr", 4], ["gtr", 1]], slap: false, hat: "h8",
    bass: ["R-R-R-R-R-R-R-a-", "R---R-R-..R-R-5-", "R--R--R-..R-R-a-"], cut: ["..x...x...x...x.", "x.mx.mx.m.x.x.m.", "..x.mx....x.mx.."], ep: ["x-----------..n-", "x-------x-----n-", "x..x..x...x..n--"] },
  natsu: { na: "夏のラテン", mode: [["major", 1]], tempo: [100, 124], lead: [["gtr", 4], ["lyr", 1]], slap: false, hat: "h16", latin: true,
    bass: ["R--R..5-R--R..a-", "R--.5-R---R.5-a-", "R--R5--5R--R5-a-"], cut: ["..x.mx.m..x.mx.m", "x.mx..x.m.x...x.", "..x...x...x.x.m."], ep: ["x..x..x..x..x.x.", "..x..x....x..x..", "x-----x--x----n-"] },
  kouha: { na: "硬派マイナー", mode: [["minor", 1]], tempo: [112, 144], lead: [["gtr", 1]], slap: true, hat: "h16",
    bass: ["R-RR.R7.R-RR.7a.", "R.R.7.R.o.R.7.a.", "R--R--7-R--R-5a."], cut: ["x.mx.mx.m.x.x.m.", "xmmxmmx.mmx.xmm.", "..x.mx.m..x.mxm."], ep: ["x..x..x...x..x..", "x-------..x---n-", "..x..x..x...x.x."] },
  // ハモンドとギターのソウル寄りフュージョン(2026-12-14 持ち主「キーボードが Hammond を使う編成もありか」「Larsen-Feiten バンドみたいな」)。編成と乗りだけを借りる(曲は真似ない):
  //   ゆったりした 16 ビート、指弾きのベース、コンガ、ハモンドが旋律とソロと伴奏を一台で受け持ち、ギターはブルースの歌い方で絡む
  soul: { na: "ソウルなハモンド", mode: [["minor", 3], ["major", 2]], tempo: [92, 112], lead: [["syn", 3], ["gtr", 2]], slap: false, hat: "h16", hammond: true, conga: true,
    bass: ["R..R..5.R...R.a.", "R-.R.g..R.7.R.a.", "R..R.o..R..7R.a.", "R--.R.5...R.7.a."], cut: ["..x...x.m.x...x.", "....x..x....x.m.", "..x.mx....x...x."], ep: ["x--...x--.x...n-", "..x-..x...x--.n-", "x-----..x-----n-"] },
};
const KIME = ["x..x..x.x.x.....", "x.x..x..x..x....", "x..x..x..x..x...", "x--x--x---x-x---", "x.....x..x..x.x."];
const NA_A = ["Silver", "Coastal", "Neon", "Crystal", "Summer", "Midnight", "Electric", "Sky", "Marine", "Sunset", "Rapid", "Blue", "Galactic", "Tropic", "Emerald", "Turbo", "Mirage", "Velvet", "Solar", "Breezy"];
const NA_B = ["Highway", "Lagoon", "Express", "Horizon", "Avenue", "Flight", "Runner", "Coast", "Signal", "Parade", "Skyline", "Island", "Circuit", "Cruise", "Wind", "Shuttle", "Bay", "Sprint", "Dancer", "Tide"];

export const HENSEI = { fusion: { na: "フュージョン", shu: "gtr" } };
const DARE_NA = { gtr: "ギター", lyr: "リリコン", syn: "シンセ", bass: "ベース" };
const BU_NA = { I: "イントロ", A: "A メロ", B: "B メロ", C: "サビ", S: "ソロ", E: "エンディング" };
export const yakuNa = (y) => y.shu === "solo" ? `${y.dareNa ?? DARE_NA[y.dare]}のソロ` : y.shu === "hajime" ? "入り" : y.shu === "owari" ? "終わり" : BU_NA[y.bu] + (y.hamo ? "(ハモり)" : "");
export const yonDare = (kyoku, yaku) => kyoku.lead;

// ---- 音の高さの道具 ----
const hashigo = (c, shu) => { const pcs = new Set(SHITSU[c.q][shu].map(x => mod(c.root + x, 12))), out = []; for (let p = 24; p <= 100; p++) if (pcs.has(p % 12)) out.push(p); return out; };
const chikai = (p, lad) => lad.reduce((a, b) => Math.abs(b - p) < Math.abs(a - p) ? b : a);
const susumu = (p, lad, k) => { let i = 0; for (let j = 1; j < lad.length; j++) if (Math.abs(lad[j] - p) < Math.abs(lad[i] - p)) i = j; return lad[Math.max(0, Math.min(lad.length - 1, i + k))]; };
const koodo = (bars, t) => { const b = bars[Math.min(bars.length - 1, Math.max(0, Math.floor(t / 48)))]; return b.length === 2 && mod(t, 48) >= 24 ? b[1] : b[0]; };
const osaeru = (c, naka, kazu = 4) => { const ns = SHITSU[c.q].v.map(x => { let n = 48 + c.root + x; while (n > naka + 7) n -= 12; while (n < naka - 5) n += 12; return n; }); return [...new Set(ns)].sort((a, b) => a - b).slice(-kazu); };
// "x--x.." → 鳴らす位置と長さ(16 分)。文字は呼ぶ側で読む
const yomuKata = (s) => { const out = []; for (let i = 0; i < s.length; i++) { const ch = s[i]; if (ch === "." || ch === "-") continue; let n = 1; while (i + n < s.length && s[i + n] === "-") n++; out.push({ s: i, n, ch }); } return out; };

// ---- メロディ ----  2 小節の型(32 個)。A = 刻む、B = 間を取る、C = 歌い上げる
// 型には、半拍や 16 分休んでから入るものも混ぜる。一度「遅れて入った」と聞こえて拍の上だけにしたが、遅れは別の要因だと分かったので戻した(2026-12-14 持ち主)
const MOT = {
  A: ["x--x--x-x--x--x-----..x-x-x-x---", "..x-x-x--x--x---x-x-..x--x--x---", "x-x-..x-x--x--x-----x-x-x--x----", "x--x--x---x-x-x-x--x--x---------", ".x-x-x--x-x-..x--x--x-x-x-------", "x---x-x-..x-x--x------x-x-x-x---"],
  B: ["x-------..x-x-x-x---------------", "..x-x-x-x-------..x-x-x-x-------", "x---x---x---x--x--------........", "x--x--x---------x--x--x---------"],
  C: ["x-----x-x---x--x--------..x-x-x-", "x---x---x--x--x-------x-x---x---", "x--x--x-----x-x-x--x--x---------", "x-------x---x--x------x-x-x-----", "x-----x-x-x---x---------x---x-x-"],
};
// B メロの 3 回目に置く「答え」の型(動きがある)と、4 回目の後ろ 1 小節でサビへ上っていく型
const MOT_B_KOTAE = ["x-x-x---x-x-x---x--x--x---x-----", "..x-x-x-x--x--x-x---x-x-x-------", "x--x--x-x---x-x-x--x--x-x-------", "x-x---x-x-x---x-x-x-x---x-------", "x---x-x-x--x--x-..x-x-x-x---x---"];
const MOT_B_AGARI = ["x-x-x-x-x-x-x-x-", "x--x--x-x-x-x-x-", "x---x---x-x-xxxx", "x-x-x---x--x--x-", "..x-x-x-x-x-x---"];
const OWARI_KATA = ["x---------------", "x--x------------", "x-x-x-----------", "x-----------...."];
const UGOKI = [[1, 3], [-1, 3], [2, 1.5], [-2, 1.5], [0, 0.8], [3, 0.5], [-3, 0.5]];
// 8 小節のメロディ: 2 小節の動機を 4 回。1・3 回目は同じ形、2 回目は後ろを変え、4 回目は長い音で終える。音は、その時の和音の音階から選ぶ
// 経過音は小さめに(2026-12-27 持ち主の指示): 旋律の音のうち、その場の和音の音でなく、短い(8 分以下)か拍の頭でない音を弱める。長く伸ばす音は弱めない。
// 句ごとの強弱(kyoujaku)が強さを付け直すので、そのあと(ensou の lead)で掛ける
export const KEIKA = { v: 0.68 };
const keika = (oto, bars) => oto.map((e) => { if (!Array.isArray(e.p) || e.p.length !== 1 || !(e.t >= 0)) return e;
  const c = koodo(bars, e.t), soto = !SHITSU[c.q].t.includes(mod(e.p[0] - c.root, 12));
  return soto && (e.d <= 6 || mod(e.t, 12) !== 0) && e.d < 16 ? { ...e, v: e.v * KEIKA.v } : e; });
function utau(bars, r, { shu, lo, hi, naka, moto = null }) {
  const m = moto?.m ?? r.pick(MOT[shu]), ugoki = moto?.ugoki ?? Array.from({ length: 24 }, () => r.omomi(UGOKI)), out = [];
  // B メロは同じ 2 小節を 4 回くり返すと単調になる(2026-12-23 持ち主「B メロがいつも単調すぎる」)。前半は間を取る型の呼びかけ、3 回目は動きのある別の型で答え、4 回目はサビへ向けて上っていく。音域と強さも少しずつ上げる
  //   元からの乱数(r)の使い方は変えず、足した分は型と動きから作った別の乱数(r2)で決める。ほかの場面の出方を変えないため
  const r2 = shu === "B" && !moto ? ransuu((Math.imul(ugoki.reduce((a, u, i) => Math.imul(a ^ (u + 4), 16777619) + i, 2166136261) ^ MOT.B.indexOf(m), 2654435761) >>> 0) % 2147483646 + 1) : null;
  if (r2) for (let i = 0; i < 4; i++) r2();
  const B = r2 ? { ushiro: r2.pick(MOT.B.filter(x => x.slice(16) !== m.slice(16) && x.slice(16) !== m.slice(0, 16))).slice(16), kotae: r2.pick(MOT_B_KOTAE), agari: r2.pick(MOT_B_AGARI), ug: Array.from({ length: 24 }, () => r2.omomi(UGOKI)) } : null;
  let p = naka, mae = naka;
  for (let k = 0; k < 4; k++) {
    let kata = k < 3 ? m : m.slice(0, 16) + r.pick(OWARI_KATA), ug = k === 1 || k === 3 ? ugoki.map((u, i) => i >= 3 ? r.omomi(UGOKI) : u) : ugoki;
    if (B) { if (k === 1) kata = m.slice(0, 16) + B.ushiro; if (k === 2) kata = B.kotae; if (k === 3) { kata = B.kotae.slice(0, 16) + B.agari; ug = ug.map((u, i) => i >= yomuKata(B.kotae.slice(0, 16)).length ? (r2.chance(0.75) ? 1 : 2) : u); } else if (k === 2) ug = B.ug; }
    const ons = yomuKata(kata);
    ons.forEach((o, i) => { const t = k * 96 + o.s * S, d = o.n * S, c = koodo(bars, t + Math.min(d, 6)), sc = hashigo(c, "sc"), tt = hashigo(c, "t");
      if (i === 0) p = chikai(naka + (B ? [0, 2, 4, 5] : [0, 2, 0, 3])[k] + r.int(-2, 2), tt); else p = susumu(p, sc, ug[i % ug.length]);
      if (o.n >= 4 || o.s % 8 === 0) p = chikai(p, tt);
      if (B && k === 3 && o.s >= 16 && p > hi) p = susumu(mae, sc, -1);   // 上りの途中で音域の上に当たったら、1 オクターブ落とさずに折り返す
      while (p > hi) p -= 12; while (p < lo) p += 12; mae = p;
      if (k === 3 && i === ons.length - 1) p = chikai(p, tt);
      out.push({ t, d, p: [p], v: (o.s % 4 === 0 ? 0.8 : 0.7) + (o.n >= 4 ? 0.08 : 0) + (B ? [-0.06, -0.03, 0.02, 0.04 + 0.05 * o.s / 32][k] : 0) }); });
  }
  return { oto: out, moto: { m, ugoki } };
}
// ソロ: 小節ごとに型を選び、音階を上り下りする。熱が上がると 16 分の連なりが増える
const SOLO_KATA = [
  { s: "xxxxxxxxxxxxxxxx", h: 1 }, { s: "xxxxxxxxxxxxx---", h: 1 }, { s: "x-xxx-xxx-xxx-x-", h: 0.8 }, { s: "xxx-xxx-xxx-x---", h: 0.8 },
  { s: "x-x-x-x-x-x-x-x-", h: 0.5 }, { s: "..x-x-x-x-x-x---", h: 0.5 }, { s: "x--x--x-x--x--x-", h: 0.5 }, { s: ".xx-.xx-.xx-x---", h: 0.6 },
  { s: "x-------x---x-x-", h: 0.2 }, { s: "x---------------", h: 0.1 }, { s: "x-----x-x-------", h: 0.2 }, { s: "............x-x-", h: 0.15 }, { s: "..........xxxxxx", h: 0.7 }, { s: "x--x----..x-x---", h: 0.3 },
];
// 吹く楽器の息継ぎ(2026-12-13 持ち主「リリコンには息継ぎの休符が必要」)。メロディの音は消さず、2 小節を超えて鳴りつづける前に、近くのいちばん長い音を早めに切って休符を作る。場面の終わりにも一息。乱数は使わない
function ikitsugi(oto, nagasa, kagiri = 96) {
  const es = oto.map(e => ({ ...e })).sort((a, b) => a.t - b.t), kiru = (e, tsugiT) => { const aki = e.d >= 12 ? 6 : e.d >= 6 ? 3 : 0; if (!aki) return false; e.d = Math.min(e.d, tsugiT - aki - e.t); return true; };
  let h = 0;
  for (let i = 0; i < es.length - 1; i++) { const e = es[i], n = es[i + 1];
    if (n.t - (e.t + e.d) >= 3) { h = i + 1; continue; }
    if (n.t + n.d - es[h].t <= kagiri) continue;
    let k = -1; for (let j = h; j <= i; j++) if (es[j].d >= 6 && es[j + 1].t - es[h].t >= 36 && (k < 0 || es[j].d >= es[k].d)) k = j;
    if (k < 0) for (let j = i; j >= h; j--) if (es[j].d >= 6) { k = j; break; }
    if (k >= 0 && kiru(es[k], es[k + 1].t)) { h = k + 1; i = k; }
    else if (i > h && es[i].t % 48 !== 0) { es.splice(i, 1); h = i; i--; } }   // 16 分ばかりで切れる音が無いときは、1 音抜いて吸う
  const m = es[es.length - 1]; if (m && m.t + m.d > nagasa * 48 - 4) kiru(m, nagasa * 48);
  return es;
}
// ギターのソロに間を入れる(2026-12-13 持ち主「休符なしのフレーズが延々と続くのは不自然」)。音が 1 小節半〜2 小節半つづいたら半拍〜1 拍半休む。長い音の終わりも、半分ほどは早めに切って休符にする
// ハモンドのソロ(2026-12-14 持ち主「手癖を多用するようにして、ソウルフルな感じに。だらだらした感じにならないよう、ちゃんとフレーズの区切りをつけて」)。
// 音を 1 つずつ歩かせるのではなく、手癖(リック)を並べる。句は 2 小節ひと組で、後ろに 1 拍半より長い休みを必ず置く。気に入った句はすぐ繰り返す(呼びかけと答え、3 回繰り返して 4 回目で解決)
// 音階は調のブルース(短調は 1 b3 4 b5 5 b7、長調は 1 2 b3 3 5 6 b7)。伸ばす音だけ、その時の和音の音へ寄せる。前打音は半音下を 1 ティック
function orgSolo(bars, r, { nagasa, lo, hi, netsu, key, minor }) {
  const pcs = new Set((minor ? [0, 3, 5, 6, 7, 10] : [0, 2, 3, 4, 7, 9, 10]).map(x => mod(key + x, 12))), lad = []; for (let p = lo; p <= hi; p++) if (pcs.has(p % 12)) lad.push(p);
  const st = (p, k) => susumu(p, lad, k), wa = (t, p) => chikai(p, hashigo(koodo(bars, t), "t").filter(x => x >= lo && x <= hi)), zen = nagasa * 48, out = [];
  const oku = (t, d, ps, v, mae = false) => { if (t < 0 || t >= zen) return; if (mae && d >= 3) { out.push({ t, d: 1, p: [ps[0] - 1], v: v * 0.8 }); out.push({ t: t + 1, d: d - 1, p: ps, v }); } else out.push({ t, d, p: ps, v }); };
  const naka = (p) => Math.max(lo + 5, Math.min(hi - 5, p));
  // 手癖。どれも (始まり, 出発の音, 熱, 変化) を受けて、最後の音を返す。長さは 1 小節半まで
  const TEGUSE = {
    // 駆け下りて(駆け上がって)和音の音に着地して伸ばす
    hashiri: (t, p, ne, kae) => { const n = kae ? 5 : 7, muki = p > (lo + hi) / 2 ? -1 : 1; p = naka(p - muki * 4); let tt = t + 3;
      for (let i = 0; i < n; i++) { oku(tt, 3, [p], 0.7 + (i === 0 ? 0.15 : 0), i === 0); p = st(p, i === n - 3 ? -muki : muki); tt += 3; }
      p = wa(tt, p); oku(tt, 18, [p], 0.9, true); return p; },
    // 同じ音を叩きつづける。上に主音を重ねた 2 音で、アクセントに前打音
    renda: (t, p, ne, kae) => { const ue = wa(t, naka(p + 5)), kata = kae ? "x.xx.xx.x.x-" : "xx.x.xx.x.xx.x--", top = chikai(ue + 5, lad);
      [...kata].forEach((ch, i) => { if (ch === "x") { let n = 1; while (kata[i + n] === "-") n++; oku(t + i * 3, n * 3 - (n > 1 ? 0 : 1), i % 4 === 0 ? [ue, top] : [ue], i % 4 === 0 ? 0.92 : 0.72, i % 8 === 0); } });
      const o = t + kata.length * 3; oku(o, 3, [st(ue, -1)], 0.75); oku(o + 3, 9, [wa(o + 3, st(ue, -2))], 0.85); return st(ue, -2); },
    // 3 度の重音を平行に動かす。裏拍から入って最後を伸ばす
    juuon: (t, p, ne, kae) => { p = naka(p); const ugoki = kae ? [0, 1, 0, -1, -2] : [0, -1, 0, 1, 2, 1], toki = [3, 9, 15, 21, 30, 36]; let q = p;
      ugoki.forEach((u, i) => { q = st(p, u); const saigo = i === ugoki.length - 1; oku(t + toki[i], saigo ? 15 : toki[i + 1] - toki[i] - 1, [q, st(q, 2)], saigo ? 0.9 : 0.78, i === 0 || saigo); }); return q; },
    // 2 つの音を細かく震わせて(トリル)から、こぼれ落ちる
    furue: (t, p, ne, kae) => { p = wa(t, naka(p + 3)); const ue = st(p, 1), n = kae ? 12 : 16; for (let i = 0; i < n; i++) oku(t + i * 1.5, 1.5, [i % 2 ? ue : p], 0.7 + 0.2 * i / n);
      let tt = t + n * 1.5, q = p; for (let i = 0; i < 3; i++) { q = st(q, -1); oku(tt, 3, [q], 0.78); tt += 3; } q = wa(tt, q); oku(tt, 12, [q], 0.88, true); return q; },
    // 手のひらで滑り上がって高い音を長く伸ばし、短く締める
    suberi: (t, p, ne, kae) => { const mato = wa(t + 6, naka(p + 9)), sc = hashigo(koodo(bars, t), "sc"); let q = susumu(mato, sc, -6);
      for (let i = 0; i < 6; i++) { oku(t + i, 1, [q], 0.55 + i * 0.05); q = susumu(q, sc, 1); }
      oku(t + 6, kae ? 30 : 42, [mato, chikai(mato + 5, lad)], 0.95); const o = t + (kae ? 36 : 48); oku(o, 3, [st(mato, -1)], 0.75); oku(o + 3, 3, [st(mato, -2)], 0.75); const e = wa(o + 6, st(mato, -3)); oku(o + 6, 12, [e], 0.85, true); return e; },
    // 3 連符の 3 音の形を、1 段ずつ下げながら繰り返す
    sanren: (t, p, ne, kae) => { p = naka(p + 4); const kai = kae ? 3 : 4; let tt = t, q = p;
      for (let k = 0; k < kai; k++) { q = st(p, -k); for (const u of [0, 1, -1]) { oku(tt, 4, [st(q, u)], u === 0 ? 0.85 : 0.7); tt += 4; } }
      q = wa(tt, st(q, -1)); oku(tt, 12, [q], 0.9, true); return q; },
    // 短い呼びかけ。休んで、同じ形で答える
    yobikake: (t, p, ne, kae) => { p = naka(p); const katachi = [0, 1, 2, 1], f = (tt, moto, owari) => { katachi.forEach((u, i) => oku(tt + i * 3, i === 3 ? 6 : 3, [st(moto, u)], i === 2 ? 0.9 : 0.74, i === 0)); if (owari) { const e = wa(tt + 18, st(moto, -1)); oku(tt + 18, 12, [e], 0.86, true); return e; } return st(moto, 1); };
      f(t + 3, p, false); return f(t + 3 + 30, st(p, kae ? 1 : -1), true); },
  };
  const erabu = (ne) => r.omomi([["yobikake", 3 - ne * 2], ["hashiri", 2], ["juuon", 2], ["sanren", 0.6 + ne * 1.6], ["renda", 0.4 + ne * 2.4], ["furue", 0.3 + ne * 1.8], ["suberi", 0.3 + ne * 1.8]]);
  let p = Math.round((lo + hi) / 2) + 2, mae = null;
  for (let t0 = 0; t0 < zen; t0 += 96) {
    const nokori = zen - t0, ne = netsu(Math.floor(t0 / 48));
    if (nokori >= 192 && r.chance(0.3)) {         // 短い句を 3 回繰り返し、4 小節目で解決する
      const moto = wa(t0, naka(p)), kata = r.pick([[[0, 3, 0], [3, 3, 1], [6, 6, 2], [12, 3, 1], [15, 9, 0]], [[3, 3, 2], [6, 3, 1], [9, 6, 0], [18, 3, 1], [21, 9, 2]], [[0, 6, 0], [6, 3, 2], [9, 3, 1], [12, 12, 0]]]);
      for (let k = 0; k < 3; k++) kata.forEach(([tt, d, u], i) => oku(t0 + k * 48 + tt, d, i === 0 ? [st(moto, u), st(moto, u + 3)] : [st(moto, u)], i === 0 ? 0.9 : 0.75, i === 0));
      p = TEGUSE.hashiri(t0 + 144, st(moto, 2), ne, true); t0 += 96; mae = null; continue; }
    if (nokori < 96) { const e = wa(t0 + 6, naka(p)); oku(t0 + 3, 3, [st(e, -1)], 0.8, true); oku(t0 + 6, Math.min(24, nokori - 12), [e, chikai(e + 5, lad)], 0.92); break; }   // 半端な 1 小節は、伸ばす音ひとつで締める
    const na = mae && r.chance(0.4) ? mae : erabu(ne), kae = na === mae;      // 同じ手癖をすぐ繰り返すときは、形を少し変える
    p = TEGUSE[na](t0, p, ne, kae); mae = kae ? null : na;
    if (p > hi - 7) p -= 7; if (p < lo + 7) p += 7; }
  out.sort((a, b) => a.t - b.t);
  for (let i = 0; i < out.length; i++) { const tsugi = out[i + 1]; if (tsugi && out[i].t + out[i].d > tsugi.t) out[i].d = tsugi.t - out[i].t; if (out[i].t + out[i].d > zen) out[i].d = zen - out[i].t; }
  return out.filter(e => e.d > 0 && e.p.every(x => x >= lo - 2 && x <= hi + 7));
}
function maIreru(oto, r) {
  const out = []; let hajime = null, owari = -99, kagiri = r.int(66, 114), yasumuMade = -1;
  for (const e of oto) {
    if (e.t < yasumuMade) continue;
    if (e.t - owari > 2) { hajime = e.t; kagiri = r.int(66, 114); }
    if (e.t - hajime >= kagiri && e.t % 48 !== 0) { yasumuMade = e.t + r.pick([6, 6, 9, 12, 18]); const m = out[out.length - 1]; if (m && m.d >= 3 && m.d < 9) m.d = Math.max(m.d, 5); hajime = null; owari = -99; continue; }
    const f = { ...e }; if (f.d >= 9 && r.chance(0.5)) f.d -= f.d >= 18 ? r.pick([6, 9, 12]) : r.pick([3, 6]);
    out.push(f); owari = e.t + e.d; if (hajime === null) hajime = e.t; }
  return out;
}
// ギターのソロにたまに入れる分散和音(2026-12-13 持ち主): 和音の音を 16 分で駆け上がり、折り返して下りる 1 小節。弦をまたぐので 1 音ずつ弾く(pick)
const BUNSAN_KATA = ["xxxxxxxxxxxxx---", "xxxxxxxxxxxx----", "xxxxxxxxx-------", "..xxxxxxxxxxx---"];
function bunsan(oto, bars, r, { nagasa, lo, hi }) {
  const kouho = []; for (let b = 1; b < nagasa - 1; b++) kouho.push(b); if (!kouho.length || !r.chance(0.4)) return oto;
  const b0 = r.pick(kouho), t0 = b0 * 48, mae = oto.filter(e => e.t < t0 - 3), ato = oto.filter(e => e.t >= t0 + 48), out = [], ons = yomuKata(r.pick(BUNSAN_KATA));
  for (const e of mae) if (e.t + e.d > t0 - 3) e.d = Math.max(Math.min(e.d, 2), t0 - 3 - e.t);
  const noboru = r.chance(0.7), yama = Math.ceil(ons.length * (0.5 + r() * 0.2)); let p = noboru ? lo + r.int(0, 4) : hi - r.int(0, 4);
  ons.forEach((o, i) => { const t = t0 + o.s * S, wa = hashigo(koodo(bars, t), "t"), dir = (i < yama) === noboru ? 1 : -1;
    p = i === 0 ? chikai(p, wa) : susumu(p, wa, dir); if (p > hi) p = susumu(p, wa, -2); if (p < lo) p = susumu(p, wa, 2);
    out.push({ t, d: o.n * S - (i === ons.length - 1 && o.n >= 3 ? 3 : 0), p: [p], v: (o.s % 4 === 0 ? 0.86 : 0.7) + (i === yama - 1 ? 0.1 : 0), pick: true, bs: true }); });
  return [...mae, ...out, ...ato];
}
// ギターのソロの途中に入れる重音: 隣り合う 2 本の弦で 3 度か 5 度を重ねて 1 小節(2026-12-13 持ち主)。p[0] が上の音
const NIJUU_KATA = ["x-xx-x-xx-x-x---", "x--x--x-x--x--x-", "x-x-xx-x-xx-x---", "xx-x-xx-x-x-x---"];
function nijuu(oto, bars, r, { nagasa, lo, hi }) {
  const kouho = []; for (let b = 2; b < nagasa - 1; b++) if (!oto.some(e => e.bs && Math.floor(e.t / 48) === b)) kouho.push(b); if (!kouho.length || !r.chance(0.85)) return oto;
  const b0 = r.pick(kouho), t0 = b0 * 48, mae = oto.filter(e => e.t < t0 - 3), ato = oto.filter(e => e.t >= t0 + 48), out = [];
  for (const e of mae) if (e.t + e.d > t0 - 3) e.d = Math.max(Math.min(e.d, 2), t0 - 3 - e.t);   // 重音の前で一息おく
  let p = mae.length ? mae[mae.length - 1].p[0] : Math.round((lo + hi) / 2), dir = r.chance(0.5) ? 1 : -1;
  for (const o of yomuKata(r.pick(NIJUU_KATA))) { const t = t0 + o.s * S, sc = hashigo(koodo(bars, t), "sc");
    p = susumu(p, sc, out.length ? dir : 0); if (p > hi - 2) { dir = -1; p = susumu(p, sc, -2); } if (p < lo + 9) { dir = 1; p = susumu(p, sc, 2); } if (r.chance(0.2)) dir = -dir;
    out.push({ t, d: o.n * S, p: [p, sc.includes(p - 7) && r.chance(0.4) ? p - 7 : susumu(p, sc, -2)], v: o.s % 4 === 0 ? 0.9 : 0.78 }); }
  if (out.length && out[out.length - 1].d >= 6) out[out.length - 1].d -= 3;   // 重音の後ろでも一息おく
  return [...mae, ...out, ...ato];
}
// 三連符で緩急をつける(2026-12-14 持ち主)。1 小節のうち 1 か所を、1 拍の三連(4 tick × 3)、2 拍の三連(8 tick × 3)、熱いときは 1 拍の六連(2 tick × 6)に置き換える。
// 置き換えるのは音が鳴っている拍だけ(休符は埋めない)
function sanren(ons, r, ne) {
  if (!r.chance(0.3)) return ons;
  const shu = ne > 0.7 && r.chance(0.3) ? "roku" : r.chance(0.25) ? "ni" : "san", haba = shu === "ni" ? 24 : 12, a = shu === "ni" ? r.pick([0, 24]) : r.pick([0, 12, 24, 36]) , b = a + haba;
  if (!ons.some(o => o.tk >= a && o.tk < b)) return ons;
  const d = shu === "roku" ? 2 : shu === "ni" ? 8 : 4, out = ons.filter(o => o.tk < a || o.tk >= b).map(o => o.tk < a && o.tk + o.d > a ? { ...o, d: a - o.tk } : o);
  for (let t = a; t < b; t += d) out.push({ tk: t, d, san: true });
  return out.sort((x, y) => x.tk - y.tk);
}
function solo(bars, r, { nagasa, lo, hi, netsu, p0 }) {
  const out = []; let p = p0 ?? Math.round((lo + hi) / 2), dir = 1, owari = -99, nami = 0, mmuki = 0;
  // 足した分(跳躍と折り返し)は別の乱数で決める。元からの乱数(r)の使い方を変えず、ほかの場面の出方を変えないため
  const r2 = ransuu((Math.imul([...Array(nagasa)].reduce((a, _, b) => Math.imul(a ^ koodo(bars, b * 48).root * 31 + b, 16777619), 2166136261 ^ (p ?? 0) * 7 + nagasa), 2654435761) >>> 0) % 2147483646 + 1); for (let i = 0; i < 4; i++) r2();
  for (let b = 0; b < nagasa; b++) {
    const ne = netsu(b), cell = r.omomi(SOLO_KATA.map(c => [c, Math.max(0.05, 1 - Math.abs(c.h - ne) * 1.6)])), ons = sanren(yomuKata(cell.s).map(o => ({ tk: o.s * S, d: o.n * S })), r, ne);
    const shu = r.omomi([["sc", 3], ["pn", 3], ["t", 1.5], ["seq", ne > 0.5 ? 2 : 0.5]]);
    ons.forEach((o, i) => { const t = b * 48 + o.tk, d = o.d, c = koodo(bars, t + Math.min(d, 6)), tt = hashigo(c, "t"), lad = hashigo(c, shu === "seq" ? "sc" : shu);
      if (t - owari >= 12) p = chikai(p + r.int(-5, 5), tt);
      else { const mp = p;
        if (shu !== "seq" && nami >= 3 && r2.chance(NERAI.soloOri)) dir = -dir;   // 同じ向きに 4 音つづいたら、折り返しやすくする
        p = susumu(p, lad, shu === "seq" ? (i % 4 === 0 ? -2 * dir : dir) : (r.chance(0.82) ? dir : -dir) * (shu === "t" || r.chance(0.85) ? 1 : 2));
        // 跳躍: 和音の音へ 5 度前後(たまに 1 オクターブ近く)跳ぶ。跳んだあとは逆向きに順に戻る(跳んだ隙間を埋める)
        if (shu !== "seq" && d < 12 && r2.chance(NERAI.soloTobi)) { const muki = r2.chance(0.6) ? -dir : dir, q = susumu(mp, tt, muki * (r2.chance(0.25) ? 3 : 2)); if (q < hi && q > lo) { p = q; dir = -muki; nami = 0; } }
        const m = Math.sign(p - mp); nami = m !== 0 && m === mmuki ? nami + 1 : 1; mmuki = m; }
      if (p >= hi) { dir = -1; p = susumu(p, lad, -2); } if (p <= lo) { dir = 1; p = susumu(p, lad, 2); }
      if (d >= 12) p = chikai(p, tt);
      if (r.chance(0.1)) dir = -dir;
      out.push({ t, d, p: [p], v: (o.tk % 12 === 0 ? 0.82 : 0.66) + ne * 0.12 }); owari = t + d; });
  }
  return out;
}
// 3 度下のハモり(和音の音階で 2 つ下)
const hamoru = (oto, bars) => oto.map(e => ({ ...e, p: [susumu(e.p[0], hashigo(koodo(bars, e.t + Math.min(e.d, 6)), "sc"), -2)], v: e.v * 0.85 }));
// 楽器ごとの歌い方。lyr / syn = 息でつなぐ(前の音から滑る)、長い音を揺らす。gtr = 句の頭の滑り込み、長い音は下から持ち上げて揺らす
// ギターの決まり(持ち主の耳): 滑り込みの間は音量を抑える(通り過ぎるフレットの音を小さく)。揺らすのは長い音だけで、鳴り始めからは揺らさない。
// walzer は揺れを途中から始められないので、長い音を 2 つに分ける: 前半は揺れなし、後半は同じ録音の途中から鳴らして(弾き直しに聞こえない)揺らす
// 強弱(持ち主の耳: 強弱がついていない)。句ごとに山を作る: いちばん高い音へ向かって強く、句の頭と拍の頭と長い音は強く、裏の細かい音と句の尻は弱く、ときどき抜いた音。0.3〜1.0
function kyoujaku(oto, r) {
  let ku = [], mae = null;
  const shimeru = () => { if (!ku.length) return; const ps = ku.map(e => e.p[0]), lo = Math.min(...ps), hi = Math.max(...ps), n = ku.length, yama = ps.indexOf(hi);
    ku.forEach((e, i) => { let v = 0.5 + 0.22 * (hi > lo ? (e.p[0] - lo) / (hi - lo) : 0.5) + 0.16 * (n > 1 ? 1 - Math.abs(i - yama) / n : 1);
      if (i === 0) v += 0.1; if (mod(e.t, 12) === 0) v += 0.08; else if (mod(e.t, 6) !== 0) v -= 0.08; if (e.d >= 12) v += 0.1; if (i === n - 1 && e.d < 9 && n > 2) v -= 0.08;
      if (e.d <= 3 && i > 0 && i < n - 1 && r.chance(0.2)) v -= 0.2;
      e.v = Math.max(0.3, Math.min(1, v + (r() - 0.5) * 0.06)); }); ku = []; };
  for (const e of oto) { if (mae && e.t - (mae.t + mae.d) > 3) shimeru(); ku.push(e); mae = e; } shimeru();
}
// ギターの奏法。2026-12-13 に持ち主が ChatGPT から貰った助言(音源を聴かせた上での指摘)に合わせた。いちばん大事なのはレガート:
//   句の頭だけはっきり弾く(立ち上がり 6 ms、ピックの雑音あり)。つながった音はハンマリングとプリングが主体で、弾き直さない(立ち上がり 2 ms、雑音なし、前の音程から 12 ms で移る、弱め)。
//   速い所ほどレガートが増える。全部の音にポルタメントは掛けない。揺らすのは長い音に入ってから。スライドとチョーキングは残すが、弾いた音だけ
// ギターソロの句の終わりを、ロングトーンにする(2026-12-13 持ち主「最後はビブラートを伴うロングトーン」)。
// 後ろの休符へ伸ばし(休符は 6 tick 残す)、足りなければ手前の音を 2 つまで飲み込む。分散和音と重音の小節は触らない
function shimeru(oto, kagiri, hoshii = 15) {
  oto.sort((a, b) => a.t - b.t); const kesu = new Set();
  for (let i = 0; i < oto.length; i++) { const e = oto[i], tsugi = oto[i + 1]; if (e.pick || e.bs || e.p.length > 1) continue;
    const ma = tsugi ? tsugi.t - (e.t + e.d) : Math.max(0, kagiri - (e.t + e.d)) + 6; if (ma < 3) continue;
    if (e.d < hoshii) e.d += Math.max(0, Math.min(hoshii - e.d, ma - 6));
    for (let k = 1; k <= 2 && e.d < 12; k++) { const m = oto[i - k]; if (!m || kesu.has(m) || m.pick || m.bs || m.p.length > 1 || e.t - (m.t + m.d) > 1) break;
      const m2 = oto[i - k - 1]; if (!m2 || m.t - (m2.t + m2.d) >= 3) break;   // 句の頭の音は残す
      kesu.add(m); e.d += e.t - m.t; e.t = m.t; } }
  return oto.filter(e => !kesu.has(e));
}
// ギターソロの句が小節の頭から始まるとき、前の小節から食って入る(2026-12-14 持ち主「小節頭でタンタタタンが続くのはカッコ悪い」)。
// 頭の音を 16 分か 8 分だけ前へ出し、小節をまたいで伸ばす(またいだ先は弾き直さない続きの音)。返す kui は食った位置で、ドラムとベースをそこへ合わせるのに使う
function kuu(oto, r, nagasa) {
  oto.sort((a, b) => a.t - b.t); const kui = [], out = [];
  for (const e of oto) { const m = out[out.length - 1], ma = m ? e.t - (m.t + m.d) : 99;
    if (e.t >= 48 && e.t < nagasa * 48 && e.t % 48 === 0 && ma >= 3 && !e.pick && !e.bs && r.chance(0.7)) {
      const k = ma >= 6 && r.chance(0.35) ? 6 : 3;
      out.push({ ...e, t: e.t - k, d: k, kui: true, miseD: k + e.d }, { ...e, tsuzuki: true }); kui.push({ t: e.t - k, k }); }
    else out.push(e); }
  return { oto: out, kui };
}
// ギターの指使い(2026-12-14 持ち主「指が届く範囲での移動を心がける。自然な人間的な動きになる」)。
// 人差し指の位置(ichi)から 4 フレット先までを手の届く範囲とし、届く弦があればそこで弾く。届かないときだけ、いちばん少ない移動で手を動かす。
// 旋律は高い側の 4 本を優先。音ごとに f = [[弦(0 = 6 弦), フレット], ...] を付け、舞台の指板がそれを使う。jou.ichi は場面をまたいで引き継ぐ
const GEN = [40, 45, 50, 55, 59, 64], FRET = 22;
function yubizukai(es, jou) {
  es.sort((a, b) => a.t - b.t); let ichi = jou.ichi ?? 7, mae = null, owari = -99;
  const todoku = (n, i0) => Math.max(n - 4, Math.min(n, i0));   // n フレットを押さえるための、いちばん近い手の位置
  for (const e of es) { if (typeof e.p === "string") continue;
    if (e.tsuzuki && mae && mae.f && mae.p.join() === e.p.join()) { e.f = mae.f; owari = e.t + e.d; mae = e; continue; }
    const yasumi = e.t - owari >= 12; let yoi = null;
    if (e.p.length === 1) { for (let i = 0; i < 6; i++) { const n = e.p[0] - GEN[i]; if (n < 0 || n > FRET) continue;
        const saki = n === 0 ? ichi : todoku(n, ichi), c = Math.abs(saki - ichi) * (yasumi ? 0.6 : 2) + (i < 2 ? 5 : i === 2 ? 1.5 : 0) + (n > 15 && i < 3 ? 5 : 0) + (mae?.f ? Math.abs(i - mae.f[0][0]) * 0.3 : 0) + (n === 0 ? (ichi <= 4 ? 2 : 60) : 0);
        if (!yoi || c < yoi.c) yoi = { c, saki, f: [[i, n]] }; } }
    else { const [hi, lo] = [Math.max(...e.p), Math.min(...e.p)];   // 重音は隣り合う 2 本で
      for (let i = 0; i < 5; i++) { const n0 = lo - GEN[i], n1 = hi - GEN[i + 1]; if (n0 < 1 || n0 > FRET || n1 < 1 || n1 > FRET || Math.abs(n0 - n1) > 3) continue;
        const saki = Math.max(Math.max(n0, n1) - 4, Math.min(Math.min(n0, n1), ichi)), c = Math.abs(saki - ichi) * (yasumi ? 0.6 : 2) + (i < 1 ? 5 : i === 1 ? 2 : 0) + (Math.max(n0, n1) > 15 && i < 2 ? 5 : 0);
        if (!yoi || c < yoi.c) yoi = { c, saki, f: [[i, n0], [i + 1, n1]] }; } }
    if (yoi) { e.f = yoi.f; ichi = yoi.saki; } owari = e.t + e.d; mae = e; }
  jou.ichi = ichi;
}
// 食った所へドラムとベースを合わせる: ベースは次の小節の頭の音を前へ出して伸ばし、バスドラムは頭の代わりに食った位置で踏む
function kuiAwaseru(tr, kui) {
  for (const { t, k } of kui) { const T = t + k, atama = tr.bass.find(e => e.t === T); if (!atama) continue;
    tr.bass = tr.bass.filter(e => e === atama || e.t < t || e.t >= T); for (const e of tr.bass) if (e !== atama && e.t < t && e.t + e.d > t) e.d = t - e.t;
    atama.t = t; atama.d += k; atama.v = Math.max(atama.v, 0.9);
    tr.kick = tr.kick.filter(e => e.t < t || e.t > T); tr.kick.push({ t, d: S, p: "kick", v: 0.9 });
    tr.crash = tr.crash.map(e => e.t === T ? { ...e, t } : e); }
}
// 録音のギターは、音を鳴らすたびにピッキングの頭が入る。1 つの音を 2 つに分けて書いている所(食って入った音の続き、ロングトーンのビブラートの部分)は、
// 続きを録音の途中から鳴らし(begin)、前の音の消え際と 30 ms 重ねてつなぐ(2026-12-14 持ち主「ロングトーンのときに再トリガーされている」)。録音の長さはソロの音域でおよそ 0.95 秒(ジャズギター。その先はループ)
const TSUGI_AT = 0.03; let ROKUON = 0.95; export const setRokuon = (x) => { ROKUON = x; };   // 試し用: 録音の長さ(秒)
// 録音のギターは、鳴らしてから音量が半分に届くまで 11〜29 ms かかる(B3 から E6 まで 7 音で測った、2026-12-14)。句の頭のピッキングが遅れて聞こえるので、そのぶん早く鳴らす(持ち主「ソロの弾き始めが遅れ気味、そのあとは良くなる」)
// ↑ は 32 番(オーバードライブの録音)での話。今のジャズギターの録音は 1 ms で立ち上がる(測った)ので、早めない
const GTR_OKURE = 0;
const CHO_VB = 0.6;   // 長い音をチョーキングで入る割合
function kazaru(oto, dare, r, tick = 0.04, soloDa = false) {
  const tochuu = (n) => Math.round(Math.min(0.45, n * tick / ROKUON) * 1000) / 1000;   // n ティックぶん進んだ所(録音の長さに対する割合)
  let mae = null; const tsuika = []; oto.sort((a, b) => a.t - b.t); kyoujaku(oto, r);
  for (let ei = 0; ei < oto.length; ei++) { const e = oto[ei], tsugi = oto[ei + 1], tsunagi = mae && e.t - (mae.t + mae.d) <= 1, nagai = e.d >= 9;
    const owari = !tsugi || tsugi.t - (e.t + e.d) >= 3;   // 句の最後の音
    if (dare === "gtr") { const sa = tsunagi ? mae.p[0] - e.p[0] : 0; let choking = false; e.rl = 0.12; e.sl = 0; e.sd = 0.012; e.at = 0.006; e.vb = 0; e.le = 0.9;
      const juuon = e.p.length > 1, atama = !mae || e.t - (mae.t + mae.d) >= 3;
      // ソロの句の入りは、数フレット下から滑り上がる(2026-12-13 持ち主「ギターっぽさが出る」)。着く時刻が拍に合うよう、滑る分だけ早く弾き始める
      if (e.tsuzuki) { e.at = TSUGI_AT; e.le = 0; e.v = mae ? mae.v : e.v; e.bg = tochuu(mae ? mae.d : 3); }   // 食って入った音の続き: 弾き直さない
      else if (soloDa && atama && e.d >= 3 && r.chance(0.75)) { e.sl = -r.pick([3, 4, 5]); if (mod(e.t, 48) !== 0) { e.sd = 0.07; e.n = -0.06; } else { e.sl = -3; e.sd = 0.035; } }
      // 句の頭だけピッキングし、途中は左手の運指(ハンマリング、プリング、スライド)でつなぐ(2026-12-13 持ち主)。同じ音の弾き直しと、7 フレットを超える跳躍は左手では届かないので弾く
      // ビブラートを掛けられる長い音は、チョーキングで入ってから揺らすことを増やす(2026-12-27 持ち主「あまりチョーキングビブラートをしていないみたい」)。左手でつなぐより先に決める
      else if (e.d >= (owari ? 12 : 18) && !juuon && e.p[0] >= 67 && r.chance(CHO_VB)) { choking = true; e.sl = r.chance(0.6) ? -2 : -1; e.sd = 0.06 + r() * 0.06; }
      else if (nagai && !owari && r.chance(0.3)) { choking = true; e.sl = r.chance(0.6) ? -2 : -1; e.sd = 0.06 + r() * 0.06; }
      else if (!juuon && !e.pick && sa !== 0 && Math.abs(sa) <= 7) { e.at = 0.002; e.le = 0; e.sl = sa; e.v *= 0.75; e.hidari = true; }
      else if (nagai && r.chance(0.5)) { choking = true; e.sl = r.chance(0.6) ? -2 : -1; e.sd = 0.06 + r() * 0.06; }
      else if (!tsunagi && e.d > 3 && r.chance(0.3)) { e.sl = r.chance(0.5) ? -2 : -3; if (mod(e.t, 48) !== 0) { e.sd = 0.05; e.n = -0.045; } else e.sd = 0.03; }
      if (e.kui) e.rl = TSUGI_AT;
      if (!e.tsuzuki && e.le > 0) e.n = (e.n || 0) - GTR_OKURE;   // ピッキングした音は、録音の立ち上がりの遅れぶん早く鳴らす
      e.pg = Math.round((1 - NERAI.gtrPg + NERAI.gtrPg * e.v) * (juuon ? 0.72 : 1) * 100) / 100;   // 重音は 2 本ぶん鳴るので、そのぶん下げる
      let okure = Math.max(owari ? 6 : 9, Math.round(e.d * 0.4)); const nokori = 48 - (((e.t % 48) + 48) % 48); if (okure > nokori) okure = nokori;
      // 句の最後のロングトーンは、1 拍あればビブラートを掛ける(2026-12-13 持ち主)。句の途中は 1 拍半から
      if (e.d >= (owari ? 12 : 18) && !juuon && okure >= 6 && e.d - okure >= 6 && e.p[0] >= 67) {   // 低い音域(G4 より下)ではビブラートを掛けない(2026-12-13 持ち主) // トレモロアームを使わないギターのビブラートは、弦を押し上げるので音程は上にしか振れない(2026-12-13 持ち主)。揺れの中心を揺れ幅ぶん上げて、元の音程から上だけを往復させる(pa)
        tsuika.push({ ...e, t: e.t + okure, d: e.d - okure, sl: 0, sd: 0.09, pa: 1, n: 0, at: TSUGI_AT, bg: tochuu(okure), le: 0, vb: ((choking ? 0.4 : 0.3) + r() * 0.15) * NERAI.gtrVbBai, vr: soloDa ? NERAI.gtrVr : 0, tsuzuki: true, kui: false }); e.miseD = e.d; e.d = okure; e.rl = TSUGI_AT; } }
    else { e.at = tsunagi ? (dare === "syn" ? 0.004 : 0.012) : (dare === "syn" ? 0.008 : 0.035); e.rl = 0.08; e.sd = 0.05;
      // リリコンは吹く楽器で、音程は鍵で決まる。音から音へは滑らせない(滑らせるとシンセのソロと区別がつかない、2026-12-13 持ち主の耳)。句の頭だけ、ときどき唇で浅くしゃくる。滑ってつなぐのはシンセだけ
      e.sl = dare === "lyr" ? 0 : tsunagi ? Math.max(-5, Math.min(5, mae.p[0] - e.p[0])) : r.chance(0.3) ? -1 : 0; if (dare === "lyr") e.sd = 0.04; e.vb = nagai ? 0.15 + r() * 0.1 : 0; e.le = Math.round((0.1 + 1.5 * Math.min(1, e.v)) * 10) / 10; if (dare === "lyr" && e.d >= 12 && !tsunagi) e.at = 0.06;
      // リリコンのしゃくり上げ(2026-12-14 持ち主「管楽器っぽさが出る」)。句の頭と、句の中の長い音を、半音か全音下から息と一緒に持ち上げる。音から音へ滑ってつなぐのとは別(それはシンセだけ)
      if (dare === "lyr") { const atama = !tsunagi && e.d >= 4, naka = tsunagi && nagai;
        if ((atama && r.chance(0.6)) || (naka && r.chance(0.35))) { e.sl = atama && e.d >= 6 && r.chance(0.35) ? -2 : -1; e.sd = Math.min(0.12, 0.05 + e.d * 0.004) * (e.sl === -2 ? 1.25 : 1); e.at = Math.max(e.at, 0.04); e.shakuri = true; }
        // 休符のあと拍の裏から入る音は、舌で突いてはっきり出す(しゃくらない、立ち上がりも速く)。柔らかく出すと、音の出る時刻は合っていても遅れて聞こえ、そのあとのリズムまで悪く聞こえた(2026-12-14 持ち主の耳。測ると時刻のずれは平均 5 ms 以内で、違うのは立ち上がりだけだった)
        if (!tsunagi && mod(e.t, 12) !== 0) { e.at = 0.012; e.sl = 0; e.shakuri = false; e.v = Math.min(1, e.v + 0.08); }
        else if (!tsunagi && e.at >= 0.03) e.n = (e.n || 0) - e.at * 0.5; } }   // 拍の上から柔らかく出す音は、立ち上がりの半分だけ早く吹き始める
    mae = e; }
  return [...oto, ...tsuika].sort((a, b) => a.t - b.t);
}

// ---- 曲を作る ----
export function tsukuruKyoku(r, mae, hensei = null, fuu = null) {
  let f; do { f = KATA[fuu] ? fuu : r.pick(Object.keys(KATA)); } while (!KATA[fuu] && mae && mae.fuu === f && r.chance(0.8));
  const K = KATA[f], mode = r.omomi(K.mode), key = r.pick(mode === "major" ? [0, 2, 4, 5, 7, 9, 10] : [9, 4, 2, 7, 0, 11]), tempo = Math.round(r.int(K.tempo[0], K.tempo[1]) / 2) * 2, lead = r.omomi(K.lead);
  const bu = Object.fromEntries("IABCSE".split("").map(n => [n, yomu(r.pick(SHINKOU[mode][n]), key)]));
  const shousetsu = [], buNa = [], moto = {};
  for (const n of "IABCSE") { moto[n] = shousetsu.length; for (const b of bu[n]) { shousetsu.push(b); buNa.push(n); } }
  const hani = lead === "gtr" ? [62, 86] : [65, 89], naka = lead === "gtr" ? 72 : 75;
  const A = utau(bu.A, r, { shu: "A", lo: hani[0], hi: hani[1], naka }), A2 = utau(bu.A, r, { shu: "A", lo: hani[0], hi: hani[1], naka, moto: A.moto });
  const B = utau(bu.B, r, { shu: "B", lo: hani[0], hi: hani[1], naka: naka - 2 }), C = utau(bu.C, r, { shu: "C", lo: hani[0] + 2, hi: hani[1], naka: naka + 5 });
  const bassKata = [r.pick(K.bass), r.pick(K.bass)], kime = [r.pick(KIME), r.pick(KIME)];
  return { fuu: f, kata: { na: K.na }, K, mode, key, tempo, lead, bu, shousetsu, buNa, moto, nagasa: shousetsu.length, tema: { A: A.oto, A2: A2.oto, B: B.oto, C: C.oto }, bassKata, kime,
    cutKata: [r.pick(K.cut), r.pick(K.cut)], epKata: [r.pick(K.ep), r.pick(K.ep)], hensei: K.hammond ? "fusionH" : lead === "lyr" ? "fusionL" : "fusionG", henseiNa: `${K.hammond && lead === "syn" ? "ハモンド" : DARE_NA[lead]}が主役`, dai: `${r.pick(NA_A)} ${r.pick(NA_B)}`, chou: ONMEI[key] + (mode === "minor" ? " minor" : " major"), swing: 2 / 3 };
}
// 曲の進み方: イントロ → A A B サビ → ソロ 2 人 → B サビ サビ(ハモり) → エンディング
export function shinkou(kyoku, r) {
  const y = (o) => ({ moto: kyoku.moto[o.bu], nagasa: kyoku.bu[o.bu].length, ...o, ...(o.dare === "syn" && kyoku.K.hammond ? { dareNa: "ハモンド" } : {}) }), L = kyoku.lead;
  const hoka = L === "gtr" ? "syn" : L === "syn" ? "gtr" : r.chance(0.6) ? "gtr" : "syn";
  return [y({ shu: "intro", bu: "I", netsu: 0.4 }), y({ shu: "tema", bu: "A", netsu: 0.45 }), y({ shu: "tema", bu: "A", niban: true, netsu: 0.5 }), y({ shu: "tema", bu: "B", netsu: 0.5 }), y({ shu: "tema", bu: "C", netsu: 0.7, kime: true }),
    y({ shu: "solo", bu: "S", dare: hoka, netsu: 0.5, kai: 0, zen: 2 }), y({ shu: "solo", bu: "S", dare: hoka, netsu: 0.75, kai: 1, zen: 2, kime: true }),
    y({ shu: "solo", bu: "S", dare: L, netsu: 0.6, kai: 0, zen: 2 }), y({ shu: "solo", bu: "S", dare: L, netsu: 0.9, kai: 1, zen: 2, kime: true }),
    y({ shu: "tema", bu: "B", netsu: 0.55 }), y({ shu: "tema", bu: "C", netsu: 0.75 }), y({ shu: "tema", bu: "C", netsu: 0.9, hamo: true, kime: true }), y({ shu: "ending", bu: "E", netsu: 0.8 })];
}

// ---- リズム隊 ----
const hikui = (root) => 28 + mod(root - 4, 12);   // ベースの根音: E1 から Eb2
function bassBar(cell, cs, tsugi, t0, r) {
  if (cs.length === 2 && "-.".includes(cell[8])) cell = cell.slice(0, 8) + "R" + cell.slice(9);
  const out = [];
  for (const o of yomuKata(cell)) { const c = cs.length === 2 && o.s >= 8 ? cs[1] : cs[0], root = hikui(c.root); let n = o.n; if (cs.length === 2 && o.s < 8 && o.s + n > 8) n = 8 - o.s;
    let p = root, v = 0.85, d = n * S;
    if (o.ch === "o") { p = root + 12; v = 0.95; d = Math.min(d, 3); } else if (o.ch === "5") p = root + 7; else if (o.ch === "7") p = root + (SHITSU[c.q].t[3] ?? 10);
    else if (o.ch === "g") { v = 0.4; d = 1; } else if (o.ch === "a") { const nr = hikui(tsugi.root); p = nr + r.omomi([[-1, 5], [-2, 2], [1, 2]]); v = 0.75; }
    out.push({ t: t0 + o.s * S, d: Math.max(1, Math.round(d * 0.9)), p: [p], v, n: -0.003 }); }
  return out;
}
const FILL = [
  [[8, "snare"], [9, "snare"], [10, "ht"], [11, "ht"], [12, "mt"], [13, "mt"], [14, "lt"], [15, "lt"]],
  [[8, "snare"], [10, "snare"], [11, "snare"], [12, "ht"], [13, "mt"], [14, "lt"], [15, "lt"]],
  [[12, "snare"], [13, "snare"], [14, "snare"], [15, "snare"]],
  [[8, "snare"], [11, "snare"], [14, "snare"], [15, "snare"]],
  [[8, "ht"], [9, "ht"], [10, "snare"], [12, "mt"], [13, "mt"], [14, "snare"], [15, "lt"]],
];
const OOFILL = [[0, "snare"], [1, "snare"], [2, "ht"], [3, "ht"], [4, "snare"], [5, "snare"], [6, "mt"], [7, "mt"], [8, "snare"], [9, "ht"], [10, "mt"], [11, "lt"], [12, "snare"], [13, "snare"], [14, "lt"], [15, "lt"]];
const TOM = ["ht", "mt", "lt"];
function fillIreru(tr, t0, f, r, tsuyosa = 1) { for (const [s, na] of f) { const k = TOM.includes(na) ? "tom" : "snare"; tr[k].push({ t: t0 + s * S, d: S, p: na, v: (0.62 + 0.3 * (s - f[0][0]) / 16 + (s % 4 === 0 ? 0.1 : 0)) * tsuyosa }); }
  for (const s of [8, 12]) if (s >= f[0][0]) tr.kick.push({ t: t0 + s * S, d: S, p: "kick", v: 0.7 }); }
// 1 小節のドラム。kick = ベースの親指に合わせる位置、hat = 刻み方、fill = 小節の後ろを埋める型
function taikoBar(tr, t0, r, { K, bu, netsu, ride, kick, fill, crash }) {
  const kara = fill ? fill[0][0] : 16, hat = ride ? "ride" : bu === "B" && K.hat === "h16" ? "h8" : K.hat;
  if (crash) tr.crash.push({ t: t0, d: 24, p: "cr", v: 0.8 });
  for (const s of new Set([0, ...kick])) if (s < kara && s !== 4 && s !== 12) tr.kick.push({ t: t0 + s * S, d: S, p: "kick", v: s === 0 ? 0.9 : 0.75 });
  if (K.latin && bu !== "C") { for (const s of [3, 6, 10, 12]) if (s < kara) tr.snare.push({ t: t0 + s * S, d: S, p: "rim", v: 0.6 }); for (const s of [0, 4, 8, 12]) if (s < kara) tr.perc.push({ t: t0 + s * S, d: S, p: "cb", v: s === 0 ? 0.6 : 0.45 }); }
  else { for (const s of [4, 12]) if (s < kara) tr.snare.push({ t: t0 + s * S, d: S, p: "snare", v: 0.9 });
    // コンガ(トゥンバオ): 2 拍目と 4 拍目の頭に高い方のスラップ、各 2 拍の後ろに低い方の開いた音を 2 つ。walzer にコンガの録音が無いので、音は合成(p は音の高さ)
    if (K.conga) { for (const s of [4, 12]) if (s < kara) tr.perc.push({ t: t0 + s * S, d: S, p: [62], v: 0.5 }); for (const s of [6, 7, 14, 15]) if (s < kara) tr.perc.push({ t: t0 + s * S, d: S, p: [s % 8 === 7 ? 55 : 57], v: s % 2 ? 0.62 : 0.5 }); for (const s of [2, 10]) if (s < kara && netsu > 0.5) tr.perc.push({ t: t0 + s * S, d: S, p: [60], v: 0.3 }); }
    for (const s of [7, 9, 15]) if (s < kara && r.chance(0.12 + netsu * 0.25)) tr.snare.push({ t: t0 + s * S, d: S, p: "snare", v: 0.22 }); }
  for (let s = 0; s < kara; s++) {
    if (hat === "ride") { if (s % 2 === 0) tr.ride.push({ t: t0 + s * S, d: S * 2, p: "rd", v: s % 4 === 0 ? 0.7 : 0.45 }); }
    else if (hat === "h8") { if (s % 2 === 0) tr.hat.push({ t: t0 + s * S, d: S * 2, p: s === 14 && r.chance(0.3) ? "oh" : "hh", v: s % 4 === 0 ? 0.75 : 0.5 }); }
    else tr.hat.push({ t: t0 + s * S, d: S, p: s === 14 && r.chance(0.25) ? "oh" : "hh", v: s % 4 === 0 ? 0.78 : s % 2 === 0 ? 0.5 : 0.36, n: (r() - 0.5) * 0.004 }); }
  if (fill) fillIreru(tr, t0, fill, r);
}
// 鍵盤(エレピ): x = 押さえる、n = 次の小節の和音を先に押さえて伸ばす。型が短い音なら刻み、伸ばす型なら白玉
function epBar(tr, cell, cs, tsugi, t0, jou) {
  for (const o of yomuKata(cell)) { if (o.s === 0 && jou.saki) continue;
    const c = o.ch === "n" ? tsugi : cs.length === 2 && o.s >= 8 ? cs[1] : cs[0]; let n = o.n; if (cs.length === 2 && o.s < 8 && o.s + n > 8) n = 8 - o.s;
    tr.ep.push({ t: t0 + o.s * S, d: o.ch === "n" ? (16 - o.s) * S + 12 : Math.max(2, n * S - 1), p: osaeru(c, 60), v: o.s % 4 === 0 ? 0.66 : 0.58, rl: 0.25 }); }
  if (cs.length === 2 && !yomuKata(cell).some(o => o.s >= 8 && o.ch === "x")) tr.ep.push({ t: t0 + 24, d: 20, p: osaeru(cs[1], 60), v: 0.6, rl: 0.25 });
  jou.saki = cell.includes("n");
}
// カッティング: x = 鳴らす、m = 空ピック。弦 3 本に分け、16 分の表は下ろし、裏は上げる
// カッティングの 1 小節。右手は 16 分で振り続ける(偶数 = ダウン、奇数 = アップ)。3 種類の当て方を弾き分ける(2026-12-13 持ち主: パームミュートも入れて自然に)
//   x 開いた音: 3 本とも鳴らす。アップは細い弦の 2 本だけで軽い。次が休みの拍頭はときどき伸ばす
//   m ブラッシング: 左手を浮かせた「チャッ」。ごく短く、こもらせる
//   p パームミュート: 右手の腹で弦を押さえたまま太い弦の 2 本を弾く。こもって、すぐ減る。静かな所(熱が低い)では裏の x がこれに替わり、サビで開く
// こもり具合は音ごとの lpf(le)で作る
function cutBar(tr, cell, cs, t0, netsu, r) {
  const ons = yomuKata(cell), shimeru = netsu < 0.58;
  ons.forEach((o, k) => { const c = cs.length === 2 && o.s >= 8 ? cs[1] : cs[0], ns = osaeru(c, 67, 3), up = o.s % 2 === 1, haku = o.s % 4 === 0;
    const shu = o.ch === "m" ? "m" : o.ch === "p" || (shimeru && !haku && r.chance(0.75)) ? "p" : "x", aki = (ons[k + 1]?.s ?? 16) - o.s;
    ns.forEach((p, i) => { if (shu === "p" && i > 1) return; if (shu === "x" && up && i === 0 && ns.length > 2) return;      // 低い方から i = 0, 1, 2
      const v = shu === "m" ? 0.26 + r() * 0.08 : shu === "p" ? (haku ? 0.72 : 0.6) + r() * 0.06 : (haku ? 0.8 : up ? 0.6 : 0.68) + netsu * 0.1 + (r() - 0.5) * 0.06;
      tr[["cut", "cut2", "cut3"][i]].push({ t: t0 + o.s * S, d: shu === "m" ? 1 : shu === "p" ? 2 : haku && aki >= 2 && r.chance(0.35) ? Math.min(5, aki * S - 1) : 2, p: [p], v,
        yurui: (up ? ns.length - 1 - i : i) * (shu === "x" ? 0.007 : 0.004), rl: shu === "m" ? 0.01 : shu === "p" ? 0.03 : 0.05, le: shu === "m" ? 2400 : shu === "p" ? 1100 : haku ? 6000 : 5000 }); }); });
}
// キメ: 全員が同じ形で突く。主役は和音の上の音をなぞる
function kimeBar(tr, pat, cs, t0, r, lead) {
  const ons = yomuKata(pat);
  ons.forEach((o, i) => { const c = cs.length === 2 && o.s >= 8 ? cs[1] : cs[0], t = t0 + o.s * S, d = Math.max(2, o.n * S - 1), ue = osaeru(c, 72, 4), root = hikui(c.root);
    tr.bass.push({ t, d, p: [root], v: 0.95 }); tr.ep.push({ t, d, p: osaeru(c, 60), v: 0.75, rl: 0.1 }); tr.brs.push({ t, d, p: ue, v: 0.8 });
    osaeru(c, 67, 3).forEach((p, k) => tr[["cut", "cut2", "cut3"][k]].push({ t, d, p: [p], v: 0.85, yurui: k * 0.006, rl: 0.05, le: 6000 }));
    tr.kick.push({ t, d: S, p: "kick", v: 0.9 }); if (i === 0) tr.crash.push({ t, d: 24, p: "cr", v: 0.85 }); else tr.snare.push({ t, d: S, p: "snare", v: 0.88 });
    const ueOto = ue[ue.length - 1] + (ue[ue.length - 1] < 70 ? 12 : 0);
    if (lead === "gtr") { // ギターのキメはダブルチョーキング: 隣り合う 2 本の弦を一緒に全音押し上げて、和音の音に着く(2026-12-13 持ち主)。下の音は 3 度下、無ければ 4 度下
      const wa = hashigo(c, "t"), shita = [4, 3, 5].map(k => ueOto - k).find(p => wa.includes(p)) ?? ueOto - 4, saigoDa = i === ons.length - 1, ageru = saigoDa || d >= 5;   // 押し上げるのは最後の一発と長い音。長さはほかの楽器と同じにして、休符をそろえる(伸ばすとユニゾンでギターだけ休まなくなる、2026-12-13 持ち主)。短い音では速く押し上げる
      tr.gtr.push({ t, d, p: [ueOto, shita], v: 0.9, at: 0.006, le: 0.9, rl: 0.12, pg: 0.72, ...(ageru ? { sl: -2, sd: d >= 5 ? 0.08 : 0.035, ...(o.s === 0 ? {} : { n: d >= 5 ? -0.04 : -0.02 }) } : { sl: 0, sd: 0.012 }) }); }
    else if (lead) tr[lead].push({ t, d, p: [ueOto], v: 0.88 }); });
  const saigo = ons[ons.length - 1], aki = 16 - (saigo.s + saigo.n);
  if (aki >= 4) fillIreru(tr, t0, FILL[2], r);
}
const GAKKI_KARA = () => Object.fromEntries(GAKKI.map(g => [g, []]));
// リズム隊をひとまとまり書く。kimeBar = キメにする小節(無ければ -1)
function rizumutai(tr, bars, tsugi, r, kyoku, { bu, netsu, cut = true, kimeAt = -1, pad = false, ep = true, crash0 = true, oofill = false, lead = null, jou }) {
  const K = kyoku.K, n = bars.length;
  for (let b = 0; b < n; b++) { const cs = bars[b], tg = (bars[b + 1] || [tsugi])[0], t0 = b * 48, ne = typeof netsu === "function" ? netsu(b) : netsu;
    if (b === kimeAt) { kimeBar(tr, kyoku.kime[0], cs, t0, r, lead); jou.saki = false; continue; }
    const cell = kyoku.bassKata[b % 4 === 3 ? 1 : 0], saigo = b === n - 1, kugiri = b % 4 === 3;
    tr.bass.push(...bassBar(cell, cs, tg, t0, r));
    const kick = yomuKata(cell).filter(o => o.ch === "R").map(o => o.s);
    const fill = saigo && oofill ? OOFILL : saigo || (kugiri && b + 1 !== kimeAt) ? (saigo ? r.pick(FILL) : r.chance(0.5) ? FILL[2] : null) : null;
    // ライドへ移るのは 4 小節の区切りだけ。ソロでは後半(5 小節目)から。熱の値をそのまま見ると 2 小節目などの半端な所で変わり、早すぎると聞こえた(2026-12-13 持ち主の耳)
    const ride = bu === "C" || (typeof netsu === "function" ? b >= 4 && netsu(b - b % 4) > 0.74 : netsu > 0.8);
    taikoBar(tr, t0, r, { K, bu: bu === "B" && b >= 4 ? "B2" : bu, netsu: ne, ride, kick, fill, crash: (b === 0 && crash0) || (b === 4 && ride) });   // B メロの後半は、ハイハットを元の細かさに戻して動きを出す(B2)
    if (ep) epBar(tr, bu === "B" && b < 4 ? (K.ep.find(c => c.includes("-----")) || kyoku.epKata[0]) : kyoku.epKata[b % 2], cs, tg, t0, jou);
    if (cut) cutBar(tr, kyoku.cutKata[b % 4 === 3 ? 1 : 0], cs, t0, ne, r);
    if (pad) for (let k = 0; k < cs.length; k++) tr.pad.push({ t: t0 + k * 24, d: 48 / cs.length, p: osaeru(cs[k], 66, 3), v: 0.5, rl: 0.35 });
  }
}

// ---- 場面ごとの演奏。返すのは楽器ごとの音の並び(位置は場面の頭から) ----
export function ensou(kyoku, yaku, r, jou) {
  const tr = GAKKI_KARA(), bars = kyoku.bu[yaku.bu], n = bars.length, L = kyoku.lead, tick = 60 / kyoku.tempo / 12;
  const tsugi = bars[0][0], hani = (d) => d === "gtr" ? [59, 86] : d === "syn" ? [60, 91] : [62, 89];
  jou.ep ??= { saki: false };
  // 主役の残響(2026-12-14 持ち主「ソロにはリバーブあった方がいい」)。旋律はこれまでの量、ソロのあいだだけ NERAI.soloRoom を足す
  const lead = (dare, oto, soloDa = false) => { const es = keika(kazaru(oto.map(e => ({ ...e })), dare, r, tick, soloDa), bars);   // 強弱(kazaru の中)を付けたあとで、経過音を弱める
    if (soloDa && NERAI.soloRoom) { const rm = Math.round(((kyoku.K.hammond && dare === "syn" ? 0.22 : HIBIKI[dare] ?? 0.2) + NERAI.soloRoom) * 100) / 100; for (const e of es) e.rm = rm; }
    tr[dare].push(...es); };
  if (yaku.shu === "intro") {                    // イントロ: 半分の確率で頭 2 小節をキメにする。主役は最後に駆け上がって入る
    const kimeIntro = r.chance(0.5);
    if (kimeIntro) { for (const b of [0, 1]) kimeBar(tr, kyoku.kime[1], bars[b], b * 48, r, null); const ato = GAKKI_KARA(); rizumutai(ato, bars.slice(2), tsugi, r, kyoku, { bu: "A", netsu: 0.5, jou: jou.ep }); for (const g of GAKKI) for (const e of ato[g]) tr[g].push({ ...e, t: e.t + 96 }); }
    else rizumutai(tr, bars, tsugi, r, kyoku, { bu: "A", netsu: 0.45, jou: jou.ep });
  } else if (yaku.shu === "tema") {
    const C = yaku.bu === "C", kimeAt = yaku.kime ? n - 1 : -1;
    rizumutai(tr, bars, tsugi, r, kyoku, { bu: yaku.bu, netsu: yaku.netsu, cut: L !== "gtr" || C, pad: C || (yaku.bu === "B" && kyoku.fuu === "sawayaka"), kimeAt, lead: L, jou: jou.ep });
    let oto = kyoku.tema[yaku.bu === "A" && yaku.niban ? "A2" : yaku.bu]; if (kimeAt >= 0) oto = oto.filter(e => e.t < kimeAt * 48).map(e => ({ ...e, d: Math.min(e.d, kimeAt * 48 - e.t) }));
    if (L === "lyr") oto = ikitsugi(oto, kimeAt >= 0 ? kimeAt : n);   // ハモる相手も同じ所で切れるよう、ハモりを作る前に入れる
    lead(L, oto);
    if (yaku.hamo) lead(L === "gtr" ? "syn" : "gtr", hamoru(oto, bars));
  } else if (yaku.shu === "solo") {
    const kimeAt = yaku.kime ? n - 1 : -1, [lo, hi] = hani(yaku.dare), ne = (b) => Math.min(1, yaku.netsu - 0.12 + 0.3 * b / n);
    rizumutai(tr, bars, tsugi, r, kyoku, { bu: "S", netsu: ne, cut: yaku.dare !== "gtr", kimeAt, lead: yaku.dare, crash0: yaku.kai === 0, jou: jou.ep });
    let oto = kyoku.K.hammond && yaku.dare === "syn" ? orgSolo(bars, r, { nagasa: kimeAt >= 0 ? n - 1 : n, lo, hi, netsu: ne, key: kyoku.key, minor: kyoku.mode === "minor" }) : solo(bars, r, { nagasa: kimeAt >= 0 ? n - 1 : n, lo, hi, netsu: ne, p0: jou.soloP });
    if (yaku.dare === "lyr") oto = ikitsugi(maIreru(oto, r), kimeAt >= 0 ? n - 1 : n);
    if (yaku.dare === "gtr") oto = shimeru(nijuu(bunsan(maIreru(oto, r), bars, r, { nagasa: kimeAt >= 0 ? n - 1 : n, lo, hi }), bars, r, { nagasa: kimeAt >= 0 ? n - 1 : n, lo, hi }), (kimeAt >= 0 ? n - 1 : n) * 48);
    if (yaku.dare === "gtr") { const k = kuu(oto, r, kimeAt >= 0 ? n - 1 : n); oto = k.oto; kuiAwaseru(tr, k.kui); }
    if (oto.length) jou.soloP = oto[oto.length - 1].p[0]; if (yaku.kime) jou.soloP = undefined;
    lead(yaku.dare, oto, true);
  } else {                                        // エンディング: 2 小節走り、3 小節目でキメ、4 小節目の頭で全員が伸ばす
    // 終わり方は曲ごとに 4 通り(2026-12-14 持ち主「いつも同じなので、いくつかバリエーションを」)。調とテンポから決める(乱数の並びを変えないため)
    //   0 = キメのあと全員で伸ばしてロール / 1 = キメのあと頭で短く切って黙る / 2 = キメの代わりに全員ユニゾンで駆け上がって伸ばす / 3 = キメのあと最後の和音を三発
    const kata = kyoku.owariKata ?? mod(kyoku.key * 3 + Math.round(kyoku.tempo / 2), 4);
    rizumutai(tr, bars.slice(0, 2), bars[2][0], r, kyoku, { bu: "C", netsu: 0.85, pad: true, jou: jou.ep });
    const [lo, hi] = hani(L), c0 = bars[0][0], hoka = L === "gtr" ? "syn" : "gtr";
    lead(L, [{ t: 0, d: 42, p: [chikai(L === "gtr" ? 76 : 79, hashigo(c0, "t"))], v: 0.85 }, ...solo(bars, r, { nagasa: 2, lo, hi, netsu: () => 0.95 }).filter(e => e.t >= 48)]);
    const c = bars[3][0], t = 144, ue = osaeru(c, 72, 4), teppen = ue[ue.length - 1] + 12 > 86 ? ue[ue.length - 1] : ue[ue.length - 1] + 12;
    if (kata === 2) {                             // 全員ユニゾンの駆け上がり: 2 つ上がって 1 つ戻る 16 分で 1 小節。ベースは 2 オクターブ下、エレピは 1 オクターブ下
      let p = chikai(L === "gtr" ? 62 : 65, hashigo(bars[2][0], "sc")); const oto = [];
      for (let k = 0; k < 16; k++) { const tt = 96 + k * S, lad = hashigo(koodo(bars, tt), "sc"); p = k === 0 ? p : susumu(p, lad, k % 2 ? 2 : -1); oto.push({ t: tt, d: S, p: [p], v: 0.7 + k * 0.018, pick: true }); }
      lead(L, oto); lead(hoka, oto);
      for (const e of oto) { tr.bass.push({ t: e.t, d: S, p: [e.p[0] - 36 < 28 ? e.p[0] - 24 : e.p[0] - 36], v: 0.85 }); tr.ep.push({ t: e.t, d: S, p: [e.p[0] - 12], v: 0.6, rl: 0.05 }); }
      for (let k = 0; k < 16; k++) { if (k % 4 === 0) tr.kick.push({ t: 96 + k * S, d: S, p: "kick", v: 0.85 }); if (k >= 8 || k % 4 === 2) tr.snare.push({ t: 96 + k * S, d: S, p: "snare", v: 0.4 + k * 0.035 }); }
      tr.crash.push({ t: 96, d: 24, p: "cr", v: 0.8 });
    } else kimeBar(tr, kyoku.kime[1], bars[2], 96, r, L);
    if (kata === 3) kimeBar(tr, "x.....x.....x---", bars[3], t, r, L);   // 三発。このあと曲の終わりの和音が伸びる
    else { const mijikai = kata === 1, d = mijikai ? 5 : 46;         // 伸ばす、または頭で短く切る
      tr.bass.push({ t, d, p: [hikui(c.root)], v: 0.95, rl: mijikai ? 0.08 : 0.6 }); tr.ep.push({ t, d, p: osaeru(c, 60), v: 0.75, rl: mijikai ? 0.08 : 0.8 }); tr.brs.push({ t, d: mijikai ? 5 : 40, p: ue, v: mijikai ? 0.85 : 0.75 });
      if (!mijikai) tr.pad.push({ t, d: 48, p: osaeru(c, 66, 3), v: 0.55, rl: 1.2 });
      tr[L].push(...kazaru([{ t, d, p: [teppen], v: 0.9 }], L, r, tick).map((e, i, a) => mijikai ? { ...e, rl: 0.06 } : i === a.length - 1 ? { ...e, rl: 0.8, vb: L === "gtr" ? 0.45 : 0.25 } : e));
      tr.kick.push({ t, d: S, p: "kick", v: 0.95 }); tr.crash.push({ t, d: mijikai ? 12 : 48, p: "cr", v: 0.9 }); if (mijikai) tr.snare.push({ t, d: S, p: "snare", v: 0.9 });
      if (kata === 0) for (let k = 0; k < 16; k++) tr.snare.push({ t: 144 + 24 + k * 1.5, d: 1.5, p: "snare", v: 0.25 + k * 0.03 }); }   // 最後の小節の後ろは小さなロール
  }
  yubizukai(tr.gtr, jou);
  for (const g of GAKKI) for (const e of tr[g]) { const koe = mod(e.t, 48) + e.d - 48; if (koe > 0) e.rl = Math.max(e.rl ?? 0, Math.min(1.5, koe * tick)); }   // 小節をまたぐ音は、またいだぶんを余韻で鳴らす
  return tr;
}
// 曲の終わり(2 小節): 最後の和音をもう一度鳴らして、響きを残す
export function owari(kyoku, r) {
  const tr = GAKKI_KARA(), c = { root: kyoku.key, q: kyoku.mode === "minor" ? "m7" : "maj7" }, ue = osaeru(c, 72, 4), L = kyoku.lead;
  tr.bass.push({ t: 0, d: 46, p: [hikui(c.root)], v: 0.95, rl: 1.2 }); tr.ep.push({ t: 0, d: 46, p: osaeru(c, 60), v: 0.7, rl: 1.5 }); tr.pad.push({ t: 0, d: 48, p: osaeru(c, 66, 3), v: 0.5, rl: 1.5 });
  tr[L].push(...kazaru([{ t: 0, d: 46, p: [ue[ue.length - 1] + (ue[ue.length - 1] < 74 ? 12 : 0)], v: 0.85 }], L, r, 60 / kyoku.tempo / 12).map((e, i, a) => i === a.length - 1 ? { ...e, rl: 1.2, vb: L === "gtr" ? 0.45 : 0.25 } : e));
  tr.kick.push({ t: 0, d: S, p: "kick", v: 0.95 }); tr.crash.push({ t: 0, d: 48, p: "cr", v: 0.9 });
  return tr;
}
// 次の曲への入り(1 小節): ドラムのフィルで呼び込む
export function hairi(kyoku, r) {
  const tr = GAKKI_KARA(); fillIreru(tr, 0, r.chance(0.5) ? OOFILL.filter(([s]) => s >= 8) : FILL[0], r);
  for (const s of [0, 4]) tr.hat.push({ t: s * S, d: S * 4, p: "hh", v: 0.7 });
  return tr;
}

// ---- 楽器の一覧と、従来のツール用の walzer 書き出し ----
export const GAKKI = ["lyr", "gtr", "syn", "ep", "pad", "brs", "cut", "cut2", "cut3", "bass", "kick", "snare", "hat", "ride", "crash", "tom", "perc"];
const OTO_NA = (m) => ["c", "db", "d", "eb", "e", "f", "gb", "g", "ab", "a", "bb", "b"][mod(m, 12)] + (Math.floor(m / 12) - 1);
const suu = (x) => { const s = (Math.round(x * 1000) / 1000).toString(); return s.startsWith("0.") ? s.slice(1) : s.startsWith("-0.") ? "-" + s.slice(2) : s; };
// 1 小節ぶんの音を、長さの重みつきの並びにする。音の列と、同じ形の値の列(強さ・ずらし・滑り・揺れ・余韻・滑りの速さ・明るさ・立ち上がり)
export function shousetsuMoji(es, rm0 = 0.2) {
  es = es.filter(e => e.t >= 0 && e.t < 48).sort((a, b) => a.t - b.t);
  const o = [], retsu = Array.from({ length: 13 }, () => []), HAJIME = [".5", "0", "0", "0", ".1", ".08", "0", ".002", "0", "1", "0", "5.3", suu(rm0)]; let ima = 0;
  const oku = (a, w, ...ne) => { if (w <= 0) return; o.push(a + (w === 1 ? "" : "@" + suu(w)));
    retsu.forEach((rs, i) => { const x = ne[i], mae = rs[rs.length - 1];
      if (x === undefined) { if (mae) mae[1] += w; else rs.push([null, w]); }
      else if (mae && (mae[0] === x || mae[0] === null)) { mae[0] = x; mae[1] += w; } else rs.push([x, w]); }); };
  const tsunagu = (rs, i) => rs.map(([x, w]) => (x ?? HAJIME[i]) + (w === 1 ? "" : "@" + suu(w))).join(" ");
  for (let i = 0; i < es.length; i++) {
    const e = es[i]; if (e.t < ima) continue;
    oku("~", e.t - ima);
    const tsugi = es.slice(i + 1).find(x => x.t > e.t)?.t ?? 48, w = Math.max(0.5, Math.min(e.d, tsugi - e.t, 48 - e.t));
    const na = typeof e.p === "string" ? e.p : e.p.length > 1 ? "[" + e.p.map(OTO_NA).join(",") + "]" : OTO_NA(e.p[0]);
    oku(na, w, suu(Math.round(e.v * 100) / 100), suu((e.yurui || 0) + (e.n || 0)), suu(e.pa ? -(e.vb || 0) : e.sl || 0), suu(e.vb || 0), suu(e.rl ?? 0.1), suu(e.sd ?? 0.08), suu(e.le ?? 0), suu(e.at ?? 0.002), suu(e.bg ?? (e.hidari ? NERAI.gtrHidariBg : 0)), suu((e.pg ?? 1) * NERAI.gtrGain), suu(e.pa || 0), suu(e.vr || 5.3), suu(e.rm ?? rm0)); ima = e.t + w;
  }
  oku("~", 48 - ima);
  const [tsuyosa, zure, suberi, yure, hanashi, haya, akarusa, tachi, hajime, oshi, ikari, furi, hibiki] = retsu.map(tsunagu);
  return { oto: o.join(" "), tsuyosa, zure, suberi, yure, hanashi, haya, akarusa, tachi, hajime, oshi, ikari, furi, hibiki };
}
// 音作り。様式で変わるもの(ギターの歪み、ベースの種類)は曲から受け取る
export const NERAI = { lyrOto: '.sound("sawtooth").unison(2).detune(.07)', lyrLpf: 1300, lyrQ: 2, lyrGain: 1.1, gtrGain: 0.104, gtrPg: 0.7, gtrVbBai: 1, gtrVr: 6.8, gtrHidariBg: 0, gtrChorus: 0.07, gtrSpace: 0, gtrSpaceHz: 0.5, gtrSpaceMs: 3, soloTobi: 0.14, soloOri: 0.45, soloRoom: 0.3, synGain: 0.62, epGain: 0.7, padGain: 0.27, brsGain: 0.43, cutGain: 1.2, bassGain: 1.8, kick: 0.35, snare: 0.4, hat: 1.2, ride: 1.3, crash: 0.8, tom: 0.3, perc: 0.5, hamGain: 0.62, hamEp: 0.48, hamPad: 0.31, hamBrs: 0.18, conga: 0.7 };
export const setNerai = (o) => Object.assign(NERAI, o);
// シンセリードの音色。曲ごとに 1 つ(2026-12-13 持ち主「矩形波など、複数の音色を曲によって使い分ける」)。乱数は使わず調とテンポから決めるので、同じ種の曲のほかの中身は変わらない。g = 音量をそろえる係数
export const SYN_IRO = [
  { na: "丸いリード", moto: `.sound("pulse").pw(.32)`, f: `.lpf(1800).lpq(4)`, g: 1 },
  { na: "矩形波のリード", moto: `.sound("pulse").pw(.5)`, f: `.lpf(2800).lpq(2)`, g: 1.32 },
  { na: "細いパルスのリード", moto: `.sound("pulse").pw(.14)`, f: `.lpf(3200).lpq(3)`, g: 0.8 },
  { na: "のこぎり波のリード", moto: `.sound("sawtooth").unison(2).detune(.12)`, f: `.lpf(2600).lpq(5)`, g: 1.4 },
  { na: "サイン波のリード", moto: `.sound("triangle")`, f: `.lpf(2200).lpq(1)`, g: 1.62 }   // 音が丸くて埋もれるので、測った値より 3 dB 上げている(2026-12-13 持ち主),
];
export let SYN_ERABU = null; export const setSynIro = (x) => { SYN_ERABU = x; };   // 試し用: 音色を番号で決め打ち
export const synIro = (ky) => SYN_IRO[SYN_ERABU ?? (ky ? mod((ky.key ?? 0) * 3 + Math.round(ky.tempo ?? 0), SYN_IRO.length) : 0)];
// 2026-12-23 持ち主が採用: リードギターは Suno の弾き直しから切り出した録音(audio/gtrs、歪みもスピーカーの響きも録音に入っている)で鳴らす。walzer の歪みは通さない。
//   左手でつないだ音は録音の頭 80 ms(ピッキングの音)を飛ばして鳴らし、ピッキングした音だけフィルターが一瞬開く。ビブラートは Suno を測った速さ 5.3 Hz、幅は持ち主の耳で元の 1.73 倍
export const setGtrSuno = () => { GTR_MOTO = '.sound("gtrS")'; GTR_ADSR = null; GTR_HIZUMI = GTR_SUNO; ROKUON = 4; Object.assign(NERAI, { gtrPg: 0.1, gtrGain: 1.2, gtrVbBai: 1.73, gtrVr: 5.3, gtrHidariBg: 0.02, gtrSpace: 0.8, gtrSpaceMs: 4 }); };
const GTR_SUNO = '.hpf(80).lpf(3800, .7).lpenv($A).lpattack(.001).lpdecay(.14).lpsustain(0)';
export let GTR_HIZUMI = null; export const setGtrHizumi = (x) => { GTR_HIZUMI = x; };   // 試し用: 歪みの段を差し替える
export let GTR_MOTO = null, GTR_ADSR = null; export const setGtrMoto = (m, a) => { GTR_MOTO = m; GTR_ADSR = a ?? null; };   // 試し用: 元の音(と音量の形)を差し替える
export const setGtrMukashi = () => { GTR_MOTO = null; GTR_ADSR = null; GTR_HIZUMI = null; ROKUON = 0.95; Object.assign(NERAI, { gtrPg: 0.7, gtrGain: 0.104, gtrVbBai: 1, gtrVr: 6.8, gtrHidariBg: 0, gtrSpace: 0, gtrSpaceMs: 3 }); };   // それまでの音(36 番: クリーンの録音を walzer で歪ませる)に戻す。比べ用
setGtrSuno();
// リードギターはディストーション(持ち主の指定)。[歪みの深さ, 高域の上限]。測って、波形がつぶれるのを確かめた形(triode や gain を上げるだけでは歪まなかった)
// リードギターの音。2026-12-13 に持ち主が ChatGPT から貰った助言の形(それまでは録音のギターを深く歪ませていて、シンセに聞こえると言われ続けた):
//   元の波形は滑らかな加算合成で偶数倍音を豊かに(GTR_BAION)。伸びは合成なので弱い音も減らない(歪みの前のコンプの代わり)
//   歪みは滑らかに 2 段: 非対称の tanh(distort "asym" 1.2 = tanh(2.2x + 0.12)) → なだらかな飽和と 5.5 kHz の高域落とし(krush。小さい音量で入れると tanh に近い曲線になる)
//   歪みの前は 90 Hz 以下を切り 6.5 kHz で落とす。空間は浅いコーラス 10%、ディレイ 280 ms・戻り 18%・13%、プレート風の残響 2.2 秒・前置き 35 ms・10%
//   できていないもの: 歪みの後の EQ の山(walzer は歪みの後に EQ を置けない)、左右で時間の違うディレイ、キャビネットの IR、ロングトーンのフィードバック
// ↑ この滑らかな歪みは持ち主の耳には「まだシンセ」だった。最大から落とす聴き比べで選ばれたのが今の形(2026-12-13、重ね方 7 通りの 2 番):
//   歪みの前で中高域を強く持ち上げ(hpf 700 共鳴 3)、雑音を混ぜ、2 本をごくわずかにずらして重ね(0.04 半音)、押し込み 300 で 4 段(shape → hard → triode → krush)、高域は 9 kHz まで
// 2026-12-13 持ち主が聴き比べの 27 番を選んだ: チャッピー(ChatGPT)案の倍音・立ち上がり・2800 Hz のラダーフィルター(drive 4)に、これまでの歪みの段を足したもの。
//   フィルターの開き(lpenv)は音ごとに渡す。ピッキングした音だけ頭が明るく、左手でつないだ音は開かない
// 2026-12-14 持ち主が聴き比べの 32 番を選んだ: 歪ませて録ったギター(FluidR3 のオーバードライブ)を元の音にし、walzer ではなだらかな歪みを一段だけ重ねて伸びを足す。
//   持ち主が渡した資料(Walzer で作るフュージョンギター)の考え方: 歪みとスピーカーの丸みは録音に任せる。弾き分け(ピッキングだけ頭が開く)は 27 番のまま。GTR_BAION は 27 番までの合成の倍音(試し用に残す)
// 2026-12-14 持ち主「今のサウンドは高域だけみたい」「膨らみのある、チューブっぽいサウンドに」。測ると 32 番は 2〜4 kHz に集中し 1 kHz から下がほぼ無かった(オーバードライブの録音そのものが細い)。
//   元の録音を胴の鳴りが太いクリーンのジャズギター(FluidR3)に替え、強く突っ込んでなだらかな歪みと triode、歪みのあとを krush で丸める。聴き比べで 35 番と 36 番の両方がよいと言われたので、曲調で使い分ける(使い分けは Claude の判断):
//   35 番 = 丸く甘い(爽快ポップ、夏のラテン)、36 番 = 非対称の歪みで抜けを残す(疾走、硬派)。$A は音ごとのフィルターの開き。35 番は同じ gtrGain で 36 番より 0.5 dB 小さい(distort の出力を上げても、後ろの triode が飽和していて大きさは変わらない)
const GTR_AMAI = '.hpf(80).lpf(1800, 1.5).lpenv($A).lpattack(.001).lpdecay(.14).lpsustain(0).gain(8).distort(4, .8, "soft").triode(6).krush(1).kcutoff(3800)';
const GTR_NUKE = '.hpf(80).lpf(2600, 1).lpenv($A).lpattack(.001).lpdecay(.12).lpsustain(0).gain(10).distort(3, .85, "asym").triode(5).krush(1).kcutoff(5000)';
// 2026-12-14 持ち主「36 で」: 曲調での使い分けはやめ、全部の曲調を 36 番にする。35 番(GTR_AMAI)は試し用に残す
const gtrHizumi = (ky) => GTR_HIZUMI ?? GTR_NUKE;
const HIBIKI = { lyr: 0.3, syn: 0.25, gtr: 0.12 };
const GTR_BAION = "[1, .62, .4, .18, .11, .045, .08, .055, .03, .015, .012, .008]";
// ハモンドの音(曲調 soul)。倍音の並びはドローバー。旋律とソロは 16' から積んで少し歪ませ、レスリーは速く回す。伴奏は 8' から薄く、レスリーは遅く
//   鍵を押した瞬間のパーカッション(2 倍音の短い音)は足していない。音から音へは滑らせず、揺れはレスリー(tremolo と vib を同じ速さで)だけ
const HAMMOND = {
  syn: (s, N, dl) => `note(${s.oto}).transpose(-12).sound("user").partials([.9, 1, .85, .4, 0, .25, 0, .16]).unison(2).detune(.08).spread(.6).velocity(${s.tsuyosa}).nudge(${s.zure}).gate(1).adsr(.004, .03, 1, .06).lpf(3600).gain(1.6).distort(1.3, .75, "soft").tremolo(6.7, .32).vib(6.7, .11).postgain(${N.hamGain}).pan(.62).delay(.1, ${dl}, .2).room(${s.hibiki})`,
  ep: (s, N) => `note(${s.oto}).sound("user").partials([1, .7, .45, .2]).unison(2).detune(.06).spread(.5).velocity(${s.tsuyosa}).nudge(${s.zure}).gate(1).adsr(.006, .03, 1, .07).lpf(2400).tremolo(.9, .22).vib(.9, .06).gain(${N.hamEp}).pan(.6).room(.18)`,
  pad: (s, N) => `note(${s.oto}).sound("user").partials([1, .8, .5, .3, 0, .15]).unison(2).detune(.06).spread(.6).velocity(${s.tsuyosa}).gate(1).attack(.03).release(${s.hanashi}).lpf(2600).tremolo(.9, .22).vib(.9, .06).gain(${N.hamPad}).pan(.5).room(.3)`,
  brs: (s, N) => `note(${s.oto}).sound("user").partials([1, 1, .8, .6, 0, .4, 0, .3]).unison(2).detune(.08).spread(.6).velocity(${s.tsuyosa}).gate(1).adsr(.003, .03, 1, .06).lpf(3800).gain(1.4).distort(1.2, .75, "soft").tremolo(6.7, .3).vib(6.7, .1).postgain(${N.hamBrs}).pan(.58).room(.22)`,
  perc: (s, N) => `note(${s.oto}).sound("sine").penv(5).pdecay(.02).noise(.12).velocity(${s.tsuyosa}).gate(1).adsr(.001, .14, 0, .06).lpf(1500).gain(${N.conga}).pan(.33).room(.14)`,
};
const neiro = (ky, haku) => { const dl = suu(haku * 0.75), N = NERAI, SI = synIro(ky), o = neiro0(ky, haku, dl, N, SI);
  if (ky?.K?.hammond) for (const g in HAMMOND) o[g] = (s) => HAMMOND[g](s, N, dl);
  return o; };
const neiro0 = (ky, haku, dl, N, SI) => { return {
  lyr: (s) => `note(${s.oto})${N.lyrOto}.velocity(${s.tsuyosa}).nudge(${s.zure}).penv(${s.suberi}).pdecay(${s.haya}).vib(5.6).vibmod(${s.yure}).gate(1).attack(${s.tachi}).release(${s.hanashi}).lpf(${N.lyrLpf}).lpq(${N.lyrQ}).lpenv(${s.akarusa}).lpattack(.04).lpdecay(.35).lpsustain(.75).gain(${N.lyrGain}).chorus(.25).pan(.56).delay(.2, ${dl}, .3).room(${s.hibiki})`,
  syn: (s) => `note(${s.oto})${SI.moto}.velocity(${s.tsuyosa}).nudge(${s.zure}).penv(${s.suberi}).pdecay(.04).vib(6).vibmod(${s.yure}).gate(1).attack(${s.tachi}).release(${s.hanashi})${SI.f}.lpenv(${s.akarusa}).lpattack(.005).lpdecay(.2).lpsustain(.6).gain(${suu(N.synGain * SI.g)}).pan(.62).delay(.18, ${dl}, .3).room(${s.hibiki})`,
  gtr: (s) => `note(${s.oto})${GTR_MOTO ?? `.sound("gm_electric_guitar_jazz")`}.begin(${s.hajime}).velocity(${s.tsuyosa}).nudge(${s.zure}).penv(${s.suberi}).pdecay(${s.haya}).panchor(${s.ikari}).vib(${s.furi}).vibmod(${s.yure}).gate(1).attack(${s.tachi})${GTR_ADSR ?? ""}.release(${s.hanashi})${GTR_HIZUMI?.replaceAll("$A", s.akarusa) ?? gtrHizumi(ky).replaceAll("$A", s.akarusa)}.postgain(${s.oshi}).chorus(${N.gtrChorus})${N.gtrSpace > 0 ? `.space(${N.gtrSpace}, ${N.gtrSpaceHz}, ${N.gtrSpaceMs})` : ""}.pan(.4).delay(.14, .32, .22).room(${s.hibiki}).bus(2)`,
  ep: (s) => `note(${s.oto}).sound("gm_epiano1").velocity(${s.tsuyosa}).nudge(${s.zure}).gate(1).release(${s.hanashi}).gain(${N.epGain}).chorus(.35).pan(.6).room(.2)`,
  pad: (s) => `note(${s.oto}).sound("supersaw").velocity(${s.tsuyosa}).gate(1).attack(.12).release(${s.hanashi}).lpf(1600).gain(${N.padGain}).pan(.5).room(.35)`,
  brs: (s) => `note(${s.oto}).sound("sawtooth").unison(3).detune(.12).spread(.6).velocity(${s.tsuyosa}).gate(1).adsr(.012, .12, .7, .07).lpf(1500).lpenv(2).lpattack(.01).lpdecay(.18).lpsustain(.5).gain(${N.brsGain}).pan(.58).room(.25)`,
  ...Object.fromEntries(["cut", "cut2", "cut3"].map(g => [g, (s) => `note(${s.oto}).sound("gtrE").velocity(${s.tsuyosa}).nudge(${s.zure}).gate(1).release(${s.hanashi}).hpf(260).lpf(${s.akarusa}).gain(1.2).set({ compressor: -30, compressorRatio: 6, compressorKnee: 8, compressorAttack: .002, compressorRelease: .12 }).postgain(${N.cutGain}).chorus(.4).pan(.3).room(.15)`])),
  bass: (s) => `note(${s.oto}).sound("${ky?.K?.slap === false ? "gm_electric_bass_finger" : "gm_slap_bass_1"}").velocity(${s.tsuyosa}).nudge(${s.zure}).gate(1).release(.05).gain(${N.bassGain}).lpf(3800).room(.04)`,
  kick: (s) => `sound(${s.oto}).velocity(${s.tsuyosa}).gain(${N.kick}).lpf(4000).room(.05)`,
  snare: (s) => `sound(${s.oto}).velocity(${s.tsuyosa}).gain(${N.snare}).pan(.47).room(.22)`,
  hat: (s) => `sound(${s.oto}).velocity(${s.tsuyosa}).nudge(${s.zure}).gain(${N.hat}).hpf(3000).pan(.42).room(.06)`,
  ride: (s) => `sound(${s.oto}).velocity(${s.tsuyosa}).gain(${N.ride}).hpf(600).pan(.6).room(.1)`,
  crash: (s) => `sound(${s.oto}).velocity(${s.tsuyosa}).gain(${N.crash}).pan(.55).room(.2)`,
  tom: (s) => `sound(${s.oto}).velocity(${s.tsuyosa}).gain(${N.tom}).pan(.55).room(.2)`,
  perc: (s) => `sound(${s.oto}).velocity(${s.tsuyosa}).gain(${N.perc}).pan(.35).room(.12)`,
}; };
const GTR_S = ["E2", "A2", "B2", "D3", "F3", "Gs3", "B4", "D5", "F5", "Gs5", "B5", "D6"];   // 2026-12-23 仮: Suno は 2 回とも B3〜G#4 を 1 オクターブ高く弾いたので、その音域の録音が無い(G#3 か B4 をずらして鳴る)
const GTR_OTO = { e2: "E2", a2: "A2", c3: "C3", fs3: "Fs3", a3: "A3", c4: "C4", fs4: "Fs4", a4: "A4", c5: "C5", ds5: "Ds5", a5: "A5", c6: "C6" };
// 輪(小節の並び)を walzer の曲の文字列にする。wa[楽器][小節番号] = その小節の音の並び
export function kaku(wa, bars, tempo, swing, dai = "Fusion", gtrBase = "audio/gtr/", ky = null) {
  const haku = 60 / tempo, gyou = [], NEIRO = neiro(ky, haku), KEYS = ["oto", "tsuyosa", "zure", "suberi", "yure", "hanashi", "haya", "akarusa", "tachi", "hajime", "oshi", "ikari", "furi", "hibiki"];
  for (const g of GAKKI) {
    const m = Object.fromEntries(KEYS.map(k => [k, []])), rm0 = ky?.K?.hammond && g === "syn" ? 0.22 : HIBIKI[g] ?? 0.2; let aru = false;
    for (let b = 0; b < bars; b++) { const es = wa[g]?.[b] || []; if (es.length) aru = true; const s = shousetsuMoji(es, rm0); for (const k of KEYS) m[k].push("[" + s[k] + "]"); }
    if (!aru) continue;
    gyou.push(`const ${g} = ${NEIRO[g](Object.fromEntries(Object.entries(m).map(([k, a]) => [k, '"<' + a.join(" ") + '>"'])))};`);
  }
  const na = gyou.map(l => l.split(" ")[1]);
  if (na.some(n => n === "gtr" || n.startsWith("cut"))) gyou.unshift(`samples(${JSON.stringify({ gtrE: Object.fromEntries(Object.entries(GTR_OTO).map(([k, f]) => [k, f + ".flac"])) })}, ${JSON.stringify(gtrBase)});`);
  if (GTR_MOTO?.includes('"gtrS"') && na.includes("gtr")) gyou.unshift(`samples(${JSON.stringify({ gtrS: Object.fromEntries(GTR_S.map(f => [f.toLowerCase(), f + ".flac"])) })}, ${JSON.stringify(gtrBase.replace(/gtr\/$/, "gtrs/"))});`);   // 試し: Suno の弾き直しから切り出したリードギターの録音(audio/gtrs)
  return `// ${dai}\n${gyou.join("\n")}\nexport default song({ title: ${JSON.stringify(dai)}, bpm: ${tempo}, bars: ${bars}, each: (t) => t.roomsize(2), master: { gain: 1.1, ceiling: -1 } }, { ${na.join(", ")} });\n`;
}
// 場面の音の並びを、小節ごとに分けて輪へ入れる
export function ireru(wa, tr, hajimeBar, nagasa, WA) {
  for (const g of GAKKI) { wa[g] ??= []; for (let b = 0; b < nagasa; b++) wa[g][mod(hajimeBar + b, WA)] = []; }
  for (const g of GAKKI) for (const e of tr[g] || []) { const b = Math.floor(e.t / 48); if (b < 0 || b >= nagasa) continue; wa[g][mod(hajimeBar + b, WA)].push({ ...e, t: e.t - b * 48 }); }
}
