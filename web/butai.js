// 立体のステージ。四つの楽器を奏者の側から見下ろす向きに置き、鳴っている音をそのまま楽器の上に映す。
// 向きの決まり: 奏者は +z 側に立って −z を向く。だからどの楽器も「左が低い音」で、寄っても引いても左右が入れ替わらない。
// (正面の客席から撮ると、鍵盤もビブラフォンも左右が逆になり、寄るときにカメラが楽器の真上で裏返る)
import * as T from "three";

const KURO = [1, 3, 6, 8, 10], kuro = (m) => KURO.includes(((m % 12) + 12) % 12);
const IRO = { ai: 0x0d2b52, yuka: 0x123a6b, kami: 0xf1ede2, shu: 0xff6a2b, ao: 0x7fc4ff, kin: 0xd8a84a, ki: 0x9a5524, sumi: 0x0a1626 };
const hasamu = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const BASHO = { vib: [-2.5, 0, 1.6], pno: [2.3, 0, 1.75], bass: [0.2, 0.75, -1.4], drums: [-2.7, 0, -2.3], org: [2.2, 0, 1.3], gtr: [-3.2, 0.7, 1.6], leslie: [3.1, 0, -1.0], sax: [-0.6, 0, 2.1] };
// 編成ごとに舞台へ出す楽器
const DERU = { quartet: ["vib", "pno", "bass", "drums"], trio: ["pno", "bass", "drums"], organ: ["org", "gtr", "drums", "leslie"], sax: ["sax", "pno", "bass", "drums"], fusionG: ["gtr", "org", "bass", "drums"], fusionL: ["sax", "gtr", "org", "bass", "drums"], fusionH: ["gtr", "org", "bass", "drums", "leslie"] };
// 視点: [見る点, カメラの位置]。寄りは「奏者の肩越し」
const SHITEN = {
  zen: { miru: [0.3, 0.6, -0.5], oku: [0.3, 5.0, 6.7] },
  zenOrgan: { miru: [0.1, 0.7, -0.2], oku: [0.1, 5.0, 7.0] },
  org: { miru: [2.2, 0.95, 1.25], oku: [2.2, 3.1, 3.6] },
  gtr: { miru: [-2.3, 1.4, 1.6], oku: [-2.3, 1.9, 5.0] },
  zenTrio: { miru: [0.9, 0.7, -0.9], oku: [0.9, 4.5, 5.9] },   // ビブラフォンのいない引き
  vib: { miru: [-2.5, 0.9, 1.45], oku: [-2.5, 3.5, 4.3] },
  sax: { miru: [-0.3, 1.15, 2.1], oku: [0.0, 1.9, 5.0] },
  pno: { miru: [2.3, 0.8, 1.6], oku: [2.3, 3.2, 3.95] },
  bass: { miru: [1.3, 1.6, -1.4], oku: [1.3, 2.1, 3.2] },
  drums: { miru: [-2.7, 0.85, -2.5], oku: [-2.7, 3.7, 1.3] },
};

// 手元のアップ: 押さえている所から見たカメラの位置(ソロの間に差し込む。2026-12-14 持ち主)
const APPU = { bass: [0.25, 0.2, 1.45], gtr: [0.2, 0.18, 1.1], org: [0, 0.5, 0.52], sax: [0.15, 0.08, 0.85] };
// 叩く先の動き: 前に叩いた所から次に叩く所へ先回りし、叩く瞬間に下りる(平面の図と同じ決まり)
function utsu(mine, tick, basho) {
  let mae = null, tsugi = null;
  for (const e of mine) { if (e.t <= tick) mae = e; else { tsugi = e; break; } }
  const pa = mae && basho(mae), pb = tsugi && basho(tsugi);
  if (pa && pb) { const haba = tsugi.t - mae.t, f = hasamu((tick - mae.t) / haba), s = f * f * (3 - 2 * f); return { p: pa.clone().lerp(pb, s), ue: Math.sin(Math.PI * f) * Math.min(1, haba / 10) }; }
  if (pb) { const f = hasamu(1 - (tsugi.t - tick) / 10); return { p: pb.clone(), ue: 1 - f * f }; }
  if (pa) return { p: pa.clone(), ue: Math.min(1, (tick - mae.t) / 8) };
  return null;
}
const bou = (nagasa, futosa, iro) => { const g = new T.CylinderGeometry(futosa, futosa * 1.25, nagasa, 10); g.rotateX(Math.PI / 2); g.translate(0, 0, nagasa / 2); return new T.Mesh(g, new T.MeshStandardMaterial({ color: iro, roughness: 0.6 })); };
const zai = (iro, o = {}) => new T.MeshStandardMaterial({ color: iro, roughness: 0.55, metalness: 0.1, ...o });

// ---- ビブラフォン: F3 から F6。手前が幹音、奥が派生音 ----
function tsukuruVib() {
  const g = new T.Group(), VL = 53, VH = 89, shiroi = []; for (let m = VL; m <= VH; m++) if (!kuro(m)) shiroi.push(m);
  const sp = 0.136, haba = shiroi.length * sp, ita = new Map();
  for (let m = VL; m <= VH; m++) {
    const k = kuro(m), x = (k ? shiroi.indexOf(m - 1) + 1 : shiroi.indexOf(m) + 0.5) * sp - haba / 2, f = (m - VL) / (VH - VL), len = (k ? 0.5 : 0.56) * (1 - f * 0.34);
    const z = k ? -0.12 - len / 2 : 0.12 + len / 2, y = k ? 0.95 : 0.9;
    const mat = new T.MeshStandardMaterial({ color: 0xe6dfca, roughness: 0.35, metalness: 0.25, emissive: IRO.shu, emissiveIntensity: 0 });
    const me = new T.Mesh(new T.BoxGeometry(sp * 0.8, 0.03, len), mat); me.position.set(x, y, z); g.add(me);
    const kuda = new T.Mesh(new T.CylinderGeometry(sp * 0.3, sp * 0.3, 0.62 * (1 - f * 0.7), 12), zai(IRO.kin, { metalness: 0.35, roughness: 0.4 })); kuda.position.set(x, y - 0.06 - kuda.geometry.parameters.height / 2, z); g.add(kuda);
    ita.set(m, { me, p: new T.Vector3(x, y + 0.02, z) });
  }
  const waku = zai(IRO.sumi, { roughness: 0.4 });
  for (const z of [-0.72, 0.0, 0.72]) { const b = new T.Mesh(new T.BoxGeometry(haba + 0.2, 0.04, 0.05), waku); b.position.set(0, 0.85, z); g.add(b); }
  for (const x of [-haba / 2 - 0.08, haba / 2 + 0.08]) { for (const z of [-0.7, 0.7]) { const b = new T.Mesh(new T.BoxGeometry(0.05, 0.86, 0.05), waku); b.position.set(x, 0.43, z); g.add(b); } const c = new T.Mesh(new T.BoxGeometry(0.05, 0.05, 1.45), waku); c.position.set(x, 0.85, 0); g.add(c); }
  const maretto = [IRO.ao, IRO.shu].map((c) => { const o = new T.Group(); o.add(bou(1.0, 0.012, 0xc9b48a)); const a = new T.Mesh(new T.SphereGeometry(0.05, 20, 14), zai(c, { roughness: 0.8, emissive: c, emissiveIntensity: 0.25 })); o.add(a); g.add(o); return o; });
  return { g, egaku(es, tick) {
    for (const v of ita.values()) v.k = 0;
    for (const e of es) { const dt = tick - e.t; if (dt >= 0 && dt < 60) for (const p of e.p) { const v = ita.get(p); if (v) v.k = Math.max(v.k, Math.exp(-dt / 16)); } }
    for (const v of ita.values()) { v.me.material.emissiveIntensity = v.k * 1.5; v.me.position.y = v.p.y - 0.02 - v.k * 0.006; }
    [0, 1].forEach((t) => {
      const mine = es.filter(e => e.te === t && ita.has(e.p[0])).sort((a, b) => a.t - b.t), u = utsu(mine, tick, (e) => ita.get(e.p[0]).p), o = maretto[t];
      const p = u ? u.p : new T.Vector3(t ? 0.35 : -0.35, 0.92, 0.4), ue = u ? u.ue : 1;
      o.position.set(p.x + (t ? 0.05 : -0.05) * ue, p.y + 0.05 + ue * 0.3, p.z);
      o.lookAt(g.localToWorld(new T.Vector3(p.x * 0.55 + (t ? 0.3 : -0.3), 1.25 + ue * 0.12, 1.35)));
    });
  } };
}

// ---- ピアノ: A0 から C8 の 88 鍵。和音は青、単音の旋律は朱 ----
function tsukuruPiano() {
  const g = new T.Group(), sp = 0.065, shiroi = []; for (let m = 21; m <= 108; m++) if (!kuro(m)) shiroi.push(m);
  const haba = shiroi.length * sp, ken = new Map();
  for (let m = 21; m <= 108; m++) {
    const k = kuro(m), x = (k ? shiroi.indexOf(m - 1) + 1 : shiroi.indexOf(m) + 0.5) * sp - haba / 2;
    const mat = new T.MeshStandardMaterial({ color: k ? 0x10151c : IRO.kami, roughness: k ? 0.35 : 0.5, emissive: 0x000000, emissiveIntensity: 1 });
    const me = new T.Mesh(k ? new T.BoxGeometry(sp * 0.58, 0.05, 0.3) : new T.BoxGeometry(sp * 0.92, 0.05, 0.48), mat);
    me.position.set(x, k ? 0.82 : 0.78, k ? -0.09 : 0); g.add(me); ken.set(m, { me, y: me.position.y, k: 0, iro: new T.Color(0), moto: mat.color.clone() });
  }
  const kuroi = zai(0x070b12, { roughness: 0.25, metalness: 0.3 });
  const s = new T.Shape(), w = haba / 2 + 0.14;            // 上から見た形。低音側(左)の辺が長い
  s.moveTo(-w, 0); s.lineTo(w, 0); s.lineTo(w, 1.25); s.bezierCurveTo(w, 2.1, 0.5, 2.0, 0.1, 2.7); s.bezierCurveTo(-0.3, 3.4, -w, 3.5, -w, 2.9); s.closePath();
  const dou = new T.ExtrudeGeometry(s, { depth: 0.34, bevelEnabled: false }); dou.rotateX(-Math.PI / 2);
  const d = new T.Mesh(dou, kuroi); d.position.set(0, 0.62, -0.27); g.add(d);
  const futa = new T.Mesh(new T.ExtrudeGeometry(s, { depth: 0.025, bevelEnabled: false }).rotateX(-Math.PI / 2), zai(0x0b1220, { roughness: 0.15, metalness: 0.5 })); futa.position.set(0, 0.965, -0.27); g.add(futa);
  const tana = new T.Mesh(new T.BoxGeometry(haba + 0.28, 0.14, 0.56), kuroi); tana.position.set(0, 0.68, 0.0); g.add(tana);
  const ura = new T.Mesh(new T.BoxGeometry(haba + 0.28, 0.2, 0.06), kuroi); ura.position.set(0, 0.86, -0.27); g.add(ura);
  for (const [x, z] of [[-w + 0.15, 0.1], [w - 0.15, 0.1], [-w + 0.4, -2.9]]) { const a = new T.Mesh(new T.CylinderGeometry(0.06, 0.045, 0.62, 12), kuroi); a.position.set(x, 0.31, z); g.add(a); }
  const AO = new T.Color(IRO.ao), SHU = new T.Color(IRO.shu);
  return { g, egaku(es, tick, dt) {
    const osu = new Map();
    for (const e of es) { const nagasa = e.nagai ? 200 : Math.max(e.d, 3); if (tick >= e.t && tick < e.t + nagasa) for (const p of e.p) osu.set(p, e.p.length > 1 ? AO : SHU); }
    for (const [m, v] of ken) { const c = osu.get(m), mato = c ? 1 : 0; v.k += (mato - v.k) * Math.min(1, dt * (c ? 40 : 14)); if (c) v.iro.copy(c);
      v.me.position.y = v.y - 0.022 * v.k; v.me.material.color.copy(v.moto).lerp(v.iro, v.k); v.me.material.emissive.copy(v.iro).multiplyScalar(v.k * 0.7); }
  } };
}

// ---- ウッドベース: 正面を見せて立てる。押さえる指が指板を上下し、はじいた弦がふくらむ ----
function tsukuruBass() {
  const g = new T.Group(), ki = zai(IRO.ki, { roughness: 0.45 }), kuroi = zai(0x120c08, { roughness: 0.4 });
  const s = new T.Shape(), ten = [[0, 0], [0.3, 0.04], [0.43, 0.3], [0.33, 0.58], [0.27, 0.72], [0.34, 0.9], [0.3, 1.08], [0.12, 1.2], [0, 1.22]];
  s.moveTo(0, 0); s.splineThru(ten.slice(1).map(([x, y]) => new T.Vector2(x, y))); s.splineThru(ten.slice(0, -1).reverse().map(([x, y]) => new T.Vector2(-x, y)));
  const dou = new T.Mesh(new T.ExtrudeGeometry(s, { depth: 0.2, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2 }), ki); dou.position.set(0, 0.16, -0.2); g.add(dou);
  const NUT = 2.2, KOMA = 0.6, L = NUT - KOMA, Z = 0.1;         // 弦の両端の高さ
  const shiban = new T.Mesh(new T.BoxGeometry(0.11, 1.18, 0.03), kuroi); shiban.position.set(0, NUT - 0.59, Z - 0.03); g.add(shiban);
  const sao = new T.Mesh(new T.BoxGeometry(0.07, 0.95, 0.07), ki); sao.position.set(0, NUT - 0.42, Z - 0.08); g.add(sao);
  const atama = new T.Mesh(new T.BoxGeometry(0.09, 0.3, 0.07), ki); atama.position.set(0, NUT + 0.15, Z - 0.08); g.add(atama);
  const maki = new T.Mesh(new T.CylinderGeometry(0.06, 0.06, 0.1, 16).rotateZ(Math.PI / 2), ki); maki.position.set(0, NUT + 0.33, Z - 0.08); g.add(maki);
  const koma = new T.Mesh(new T.BoxGeometry(0.2, 0.03, 0.1), zai(0xd9c49a)); koma.position.set(0, KOMA, Z - 0.05); g.add(koma);
  const o = new T.Mesh(new T.BoxGeometry(0.1, 0.36, 0.02), kuroi); o.position.set(0, KOMA - 0.25, Z - 0.07); g.add(o);
  const ashi = new T.Mesh(new T.CylinderGeometry(0.012, 0.012, 0.18, 8), zai(0x888888, { metalness: 0.8 })); ashi.position.set(0, 0.08, -0.1); g.add(ashi);
  // 弦: 向かって左から E A D G(奏者から見た並びを正面に返したもの)
  const GEN = [28, 33, 38, 43], gen = GEN.map((_, i) => { const x = (i - 1.5) * 0.028, me = new T.Mesh(new T.CylinderGeometry(0.0035 + (3 - i) * 0.0012, 0.0035 + (3 - i) * 0.0012, L, 6), zai(IRO.kami, { metalness: 0.6, roughness: 0.3, emissive: IRO.shu, emissiveIntensity: 0 }));
    me.position.set(x, KOMA + L / 2, Z); g.add(me); return { me, x }; });
  const lens = new T.Shape(); lens.moveTo(0, 0); for (let k = 1; k <= 24; k++) lens.lineTo(Math.sin(Math.PI * k / 24), k / 24); for (let k = 23; k >= 0; k--) lens.lineTo(-Math.sin(Math.PI * k / 24), k / 24);
  const yure = new T.Mesh(new T.ShapeGeometry(lens), new T.MeshBasicMaterial({ color: IRO.shu, transparent: true, opacity: 0.55, side: T.DoubleSide, depthWrite: false })); yure.visible = false; g.add(yure);
  const yubi = new T.Mesh(new T.SphereGeometry(0.038, 18, 12), zai(IRO.shu, { emissive: IRO.shu, emissiveIntensity: 0.5 })); g.add(yubi);
  const hajiku = new T.Mesh(new T.SphereGeometry(0.034, 18, 12), zai(IRO.ao, { emissive: IRO.ao, emissiveIntensity: 0.4 })); g.add(hajiku);
  g.scale.setScalar(1.3);
  let maeY = NUT - 0.3, maeX = 0;
  return { g, egaku(es, tick, dt) {
    let ima = null; for (const e of es) if (e.t <= tick && tick < e.t + Math.max(e.d, 6) && (!ima || e.t > ima.t)) ima = e;
    const tsugi = es.filter(e => e.t > tick).sort((a, b) => a.t - b.t)[0], doko = (e) => { const p = e.p[0]; let i = 3; while (i > 0 && p < GEN[i]) i--; if (p - GEN[i] > 9 && i < 3) i++; return { i, n: Math.max(0, p - GEN[i]) }; };
    let k = 0, sen = -1, yy = maeY, xx = maeX;
    if (ima) { const a = doko(ima); sen = a.i; k = Math.exp(-(tick - ima.t) / 7) * ima.v; yy = NUT - L * (1 - Math.pow(2, -a.n / 12)) + (a.n ? 0.03 : 0.02); xx = gen[a.i].x; }
    else if (tsugi && tsugi.t - tick < 8) { const a = doko(tsugi); yy = NUT - L * (1 - Math.pow(2, -a.n / 12)) + 0.03; xx = gen[a.i].x; }
    maeY += (yy - maeY) * Math.min(1, dt * 22); maeX += (xx - maeX) * Math.min(1, dt * 22);
    yubi.position.set(maeX, maeY, Z + 0.03);
    gen.forEach((s, i) => { s.me.material.emissiveIntensity = i === sen ? 0.4 + k * 1.6 : 0; });
    if (sen >= 0 && k > 0.03) { const nagasa = maeY - KOMA; yure.visible = true; yure.position.set(gen[sen].x, KOMA, Z + 0.004); yure.scale.set(0.004 + 0.03 * k, nagasa, 1); yure.material.opacity = 0.35 + 0.3 * Math.abs(Math.sin(tick * 2.6)); }
    else yure.visible = false;
    const hx = sen >= 0 ? gen[sen].x : maeX, hiku = ima ? Math.exp(-(tick - ima.t) / 3) : 0;
    hajiku.position.set(hx + 0.035 - hiku * 0.03, NUT - 1.22, Z + 0.035);
  } };
}

// ---- ハモンドオルガン: 上の鍵盤が右手(旋律は朱、和音は青)、下の鍵盤が左手のベース。隣にレスリー ----
function tsukuruOrgan() {
  const g = new T.Group(), sp = 0.065, LO = 36, HI = 96, shiroi = []; for (let m = LO; m <= HI; m++) if (!kuro(m)) shiroi.push(m);
  const haba = shiroi.length * sp, ki = zai(0x6b3a1c, { roughness: 0.5 }), kuroi = zai(0x120c08, { roughness: 0.4 });
  const dan = (y, z) => { const ken = new Map();
    for (let m = LO; m <= HI; m++) { const k = kuro(m), x = (k ? shiroi.indexOf(m - 1) + 1 : shiroi.indexOf(m) + 0.5) * sp - haba / 2;
      const mat = new T.MeshStandardMaterial({ color: k ? 0x10151c : IRO.kami, roughness: k ? 0.35 : 0.5, emissive: 0x000000 });
      const me = new T.Mesh(k ? new T.BoxGeometry(sp * 0.58, 0.045, 0.22) : new T.BoxGeometry(sp * 0.92, 0.045, 0.36), mat); me.position.set(x, k ? y + 0.035 : y, k ? z - 0.07 : z); g.add(me);
      ken.set(m, { me, y: me.position.y, k: 0, iro: new T.Color(0), moto: mat.color.clone() }); }
    return ken; };
  const ue = dan(1.0, -0.2), shita = dan(0.88, 0.16);
  const hako = (w, h, d, x, y, z, m = ki) => { const o = new T.Mesh(new T.BoxGeometry(w, h, d), m); o.position.set(x, y, z); g.add(o); return o; };
  hako(haba + 0.3, 0.8, 0.95, 0, 0.42, -0.1); hako(0.1, 0.42, 0.95, -haba / 2 - 0.1, 0.98, -0.1); hako(0.1, 0.42, 0.95, haba / 2 + 0.1, 0.98, -0.1);
  hako(haba + 0.1, 0.1, 0.4, 0, 0.82, 0.16, kuroi); hako(haba + 0.1, 0.1, 0.4, 0, 0.94, -0.2, kuroi); hako(haba + 0.3, 0.42, 0.08, 0, 0.98, -0.56);
  const ita = hako(haba + 0.1, 0.02, 0.24, 0, 1.1, -0.44, kuroi); ita.rotation.x = 0.5;
  [0x5a2d12, 0x5a2d12, IRO.kami, IRO.kami, 0x15191f, IRO.kami, 0x15191f, 0x15191f, IRO.kami].forEach((c, i) => { for (const [x0, deru] of [[-0.75, [8, 8, 8, 0, 0, 0, 0, 0, 0]], [0.2, [8, 8, 8, 8, 0, 0, 0, 0, 4]]]) {   // ドローバー 2 組(右手用と伴奏用)
    const d = hako(0.035, 0.03, 0.06 + deru[i] * 0.012, x0 + i * 0.05, 1.13, -0.42 + deru[i] * 0.005, zai(c)); d.rotation.x = 0.5; } });
  for (let i = 0; i < 13; i++) { const k = [1, 3, 6, 8, 10].includes(i % 12); hako(0.07, 0.04, k ? 0.3 : 0.55, (i - 6) * 0.11, k ? 0.1 : 0.06, k ? 0.5 : 0.62, k ? kuroi : zai(0xc9a26a)); }   // 足鍵盤(飾り)
  const AO = new T.Color(IRO.ao), SHU = new T.Color(IRO.shu), KAMI = new T.Color(0xffd08a);
  const osu = (ken, map, dt) => { for (const [m, v] of ken) { const c = map.get(m), mato = c ? 1 : 0; v.k += (mato - v.k) * Math.min(1, dt * (c ? 40 : 14)); if (c) v.iro.copy(c);
    v.me.position.y = v.y - 0.018 * v.k; v.me.material.color.copy(v.moto).lerp(v.iro, v.k); v.me.material.emissive.copy(v.iro).multiplyScalar(v.k * 0.7); } };
  return { g, egaku(m, tick, dt) {
    const a = new Map(), b = new Map();
    for (const e of [...m("org"), ...m("orgL")]) if (tick >= e.t && tick < e.t + Math.max(e.d, 3)) for (const p of e.p) a.set(p, e.p.length > 1 ? AO : SHU);
    for (const e of m("orgB")) if (tick >= e.t && tick < e.t + Math.max(e.d, 3)) for (const p of e.p) b.set(p < LO ? p + 12 : p, KAMI);   // 鍵盤より低い音は 1 オクターブ上の鍵で示す
    osu(ue, a, dt); osu(shita, b, dt);
  } };
}
// レスリー: 上の窓の中で回るホーン
// テナーサックス: スタンドに立てて置く。管は首・胴・U 字・朝顔の順に太くなる。鳴っている間は朝顔の内側と、押さえている鍵が灯る
function tsukuruSax() {
  const g = new T.Group(), hon = new T.Group(), kin = () => new T.MeshStandardMaterial({ color: IRO.kin, roughness: 0.28, metalness: 0.7, emissive: IRO.shu, emissiveIntensity: 0 }), kuroi = zai(0x0c0d10, { roughness: 0.5 }), tetsu = zai(0x1a1f27, { roughness: 0.5, metalness: 0.5 });
  const kuda = (ten, futosa, bun = 24) => { const m = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(ten.map(p => new T.Vector3(...p))), bun, futosa, 14, false), kin()); hon.add(m); return m; };
  kuda([[-0.26, 1.50, 0], [-0.16, 1.56, 0], [-0.05, 1.56, 0], [0.0, 1.47, 0]], 0.017);                          // 首
  kuda([[0.0, 1.49, 0], [0.01, 1.2, 0], [0.03, 0.9, 0]], 0.03, 12); kuda([[0.03, 0.92, 0], [0.05, 0.62, 0], [0.07, 0.42, 0]], 0.043, 12);   // 胴(下ほど太い)
  kuda([[0.07, 0.44, 0], [0.09, 0.30, 0], [0.19, 0.24, 0], [0.29, 0.31, 0], [0.31, 0.46, 0]], 0.056);          // U 字
  kuda([[0.31, 0.44, 0], [0.32, 0.62, 0], [0.34, 0.76, 0]], 0.064, 10);
  const asagao = new T.Mesh(new T.CylinderGeometry(0.15, 0.064, 0.2, 28, 1, true), new T.MeshStandardMaterial({ color: IRO.kin, roughness: 0.28, metalness: 0.7, side: T.DoubleSide, emissive: IRO.shu, emissiveIntensity: 0 })); asagao.position.set(0.355, 0.86, 0); asagao.rotation.z = -0.12; hon.add(asagao);
  const kuchi = new T.Mesh(new T.CylinderGeometry(0.014, 0.02, 0.13, 12).rotateZ(Math.PI / 2 - 0.25), kuroi); kuchi.position.set(-0.31, 1.485, 0); hon.add(kuchi);
  const kagi = []; for (let i = 0; i < 9; i++) { const y = 1.36 - i * 0.105, x = 0.005 + (1.47 - y) * 0.062, o = new T.Mesh(new T.CylinderGeometry(i < 6 ? 0.024 : 0.032, i < 6 ? 0.024 : 0.032, 0.012, 16).rotateX(Math.PI / 2), kin()); o.position.set(x, y, 0.036 + (i < 6 ? 0 : 0.012)); hon.add(o); kagi.push(o); }
  hon.rotation.z = 0.2; hon.position.set(-0.1, 0.02, 0); hon.scale.setScalar(1.12); g.add(hon);
  const bo = (x1, y1, z1, x2, y2, z2, f = 0.012) => { const a = new T.Vector3(x1, y1, z1), b = new T.Vector3(x2, y2, z2), m = new T.Mesh(new T.CylinderGeometry(f, f, a.distanceTo(b), 8), tetsu); m.position.copy(a).add(b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), b.clone().sub(a).normalize()); g.add(m); };
  for (const k of [0, 1, 2]) { const a = k * 2.094 + 0.5; bo(0, 0.2, 0, Math.cos(a) * 0.36, 0.02, Math.sin(a) * 0.36); } bo(0, 0.2, 0, 0, 0.62, 0, 0.014); bo(0, 0.62, 0, -0.12, 0.9, 0); bo(0, 0.4, 0, 0.2, 0.36, 0);   // スタンド
  let hikari = 0;
  return { g, egaku(m, tick, dt) { const es = m("sax"), e = es.find(x => tick >= x.t && tick < x.t + x.d); hikari += ((e ? 1 : 0) - hikari) * Math.min(1, dt * 14);
    asagao.material.emissiveIntensity = hikari * 0.9; const p = e ? e.p[0] : 0;
    kagi.forEach((o, i) => { const osu = e && i <= Math.max(0, Math.min(8, Math.round((72 - p) / 3))); o.material.emissiveIntensity += ((osu ? 0.9 : 0) - o.material.emissiveIntensity) * Math.min(1, dt * 18); }); } };
}
function tsukuruLeslie() {
  const g = new T.Group(), ki = zai(0x6b3a1c, { roughness: 0.5 }), kuroi = zai(0x0c0806, { roughness: 0.6 });
  const hako = (w, h, d, x, y, z, m = ki) => { const o = new T.Mesh(new T.BoxGeometry(w, h, d), m); o.position.set(x, y, z); g.add(o); return o; };
  hako(0.95, 1.0, 0.7, 0, 0.5, 0); hako(0.95, 0.08, 0.7, 0, 1.56, 0); for (const [x, z] of [[-0.44, -0.31], [0.44, -0.31], [-0.44, 0.31], [0.44, 0.31]]) hako(0.07, 0.48, 0.07, x, 1.26, z);
  hako(0.8, 0.44, 0.02, 0, 1.26, -0.3, kuroi); for (let i = 0; i < 4; i++) hako(0.8, 0.03, 0.03, 0, 0.3 + i * 0.16, 0.36, kuroi);
  const mawaru = new T.Group(); mawaru.position.set(0, 1.26, 0); g.add(mawaru);
  for (const s of [1, -1]) { const h = new T.Mesh(new T.CylinderGeometry(0.13, 0.03, 0.3, 20, 1, true).rotateZ(-s * Math.PI / 2), new T.MeshStandardMaterial({ color: IRO.kin, roughness: 0.35, metalness: 0.4, side: T.DoubleSide, emissive: IRO.shu, emissiveIntensity: s > 0 ? 0.5 : 0 })); h.position.set(s * 0.2, 0.03, 0); h.rotation.z = s * 0.3; mawaru.add(h); }   // 口は外向きで、少し上を向く
  return { g, egaku(m, tick, dt) { const naru = [...m("org"), ...m("orgL"), ...m("syn")].some(e => tick >= e.t && tick < e.t + e.d); this.haya = (this.haya ?? 0.4) + ((naru ? 1.8 : 0.35) - (this.haya ?? 0.4)) * Math.min(1, dt * 1.2); mawaru.rotation.y += this.haya * 2 * Math.PI * dt; } };
}
// ---- ギター(フルアコ): 正面を見せて立てる。押さえている所に印、はじいた弦が光る ----
function tsukuruGuitar() {
  const g = new T.Group(), ki = zai(0xa4551a, { roughness: 0.28 }), kuroi = zai(0x140d08, { roughness: 0.4 });
  const NUT = 1.06, KOMA = 0.21, L = NUT - KOMA, Z = 0.03, OPEN = [40, 45, 50, 55, 59, 64];
  // 胴: シングルカッタウェイのフルアコ。高音弦の側(+x、構えると下になる側)の肩をえぐり、f 字孔とピックガードを付ける
  const V = (x, y) => new T.Vector2(x, y), s = new T.Shape();
  s.moveTo(0, 0); s.splineThru([V(0.19, 0.02), V(0.255, 0.14), V(0.215, 0.27), V(0.19, 0.33), V(0.2, 0.4), V(0.175, 0.475)]);     // 高音側: 下のふくらみ、くびれ、角の先まで
  s.bezierCurveTo(0.14, 0.395, 0.06, 0.39, 0.04, 0.47); s.lineTo(0.04, 0.535); s.lineTo(-0.04, 0.535);                            // えぐり(丸い角のカッタウェイ)からネックの付け根へ
  s.splineThru([V(-0.13, 0.5), V(-0.2, 0.42), V(-0.19, 0.33), V(-0.215, 0.27), V(-0.255, 0.14), V(-0.19, 0.02), V(0, 0)]);        // 低音側は丸い肩のまま
  const dou = new T.Mesh(new T.ExtrudeGeometry(s, { depth: 0.08, bevelEnabled: true, bevelSize: 0.01, bevelThickness: 0.014, bevelSegments: 3 }), ki); dou.position.set(0, 0.05, -0.09); g.add(dou);
  { const ana = new T.MeshBasicMaterial({ color: 0x0a0604 }), TOP = 0.0045;
    for (const m of [-1, 1]) {                                                                                                    // f 字孔: 細い S 字の筋と両端の丸
      const f = new T.Shape(); f.moveTo(0.004, -0.075); f.bezierCurveTo(0.03, -0.03, -0.022, 0.03, 0.004, 0.075); f.lineTo(-0.004, 0.075); f.bezierCurveTo(-0.03, 0.03, 0.022, -0.03, -0.004, -0.075); f.closePath();
      const me = new T.Mesh(new T.ShapeGeometry(f), ana); me.position.set(m * 0.135, 0.3, TOP); me.scale.x = m; me.rotation.z = m * 0.08; g.add(me);
      for (const [dx, dy] of [[0.012, -0.078], [-0.012, 0.078]]) { const maru = new T.Mesh(new T.CircleGeometry(0.009, 14), ana); maru.position.set(m * (0.135 + dx), 0.3 + dy, TOP); g.add(maru); } }
    const pg = new T.Shape(); pg.moveTo(0.04, 0.5); pg.lineTo(0.075, 0.47); pg.quadraticCurveTo(0.125, 0.4, 0.1, 0.3); pg.lineTo(0.045, 0.32); pg.closePath();   // 浮かせたピックガード
    const guard = new T.Mesh(new T.ExtrudeGeometry(pg, { depth: 0.004, bevelEnabled: false }), zai(0x1a0f0a, { roughness: 0.25 })); guard.position.set(0, 0, Z - 0.012); g.add(guard);
    for (const [x, y] of [[0.17, 0.16], [0.13, 0.1]]) { const tsumami = new T.Mesh(new T.CylinderGeometry(0.012, 0.014, 0.014, 16).rotateX(Math.PI / 2), zai(0xd9b46a, { metalness: 0.5, roughness: 0.35 })); tsumami.position.set(x, y, TOP + 0.007); g.add(tsumami); } }
  const hako = (w, h, d, x, y, z, m) => { const o = new T.Mesh(new T.BoxGeometry(w, h, d), m); o.position.set(x, y, z); g.add(o); return o; };
  hako(0.06, 0.62, 0.012, 0, NUT - 0.31, Z - 0.012, kuroi); hako(0.05, 0.52, 0.03, 0, NUT - 0.26, Z - 0.035, ki);
  // ヘッド: 先へ広がる板を少し後ろへ倒し、糸巻きを左右に 3 つずつ。弦はナットから各ポストへ
  { const hs = new T.Shape(); hs.moveTo(-0.03, 0); hs.lineTo(0.03, 0); hs.lineTo(0.046, 0.05); hs.lineTo(0.05, 0.17); hs.quadraticCurveTo(0.03, 0.2, 0, 0.185); hs.quadraticCurveTo(-0.03, 0.2, -0.05, 0.17); hs.lineTo(-0.046, 0.05); hs.closePath();
    const head = new T.Group(); head.position.set(0, NUT, Z - 0.012); head.rotation.x = -0.2; g.add(head);
    head.add(new T.Mesh(new T.ExtrudeGeometry(hs, { depth: 0.016, bevelEnabled: false }).translate(0, 0, -0.016), kuroi));
    const kin = zai(0xc9cdd2, { metalness: 0.8, roughness: 0.3 }), tsumami = zai(IRO.kami, { roughness: 0.4 });
    for (let i = 0; i < 6; i++) { const hidari = i < 3, k = hidari ? i : 5 - i, x = (hidari ? -1 : 1) * 0.026, y = 0.045 + k * 0.045;
      const post = new T.Mesh(new T.CylinderGeometry(0.004, 0.004, 0.014, 8).rotateX(Math.PI / 2), kin); post.position.set(x, y, 0.006); head.add(post);
      const jiku = new T.Mesh(new T.CylinderGeometry(0.0025, 0.0025, 0.03, 6).rotateZ(Math.PI / 2), kin); jiku.position.set(x + (hidari ? -0.026 : 0.026), y, -0.01); head.add(jiku);
      const t = new T.Mesh(new T.SphereGeometry(0.009, 10, 8), tsumami); t.scale.set(0.6, 1.3, 1); t.position.set(x + (hidari ? -0.044 : 0.044), y, -0.01); head.add(t);
      const x0 = (i - 2.5) * 0.0095, len = Math.hypot(x - x0, y), ito = new T.Mesh(new T.CylinderGeometry(0.0012, 0.0012, len, 4), kin); ito.position.set((x + x0) / 2, y / 2, 0.004); ito.rotation.z = Math.atan2(x0 - x, y); head.add(ito); }
    hako(0.062, 0.008, 0.008, 0, NUT + 0.002, Z - 0.002, zai(IRO.kami)); }
  hako(0.09, 0.012, 0.02, 0, KOMA, Z - 0.01, zai(0x9aa3ad, { metalness: 0.8 })); hako(0.07, 0.035, 0.012, 0, 0.38, Z - 0.008, zai(0x9aa3ad, { metalness: 0.8 })); hako(0.05, 0.12, 0.012, 0, 0.11, Z - 0.008, zai(0x9aa3ad, { metalness: 0.8 }));
  const fy = (n) => NUT - L * (1 - Math.pow(2, -n / 12));
  for (let n = 1; n <= 15; n++) hako(0.06, 0.003, 0.004, 0, fy(n), Z - 0.004, zai(0xc8c8c8, { metalness: 0.8 }));
  for (const n of [3, 5, 7, 9, 12]) { const o = new T.Mesh(new T.CircleGeometry(0.006, 12), new T.MeshBasicMaterial({ color: IRO.kami })); o.position.set(0, (fy(n) + fy(n - 1)) / 2, Z - 0.0055); g.add(o); }
  const gen = OPEN.map((_, i) => { const x = (i - 2.5) * 0.0095, me = new T.Mesh(new T.CylinderGeometry(0.0016, 0.0016, L, 5), zai(IRO.kami, { metalness: 0.6, roughness: 0.3, emissive: IRO.shu, emissiveIntensity: 0 })); me.position.set(x, KOMA + L / 2, Z); g.add(me); return { me, x, k: 0 }; });
  const yubi = OPEN.map(() => { const o = new T.Mesh(new T.SphereGeometry(0.011, 14, 10), zai(IRO.shu, { emissive: IRO.shu, emissiveIntensity: 0.6 })); o.visible = false; g.add(o); return o; });
  g.scale.setScalar(2.0); g.rotation.z = -0.9;      // 立てずに、構えたときの斜めの向き(ヘッドが右上)
  // 音を弦とフレットに割り振る。単音は 5 フレット前後のポジション、和音は上の音から高い弦へ順に
  const oku = (ps) => { const a = [...ps].sort((x, y) => y - x), out = []; let sen = 5;
    if (a.length === 1) { let yoi = null; for (let i = 0; i < 6; i++) { const n = a[0] - OPEN[i]; if (n < 0 || n > 15) continue; const d = Math.abs(n - 6); if (!yoi || d < yoi.d) yoi = { i, n, d }; } return yoi ? [yoi] : []; }
    const ue = a[0] - OPEN[5]; if (ue < 3 && a[0] - OPEN[4] <= 15) sen = 4;           // 上の音が 1 弦の低い所なら 2 弦から
    for (const p of a) { while (sen >= 0 && (p - OPEN[sen] < 0 || p - OPEN[sen] > 15)) sen--; if (sen < 0) break; out.push({ i: sen, n: p - OPEN[sen] }); sen--; }
    return out; };
  return { g, egaku(m, tick, dt) {
    let ima = null; for (const e of m("gtr")) if (e.t <= tick && tick < e.t + Math.max(e.d, 5) && (!ima || e.t > ima.t)) ima = e;
    const oto = ima ? oku(ima.p) : [], k = ima ? Math.exp(-(tick - ima.t) / 8) : 0;
    gen.forEach((s) => { s.k = 0; }); yubi.forEach((o) => { o.visible = false; });
    oto.forEach((o, j) => { gen[o.i].k = 0.3 + k * 1.5; const y = o.n ? (fy(o.n) + fy(o.n - 1)) / 2 : NUT + 0.006; yubi[j].visible = true; yubi[j].position.set(gen[o.i].x, y, Z + 0.008); yubi[j].scale.setScalar(o.n ? 1 : 0.6); });
    gen.forEach((s) => { s.me.material.emissiveIntensity = s.k; s.me.scale.x = s.me.scale.z = 1 + s.k * 1.2; });
  } };
}

// ---- ドラム: 奏者から見た並び。左にハイハットとスネア、右にフロアタムとライド ----
function tsukuruDrums() {
  const g = new T.Group(), dou = zai(IRO.ai, { roughness: 0.35, metalness: 0.4, color: 0x1d4f8f }), kawa = () => new T.MeshStandardMaterial({ color: IRO.kami, roughness: 0.7, emissive: IRO.shu, emissiveIntensity: 0 }), kane = () => new T.MeshStandardMaterial({ color: IRO.kin, roughness: 0.35, metalness: 0.4, emissive: 0xffc878, emissiveIntensity: 0, side: T.DoubleSide });
  const tetsu = zai(0x9aa3ad, { metalness: 0.9, roughness: 0.3 }), bu = {};
  const taiko = (na, r, h, x, y, z, rx = 0, rz = 0) => { const o = new T.Group(); o.add(new T.Mesh(new T.CylinderGeometry(r, r, h, 32, 1, true), dou));
    const fuchi = new T.Mesh(new T.TorusGeometry(r, 0.012, 8, 40).rotateX(Math.PI / 2), tetsu); fuchi.position.y = h / 2; o.add(fuchi);
    const k = new T.Mesh(new T.CircleGeometry(r * 0.985, 40).rotateX(-Math.PI / 2), kawa()); k.position.y = h / 2; o.add(k);
    o.position.set(x, y, z); o.rotation.set(rx, 0, rz); g.add(o); bu[na] = { o, hikaru: k.material, p: new T.Vector3(0, h / 2 + 0.01, r * 0.2), k: 0, taiko: true }; return o; };
  const shinbaru = (na, r, x, y, z, rx = 0, rz = 0) => { const o = new T.Group(), m = kane(); const s = new T.Mesh(new T.CylinderGeometry(r * 0.16, r, r * 0.09, 40, 1, true), m); o.add(s);
    const kasa = new T.Mesh(new T.SphereGeometry(r * 0.17, 20, 8, 0, 7, 0, Math.PI / 2), m); kasa.position.y = r * 0.02; o.add(kasa);
    o.position.set(x, y, z); o.rotation.set(rx, 0, rz); g.add(o);
    const a = new T.Mesh(new T.CylinderGeometry(0.012, 0.012, y, 8), tetsu); a.position.set(x, y / 2, z); g.add(a);
    bu[na] = { o, hikaru: m, p: new T.Vector3(0, r * 0.05, r * 0.6), k: 0, rx, rz, yure: 0 }; return o; };
  const kick = taiko("kickSoft", 0.42, 0.4, 0, 0.44, -0.55, Math.PI / 2);        // 打面を奏者に向ける
  void kick; taiko("snareSoft", 0.26, 0.15, -0.52, 0.66, 0.2, 0.06); taiko("ht", 0.2, 0.2, -0.26, 1.0, -0.42, 0.3); taiko("mt", 0.22, 0.22, 0.26, 1.0, -0.42, 0.3); taiko("lt", 0.3, 0.42, 0.78, 0.52, 0.22, 0.03);
  shinbaru("hh", 0.25, -1.02, 0.9, 0.05); const shita = new T.Mesh(new T.CylinderGeometry(0.25, 0.04, 0.022, 40, 1, true), kane()); shita.position.set(-1.02, 0.86, 0.05); g.add(shita);
  shinbaru("rd", 0.38, 1.02, 1.08, -0.42, 0.22, -0.1); shinbaru("cr", 0.32, -0.8, 1.32, -0.62, 0.2, 0.12);
  const isu = new T.Mesh(new T.CylinderGeometry(0.22, 0.22, 0.07, 24), zai(IRO.sumi)); isu.position.set(0, 0.55, 0.95); g.add(isu);
  const bachi = [0, 1].map(() => { const o = new T.Group(); o.add(bou(0.72, 0.011, 0xe2cfa0)); g.add(o); return o; });
  const TE = { rd: 1, cr: 1, lt: 1, mt: 1, snareSoft: 0, ht: 0 }, saki = (e) => { const b = bu[e.p]; return b.o.localToWorld(b.p.clone()).sub(g.getWorldPosition(new T.Vector3())); };
  return { g, egaku(mado, tick, dt) {
    for (const b of Object.values(bu)) b.k = 0;
    const tataku = [];
    for (const na of ["ride", "hat", "kick", "snare", "tom", "crash"]) for (const e of mado(na)) { const b = bu[e.p]; if (!b) continue;
      const d = tick - e.t; if (d >= 0 && d < 30) b.k = Math.max(b.k, Math.exp(-d / (b.taiko ? 4 : 9)) * (0.35 + e.v * 0.65));
      if (e.p in TE) tataku.push(e); }
    for (const [na, b] of Object.entries(bu)) { b.hikaru.emissiveIntensity = b.k * (b.taiko ? 1.3 : 0.9);
      if (!b.taiko && na !== "hh") { b.o.rotation.x = b.rx + Math.sin(tick * 1.9) * 0.1 * b.k; b.o.rotation.z = b.rz + Math.cos(tick * 1.4) * 0.07 * b.k; } }
    bu.hh.o.position.y = 0.9 - bu.hh.k * 0.03;                                    // 足で閉じる
    bu.kickSoft.o.scale.setScalar(1 + bu.kickSoft.k * 0.035);
    tataku.sort((a, b) => a.t - b.t); const te = [[], []], mae = [-99, -99];       // 手の割り振り: 得意な側が塞がっていたら反対の手
    for (const e of tataku) { let t = TE[e.p]; if (e.t - mae[t] < 4 && e.t - mae[1 - t] >= 4) t = 1 - t; te[t].push(e); mae[t] = e.t; }
    g.updateMatrixWorld(true);
    [0, 1].forEach((t) => { const u = utsu(te[t], tick, saki), o = bachi[t];
      const p = u ? u.p : new T.Vector3(t ? 0.5 : -0.45, 0.95, 0.25), ue = u ? u.ue : 1;
      o.position.set(p.x, p.y + 0.02 + ue * 0.26, p.z);
      o.lookAt(g.localToWorld(new T.Vector3(p.x * 0.45 + (t ? 0.22 : -0.22), Math.max(1.0, p.y + 0.12) + ue * 0.1, p.z + 0.7))); });
  } };
}

// ---- フュージョン用の楽器 ----
// 弦楽器(ソリッドのギターとエレキベース): 両側をえぐったダブルカッタウェイの板の胴。鳴っている弦が光り、押さえる所に指の印が出る
function tsukuruGen({ OPEN, NUT, haba, iro, bai = 1, pu, frets, yoi, futosa, tsuya = 0.25 }) {
  const g = new T.Group(), ki = zai(iro, { roughness: tsuya }), kuroi = zai(0x140d08, { roughness: 0.4 }), kin = zai(0xc9cdd2, { metalness: 0.8, roughness: 0.3 }), kaede = zai(0xc9a063, { roughness: 0.45 });
  const KOMA = 0.21, L = NUT - KOMA, Z = 0.03, N = OPEN.length, sx = (i) => (i - (N - 1) / 2) * haba, nw = haba * N + 0.006, V = (x, y) => new T.Vector2(x, y);
  // 細身で左右非対称のダブルカッタウェイ(持ち主の指定)。下のふくらみは小さく丸く、くびれは深く、低音側の角は長く上へ、高音側の角は短くてえぐりが深い。表は縁を大きく落として丸みを出す
  const sh = new T.Shape(); sh.moveTo(0, 0);
  sh.splineThru([V(0.1, 0.008), V(0.165, 0.07), V(0.172, 0.15), V(0.142, 0.24), V(0.125, 0.3), V(0.136, 0.37), V(0.128, 0.44)]);            // 高音側: 下のふくらみ、くびれ、短い角
  sh.bezierCurveTo(0.1, 0.385, 0.06, 0.36, 0.04, 0.43); sh.lineTo(0.04, 0.5); sh.lineTo(-0.04, 0.5); sh.lineTo(-0.04, 0.43);                     // 深いえぐりからネックの付け根へ
  sh.bezierCurveTo(-0.06, 0.37, -0.11, 0.41, -0.136, 0.51);                                                                                      // 低音側の角は長い
  sh.splineThru([V(-0.152, 0.38), V(-0.128, 0.3), V(-0.144, 0.24), V(-0.172, 0.15), V(-0.165, 0.07), V(-0.1, 0.008), V(0, 0)]);
  const dou = new T.Mesh(new T.ExtrudeGeometry(sh, { depth: 0.036, bevelEnabled: true, bevelSize: 0.014, bevelThickness: 0.012, bevelSegments: 5 }), ki); dou.scale.set(bai, bai, 1); dou.position.set(0, 0.05 - (bai - 1) * 0.2, -0.044); g.add(dou);
  const hako = (w, h, d, x, y, z, m) => { const o = new T.Mesh(new T.BoxGeometry(w, h, d), m); o.position.set(x, y, z); g.add(o); return o; };
  const ne = 0.46, nl = NUT - ne; hako(nw, nl, 0.012, 0, ne + nl / 2, Z - 0.012, kuroi); hako(nw - 0.008, nl, 0.026, 0, ne + nl / 2, Z - 0.03, kaede);
  { const hw = nw / 2, hl = 0.05 + N * 0.03, hs = new T.Shape(); hs.moveTo(-hw, 0); hs.lineTo(hw, 0); hs.lineTo(hw + 0.016, 0.05); hs.lineTo(hw + 0.02, hl); hs.quadraticCurveTo(0, hl + 0.04, -hw - 0.02, hl); hs.lineTo(-hw - 0.016, 0.05); hs.closePath();
    const head = new T.Group(); head.position.set(0, NUT, Z - 0.012); head.rotation.x = -0.18; g.add(head);
    head.add(new T.Mesh(new T.ExtrudeGeometry(hs, { depth: 0.016, bevelEnabled: false }).translate(0, 0, -0.016), ki));
    for (let i = 0; i < N; i++) { const hidari = i < N / 2, k = hidari ? i : N - 1 - i, x = (hidari ? -1 : 1) * (hw - 0.006), y = 0.045 + k * (hl - 0.06) / Math.max(1, N / 2 - 1);
      const post = new T.Mesh(new T.CylinderGeometry(0.005, 0.005, 0.014, 8).rotateX(Math.PI / 2), kin); post.position.set(x, y, 0.006); head.add(post);
      const t = new T.Mesh(new T.SphereGeometry(0.011, 10, 8), kin); t.scale.set(0.5, 1.3, 1); t.position.set(x + (hidari ? -0.04 : 0.04), y, -0.01); head.add(t);
      const len = Math.hypot(x - sx(i), y), ito = new T.Mesh(new T.CylinderGeometry(futosa * 0.8, futosa * 0.8, len, 4), kin); ito.position.set((x + sx(i)) / 2, y / 2, 0.004); ito.rotation.z = Math.atan2(sx(i) - x, y); head.add(ito); }
    hako(nw + 0.002, 0.008, 0.008, 0, NUT + 0.002, Z - 0.002, zai(IRO.kami)); }
  hako(nw + 0.03, 0.016, 0.02, 0, KOMA, Z - 0.01, kin); for (const y of pu) hako(nw + 0.014, 0.034, 0.012, 0, y, Z - 0.009, kuroi);
  for (const [x, y] of [[0.095, 0.11], [0.125, 0.165]]) { const tsumami = new T.Mesh(new T.CylinderGeometry(0.013, 0.015, 0.016, 16).rotateX(Math.PI / 2), kuroi); tsumami.position.set(x * bai, y, 0.012); g.add(tsumami); }
  const fy = (n) => NUT - L * (1 - Math.pow(2, -n / 12));
  for (let n = 1; n <= frets; n++) hako(nw, 0.003, 0.004, 0, fy(n), Z - 0.004, zai(0xc8c8c8, { metalness: 0.8 }));
  for (const n of [3, 5, 7, 9, 12, 15, 17]) if (n <= frets) { const o = new T.Mesh(new T.CircleGeometry(0.006, 12), new T.MeshBasicMaterial({ color: IRO.kami })); o.position.set(0, (fy(n) + fy(n - 1)) / 2, Z - 0.0055); g.add(o); }
  const gen = OPEN.map((_, i) => { const me = new T.Mesh(new T.CylinderGeometry(futosa, futosa, L, 5), zai(IRO.kami, { metalness: 0.6, roughness: 0.3, emissive: IRO.shu, emissiveIntensity: 0 })); me.position.set(sx(i), KOMA + L / 2, Z); g.add(me); return { me, x: sx(i), k: 0 }; });
  const yubi = OPEN.map(() => { const o = new T.Mesh(new T.SphereGeometry(0.012, 14, 10), zai(IRO.shu, { emissive: IRO.shu, emissiveIntensity: 0.6 })); o.visible = false; g.add(o); return o; });
  g.scale.setScalar(2.0); g.rotation.z = -0.9;      // 構えたときの斜めの向き(ヘッドが右上)
  const oku = (ps) => { const a = [...ps].sort((x, y) => y - x), out = []; let sen = N - 1;
    if (a.length === 1) { let b = null; for (let i = 0; i < N; i++) { const n = a[0] - OPEN[i]; if (n < 0 || n > frets) continue; const d = Math.abs(n - yoi); if (!b || d < b.d) b = { i, n, d }; } return b ? [b] : []; }
    for (const p of a) { while (sen >= 0 && (p - OPEN[sen] < 0 || p - OPEN[sen] > frets)) sen--; if (sen < 0) break; out.push({ i: sen, n: p - OPEN[sen] }); sen--; }
    return out; };
  const teL = new T.Vector3(0, (fy(7) + fy(8)) / 2, Z);   // 手元のアップが見る点(最後に押さえた所)
  return { g, temoto: (p) => p.y > ne, te(v) { return g.localToWorld(v.copy(teL)); }, egaku(es, tick, dt) {
    let ima = null; for (const e of es) if (e.t <= tick && tick < e.t + Math.max(e.d, 5) && (!ima || e.t > ima.t)) ima = e;
    // 音に指使い(f = [[弦, フレット], ...])が付いていればそれを使う。無ければ音の高さから決める
    const oto = ima ? (ima.f && ima.f.length === ima.p.length ? ima.f.map(([i, n]) => ({ i, n })) : oku(ima.p)) : [], k = ima ? Math.exp(-(tick - ima.t) / 8) : 0;
    if (oto.length) { const o = oto[0]; teL.set(0, o.n ? (fy(o.n) + fy(o.n - 1)) / 2 : NUT, Z); }
    gen.forEach((s) => { s.k = 0; }); yubi.forEach((o) => { o.visible = false; });
    oto.forEach((o, j) => { gen[o.i].k = 0.3 + k * 1.5; const y = o.n ? (fy(o.n) + fy(o.n - 1)) / 2 : NUT + 0.006; yubi[j].visible = true; yubi[j].position.set(gen[o.i].x, y, Z + 0.008); yubi[j].scale.setScalar(o.n ? 1 : 0.6); });
    gen.forEach((s) => { s.me.material.emissiveIntensity = s.k; s.me.scale.x = s.me.scale.z = 1 + s.k * 1.2; });
  } };
}
const GTR_O = { OPEN: [40, 45, 50, 55, 59, 64], NUT: 1.06, haba: 0.0095, iro: 0x8f1d1d, pu: [0.28, 0.41], frets: 22, yoi: 7, futosa: 0.0016 };        // 赤いソリッドギター
const BASS_O = { OPEN: [28, 33, 38, 43], NUT: 1.32, haba: 0.016, iro: 0xd9c9a0, bai: 1.12, pu: [0.3, 0.42], frets: 20, yoi: 4, futosa: 0.003, tsuya: 0.35 };   // 生成りのエレキベース
// リリコン: まっすぐな銀の管に、サックスと同じ並びの鍵。上に黒い歌口と感知部、下の端からケーブルが出て、つまみの並んだ音源の箱へつながる。
// 鳴っている間は押さえている鍵が灯り、音源の箱のランプが光る
function tsukuruLyricon() {
  const g = new T.Group(), hon = new T.Group(), gin = () => new T.MeshStandardMaterial({ color: 0xcfd4da, roughness: 0.22, metalness: 0.85, emissive: IRO.shu, emissiveIntensity: 0 }), kuroi = zai(0x0c0d10, { roughness: 0.45 }), tetsu = zai(0x1a1f27, { roughness: 0.5, metalness: 0.5 });
  const tsutsu = (r1, r2, len, y, mat, oya = hon) => { const m = new T.Mesh(new T.CylinderGeometry(r1, r2, len, 20), mat); m.position.y = y; oya.add(m); return m; };
  tsutsu(0.017, 0.019, 0.66, 0.78, gin()); tsutsu(0.025, 0.023, 0.1, 1.16, kuroi); tsutsu(0.021, 0.021, 0.035, 0.435, kuroi);        // 管、感知部、下の端
  const kuchi = new T.Mesh(new T.CylinderGeometry(0.008, 0.016, 0.12, 14), kuroi); kuchi.position.set(-0.029, 1.263, 0); kuchi.rotation.z = 0.5; hon.add(kuchi);   // 歌口は奏者の側へ曲げる
  const wa = new T.Mesh(new T.CylinderGeometry(0.0155, 0.0165, 0.022, 14), gin()); wa.position.set(-0.024, 1.253, 0); wa.rotation.z = 0.5; hon.add(wa);
  const kagi = [];
  for (const y of [1.02, 0.955, 0.89, 0.78, 0.715, 0.65]) { const o = new T.Mesh(new T.CylinderGeometry(0.017, 0.017, 0.008, 18).rotateX(Math.PI / 2), gin()); o.position.set(0, y, 0.026); hon.add(o); kagi.push(o);
    const ashi = new T.Mesh(new T.BoxGeometry(0.03, 0.006, 0.006), gin()); ashi.position.set(0.012, y, 0.02); hon.add(ashi); }
  for (const [x, y, w, h] of [[0.03, 0.575, 0.02, 0.036], [0.031, 0.53, 0.02, 0.036], [-0.03, 0.845, 0.014, 0.05], [0.031, 0.93, 0.012, 0.06], [0.031, 1.0, 0.012, 0.04], [-0.03, 1.06, 0.012, 0.045]]) { const o = new T.Mesh(new T.BoxGeometry(w, h, 0.007), gin()); o.position.set(x, y, 0.012); hon.add(o); kagi.push(o); }
  for (const x of [-0.022, 0.022]) { const o = new T.Mesh(new T.CylinderGeometry(0.0028, 0.0028, 0.52, 6), gin()); o.position.set(x, 0.8, 0.012); hon.add(o); }   // 鍵をつなぐ軸
  { const o = new T.Mesh(new T.BoxGeometry(0.02, 0.03, 0.02), kuroi); o.position.set(0, 0.8, -0.026); hon.add(o); }                                                // 親指掛け
  hon.rotation.z = 0.12; hon.position.x = 0.05; g.add(hon);
  tsutsu(0.16, 0.17, 0.02, 0.01, tetsu, g); tsutsu(0.011, 0.011, 0.42, 0.22, tetsu, g);                                                                          // 立てる台
  g.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([[0, 0.42, 0], [0.07, 0.2, 0.06], [0.26, 0.03, 0.12], [0.5, 0.03, 0.02], [0.66, 0.4, -0.06], [0.66, 0.74, -0.06]].map(p => new T.Vector3(...p))), 40, 0.006, 8, false), kuroi));
  const hako = (w, h, d, x, y, z, m) => { const o = new T.Mesh(new T.BoxGeometry(w, h, d), m); o.position.set(x, y, z); g.add(o); return o; };
  const bx = 0.78, bz = -0.12; hako(0.46, 0.13, 0.28, bx, 0.8, bz, kuroi); hako(0.44, 0.01, 0.26, bx, 0.87, bz, zai(0x2b3038, { roughness: 0.5 }));
  for (const s of [-1, 1]) { hako(0.016, 0.15, 0.3, bx + s * 0.238, 0.805, bz, zai(0x6b3a1c, { roughness: 0.5 })); for (const z of [-0.1, 0.1]) hako(0.025, 0.74, 0.025, bx + s * 0.2, 0.37, bz + z, tetsu); }
  for (let i = 0; i < 14; i++) { const t = new T.Mesh(new T.CylinderGeometry(0.012, 0.013, 0.02, 12), zai(0xaab0b8, { roughness: 0.35, metalness: 0.5 })); t.position.set(bx - 0.18 + (i % 7) * 0.06, 0.885, bz - 0.06 + Math.floor(i / 7) * 0.1); g.add(t); }
  const lamp = new T.Mesh(new T.SphereGeometry(0.012, 12, 8), new T.MeshStandardMaterial({ color: 0x401010, emissive: 0xff3b1f, emissiveIntensity: 0.1 })); lamp.position.set(bx + 0.19, 0.88, bz + 0.1); g.add(lamp);
  g.scale.setScalar(1.3); let hikari = 0;
  return { g, temoto: (p) => p.y > 0.4 && Math.abs(p.x) < 0.2, te(v) { return kagi[2].getWorldPosition(v); }, egaku(m, tick, dt) { const e = m("sax").find(x => tick >= x.t && tick < x.t + x.d); hikari += ((e ? 1 : 0) - hikari) * Math.min(1, dt * 14);
    lamp.material.emissiveIntensity = 0.1 + hikari * 1.6; const p = e ? e.p[0] : 0;
    kagi.forEach((o, i) => { const osu = e && (i < 6 ? i <= Math.max(0, Math.min(5, Math.round((86 - p) / 3))) : (p + i) % 3 === 0); o.material.emissiveIntensity += ((osu ? 0.9 : 0) - o.material.emissiveIntensity) * Math.min(1, dt * 18); }); } };
}
// シンセ: 2 段積み。下の段(61 鍵)はエレピとパッド、上の段(49 鍵)はシンセのソロ。押した鍵が光って沈む(和音 = 青、単音 = 朱)
// キーボードは 2 通りの姿を持つ: シンセ 2 段と、ハモンド(2026-12-14 持ち主「鍵盤もハモンドに」)。kata(true) でハモンドに替わる
function tsukuruSynth() {
  const g = new T.Group(), S = tsukuruKenban(false), H = tsukuruKenban(true); g.add(S.g, H.g); H.g.visible = false; let ima = S;
  return { g, kata(h) { if ((ima === H) === !!h) return; ima = h ? H : S; S.g.visible = !h; H.g.visible = !!h; }, temoto: (p) => ima.temoto(p), te: (v) => ima.te(v), egaku: (m, tick, dt) => ima.egaku(m, tick, dt) };
}
function tsukuruKenban(ham) {
  const g = new T.Group(), kuroi = zai(0x15181d, { roughness: 0.45 }), tetsu = zai(0x2a2f38, { roughness: 0.5, metalness: 0.6 }), tsumamiZai = zai(0x8d949e, { roughness: 0.4, metalness: 0.4 });
  const dan = (lo, hi, y, z, katamuki, w) => { const o = new T.Group(); o.position.set(0, y, z); o.rotation.x = katamuki; g.add(o);
    const shiro = []; for (let m = lo; m <= hi; m++) if (!kuro(m)) shiro.push(m);
    const kw = w / shiro.length, keys = new Map(), hako = (ww, h, d, x, yy, zz, mat) => { const me = new T.Mesh(new T.BoxGeometry(ww, h, d), mat); me.position.set(x, yy, zz); o.add(me); return me; };
    if (ham) hako(w + 0.04, 0.05, 0.25, 0, -0.035, 0.03, kuroi);   // ハモンドは鍵の台だけ。つまみや表示窓は無い
    else { hako(w + 0.16, 0.07, 0.44, 0, -0.045, -0.07, kuroi); hako(w + 0.16, 0.018, 0.16, 0, 0.0, -0.21, zai(0x20242b, { roughness: 0.5 }));
    for (let i = 0; i < 9; i++) { const t = new T.Mesh(new T.CylinderGeometry(0.014, 0.016, 0.022, 14), tsumamiZai); t.position.set(-w / 2 + 0.08 + i * 0.075, 0.018, -0.21); o.add(t); }
    hako(0.34, 0.004, 0.07, w * 0.25, 0.011, -0.21, new T.MeshStandardMaterial({ color: 0x0a1626, emissive: IRO.ao, emissiveIntensity: 0.5 })); }   // 表示窓
    shiro.forEach((m, i) => keys.set(m, { me: hako(kw * 0.92, 0.02, 0.2, -w / 2 + (i + 0.5) * kw, 0, 0.04, new T.MeshStandardMaterial({ color: IRO.kami, roughness: 0.4, emissive: IRO.shu, emissiveIntensity: 0 })), y: 0 }));
    for (let m = lo; m <= hi; m++) if (kuro(m)) keys.set(m, { me: hako(kw * 0.55, 0.022, 0.12, -w / 2 + (shiro.indexOf(m - 1) + 1) * kw, 0.014, 0.0, new T.MeshStandardMaterial({ color: 0x0c0d10, roughness: 0.35, emissive: IRO.shu, emissiveIntensity: 0 })), y: 0.014 });
    return keys; };
  // ハモンドは 61 鍵が 2 段。上の段は奥へ下がって少し高い
  const shita = ham ? dan(36, 96, 0.86, 0.16, 0, 1.5) : dan(36, 96, 0.86, 0.12, 0, 1.75), ue = ham ? dan(36, 96, 0.94, -0.07, 0, 1.5) : dan(48, 96, 1.1, -0.2, 0.24, 1.42);
  const bo = (w, h, d, x, y, z, mat = tetsu) => { const me = new T.Mesh(new T.BoxGeometry(w, h, d), mat); me.position.set(x, y, z); g.add(me); return me; };
  if (ham) {   // 木の箱、ドローバー、脚(足鍵盤は持ち主の指定で付けない)
    const ki = zai(0x5a3418, { roughness: 0.6 }), kiKoi = zai(0x3d2210, { roughness: 0.65 });
    for (const s of [-1, 1]) bo(0.07, 0.3, 0.74, s * 0.82, 0.9, -0.12, ki);                       // 両わきの板
    bo(1.7, 0.1, 0.72, 0, 0.77, -0.12, ki); bo(1.7, 0.72, 0.04, 0, 0.72, -0.47, ki);               // 鍵の下の箱、背の板
    bo(1.7, 0.04, 0.3, 0, 1.07, -0.34, ki); bo(1.7, 0.1, 0.03, 0, 1.01, -0.2, kiKoi);              // 天板、その下の前板
    const ita = bo(1.5, 0.02, 0.12, 0, 0.985, -0.13, zai(0x15181d, { roughness: 0.5 })); ita.rotation.x = 0.45;   // ドローバーの並ぶ斜めの板
    const DB = [0x6b3a1c, 0x6b3a1c, 0xf1ede2, 0xf1ede2, 0x111111, 0xf1ede2, 0x111111, 0x111111, 0xf1ede2], DERU_DB = [1, 1, 0.8, 0.4, 0, 0.3, 0, 0.2, 0.1];
    for (let k = 0; k < 4; k++) for (let i = 0; i < 9; i++) { const n = 0.02 + DERU_DB[i] * (k % 2 ? 0.6 : 1) * 0.05, d = bo(0.02, 0.014, n, -0.66 + k * 0.36 + i * 0.027, 1.0 - n * 0.2, -0.12 + n * 0.45, zai(DB[i], { roughness: 0.4 })); d.rotation.x = 0.45; }
    for (const sx of [-1, 1]) for (const z of [0.2, -0.44]) { const ashi = new T.Mesh(new T.CylinderGeometry(0.035, 0.022, 0.72, 12), ki); ashi.position.set(sx * 0.8, 0.36, z); g.add(ashi); }
    bo(1.6, 0.05, 0.05, 0, 0.16, -0.44, ki);
  } else { for (const s of [-1, 1]) { bo(0.05, 0.8, 0.05, s * 0.72, 0.4, -0.02); bo(0.06, 0.04, 0.8, s * 0.72, 0.02, 0); bo(0.04, 0.3, 0.04, s * 0.6, 0.93, -0.26); } bo(1.44, 0.04, 0.04, 0, 0.3, -0.02); }
  let teKey = ue.get(72).me;
  // 押した鍵は、鍵そのものの色も変える(白鍵は明るい照明の下で光らせるだけでは色が変わって見えなかった、2026-12-14 持ち主)。
  // 点くのは一瞬で、消えるのはゆっくり。短い音でも 4 tick は点け、同じ鍵の打ち直しは頭で強く光らせて分かるようにする
  const osu = (keys, es, tick, dt) => { const on = new Map(); for (const e of es) if (tick >= e.t && tick < e.t + Math.max(e.d, 4)) for (const p of e.p) { const m = on.get(p); if (!m || e.t > m.t) on.set(p, { c: e.p.length > 1 ? IRO.ao : IRO.shu, t: e.t }); }
    if (keys === ue) for (const p of on.keys()) if (keys.has(p)) teKey = keys.get(p).me;
    for (const [p, k] of keys) { const o = on.get(p), mt = k.me.material; k.moto ??= mt.color.getHex();
      if (o) { mt.emissive.setHex(o.c); mt.color.setHex(o.c); mt.emissiveIntensity = 0.75 + 0.9 * Math.exp(-(tick - o.t) / 2.5); k.hi = 1; }
      else { k.hi = Math.max(0, (k.hi || 0) - dt * 14); mt.emissiveIntensity = 0.75 * k.hi; if (k.hi < 0.5) mt.color.setHex(k.moto); }
      k.me.position.y = k.y - (o ? 0.008 : 0); } };
  return { g, temoto: (p) => p.y > 0.8, te(v) { return teKey.getWorldPosition(v); }, egaku(m, tick, dt) { osu(ue, m("syn"), tick, dt); osu(shita, [...m("ep"), ...m("pad"), ...m("brs")], tick, dt); } };
}

// ---- バブルの頃の音楽番組の照明 ----
// 奥の壁いっぱいのパーライト(拍で流れ、キックとスネアで光る。電球なので消えるのは遅い)、煙の中を動く光の筋、ネオン管、床の格子、
// 熱いソロで出る緑のレーザー、クロスフィルターの十字の光。色は桃・水色・紫から、熱が上がると赤・琥珀へ
function eTex(kaku) { const c = document.createElement("canvas"); c.width = c.height = 128; const x = c.getContext("2d"); x.translate(64, 64); kaku(x); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; }
function tsukuruEnshutsu(scene) {
  const boke = eTex((x) => { const g = x.createRadialGradient(0, 0, 0, 0, 0, 64); g.addColorStop(0, "#fff"); g.addColorStop(0.18, "rgba(255,255,255,.75)"); g.addColorStop(0.5, "rgba(255,255,255,.16)"); g.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = g; x.fillRect(-64, -64, 128, 128); });
  const hoshi = eTex((x) => { for (const [kaku, nagasa, haba] of [[0, 64, 1.6], [Math.PI / 2, 64, 1.6], [Math.PI / 4, 26, 1], [-Math.PI / 4, 26, 1]]) { x.save(); x.rotate(kaku); const g = x.createLinearGradient(-nagasa, 0, nagasa, 0); g.addColorStop(0, "rgba(255,255,255,0)"); g.addColorStop(0.5, "#fff"); g.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = g; x.fillRect(-nagasa, -haba, nagasa * 2, haba * 2); x.restore(); } });
  const hikaru = (o) => ({ transparent: true, blending: T.AdditiveBlending, depthWrite: false, fog: false, ...o });
  const g = new T.Group(); scene.add(g);
  const COOL = [0xff3fa4, 0x25d9ff, 0x7a5cff, 0x25d9ff].map(c => new T.Color(c)), HOT = [0xff3355, 0xffb030, 0xff3fa4, 0xffd27a].map(c => new T.Color(c)), ima = COOL.map(c => c.clone());
  // パーライトの壁
  const RETSU = 18, DAN = 4, lamp = [];
  for (let j = 0; j < DAN; j++) { const hari = new T.Mesh(new T.BoxGeometry(13.6, 0.05, 0.05), new T.MeshBasicMaterial({ color: 0x04060b })); hari.position.set(0, 0.27 + j * 0.75, -6.3); g.add(hari);
    for (let i = 0; i < RETSU; i++) { const s = new T.Sprite(new T.SpriteMaterial(hikaru({ map: boke, opacity: 0.2 }))); s.position.set((i - (RETSU - 1) / 2) * 0.76, 0.45 + j * 0.75, -6.2); g.add(s); lamp.push({ s, i, j, b: 0.2, hoshi: null }); } }
  for (const k of [3, 8, 14, 20, 25, 31, 40, 47, 52, 60, 67]) { const l = lamp[k], s = new T.Sprite(new T.SpriteMaterial(hikaru({ map: hoshi, opacity: 0, rotation: 0.12 }))); s.position.copy(l.s.position); s.position.z += 0.05; g.add(s); l.hoshi = s; }
  // 光の筋と、床に落ちる光
  const suji = [], sujiG = new T.CylinderGeometry(0.03, 0.62, 1, 28, 1, true).translate(0, -0.5, 0);
  for (let i = 0; i < 6; i++) { const m = new T.Mesh(sujiG, new T.MeshBasicMaterial(hikaru({ opacity: 0.04, side: T.DoubleSide }))); m.position.set((i - 2.5) * 2.3, 7.4, -4.2); g.add(m);
    const tamari = new T.Mesh(new T.CircleGeometry(0.95, 40).rotateX(-Math.PI / 2), new T.MeshBasicMaterial(hikaru({ map: boke, opacity: 0.12 }))); g.add(tamari); suji.push({ m, tamari, i }); }
  // ネオン管: 稲妻、三角、丸
  const kan = (ten, tojiru, iro) => { const c = new T.CatmullRomCurve3(ten.map(p => new T.Vector3(p[0], p[1], -6.1)), tojiru, "catmullrom", 0.02);
    const shin = new T.Mesh(new T.TubeGeometry(c, ten.length * 14, 0.03, 8, tojiru), new T.MeshBasicMaterial({ fog: false })), kasa = new T.Mesh(new T.TubeGeometry(c, ten.length * 14, 0.12, 8, tojiru), new T.MeshBasicMaterial(hikaru({ opacity: 0.3 }))); g.add(shin, kasa); return { shin, kasa, iro }; };
  const neon = [kan([[-8.9, 2.5], [-7.6, 1.9], [-8.5, 1.4], [-7.3, 0.5]], false, 0), kan([[7.3, 0.5], [8.9, 0.5], [8.1, 1.9]], true, 1), kan(Array.from({ length: 12 }, (_, k) => [8.7 + Math.cos(k / 12 * 2 * Math.PI) * 0.42, 2.5 + Math.sin(k / 12 * 2 * Math.PI) * 0.42]), true, 2)];
  // 床の格子
  const kp = []; for (let c = -8; c <= 8; c++) { const h = Math.sqrt(81 - c * c); kp.push(c, 0.006, -h, c, 0.006, h, -h, 0.006, c, h, 0.006, c); }
  const koushi = new T.LineSegments(new T.BufferGeometry().setAttribute("position", new T.Float32BufferAttribute(kp, 3)), new T.LineBasicMaterial(hikaru({ opacity: 0.3 }))); g.add(koushi);
  // レーザー
  const HON = 9, lp = new Float32Array(HON * 6), lg = new T.BufferGeometry(); lg.setAttribute("position", new T.BufferAttribute(lp, 3));
  const laser = new T.LineSegments(lg, new T.LineBasicMaterial(hikaru({ color: 0x10ff60, opacity: 0 }))); laser.frustumCulled = false; g.add(laser);
  let fu = 0, shou = 0, maeTick = 0; const c0 = new T.Color(), v = new T.Vector3(), SHITA = new T.Vector3(0, -1, 0), SHIRO = new T.Color(0xffffff);
  return { ugoku({ naru, tick, jikan, dt, at, ba, don, tan }) {
    if (naru && tick < maeTick - 24) shou++; maeTick = tick; fu += dt * (0.45 + at * 1.1);
    for (let k = 0; k < 4; k++) ima[k].copy(COOL[k]).lerp(HOT[k], hasamu((at - 0.35) / 0.55));
    const shu = ba?.shu, haku = shou * 4 + tick / 12, kizami = Math.floor(haku * 2), atsui = at > 0.62;
    for (const l of lamp) { let t;
      if (!naru) t = 0.22 + 0.14 * Math.sin(jikan * 0.8 + l.i * 0.45 + l.j);
      else if (shu === "owari") t = 0.16;
      else if (shu === "hajime") t = 0.1 + (l.j % 2 ? tan : don) * 0.9;
      else if (shu === "solo" || shu === "yon") t = ((l.i + l.j * 2 + kizami) % 4 === 0 ? 1 : 0.12) + (atsui ? (l.j % 2 ? tan : don) * 0.7 : 0);
      else t = 0.2 + 0.6 * Math.pow(0.5 + 0.5 * Math.sin(l.i * 0.55 + l.j * 0.9 - haku * Math.PI / 2), 2) + (l.j % 2 ? tan : don) * 0.25;
      t = Math.min(1, t); l.b += (t - l.b) * Math.min(1, dt / (t > l.b ? 0.03 : 0.16));
      l.s.material.color.copy(ima[l.j % 4]); l.s.material.opacity = 0.12 + l.b * 0.88; l.s.scale.setScalar(0.6 + l.b * 0.75);
      if (l.hoshi) { const k = l.b * l.b * l.b; l.hoshi.material.color.copy(ima[l.j % 4]).lerp(SHIRO, 0.6); l.hoshi.material.opacity = k; l.hoshi.scale.setScalar(0.9 + k * 1.6); } }
    for (const s of suji) { const tx = Math.sin(fu * (0.5 + s.i * 0.07) + s.i * 1.7) * 4.4, tz = -0.4 + Math.cos(fu * 0.41 + s.i * 2.1) * 2.6; v.set(tx - s.m.position.x, -s.m.position.y, tz - s.m.position.z); const L = v.length(); s.m.scale.set(1, L, 1); s.m.quaternion.setFromUnitVectors(SHITA, v.divideScalar(L)); s.tamari.position.set(tx, 0.012 + s.i * 0.001, tz);
      const c = ima[s.i % 4], o = !naru ? 0.03 : shu === "owari" ? 0.015 : 0.035 + at * 0.03; s.m.material.color.copy(c); s.m.material.opacity += (o - s.m.material.opacity) * Math.min(1, dt * 2); s.tamari.material.color.copy(c); s.tamari.material.opacity = s.m.material.opacity * 5; }
    neon.forEach((n, k) => { const c = ima[n.iro], chira = 0.9 + 0.1 * Math.sin(jikan * 31 + k * 2); n.kasa.material.color.copy(c); n.kasa.material.opacity = 0.3 * chira; n.shin.material.color.copy(c).lerp(SHIRO, 0.55); });
    koushi.material.color.copy(ima[0]).lerp(ima[1], 0.5 + 0.5 * Math.sin(fu * 0.3)); koushi.material.opacity = 0.34 + (naru ? don * 0.12 : 0);
    { const o = naru && (shu === "solo" || shu === "yon") && atsui ? 0.8 : 0; laser.material.opacity += (o - laser.material.opacity) * Math.min(1, dt * 2.5); laser.visible = laser.material.opacity > 0.01;
      if (laser.visible) { const haba = 3.4 + 2.4 * Math.sin(fu * 0.9), yure = Math.sin(fu * 0.6) * 2.2; for (let k = 0; k < HON; k++) { lp.set([0, 3.3, -6, (k - 4) / 4 * haba + yure, 0.03, 3.2], k * 6); } lg.attributes.position.needsUpdate = true; } }
  } };
}
export function tsukuruButai(canvas) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  const scene = new T.Scene(); scene.background = new T.Color(IRO.ai); scene.fog = new T.Fog(IRO.ai, 11, 24);
  const camera = new T.PerspectiveCamera(36, 2.26, 0.1, 60);
  const yuka = new T.Mesh(new T.CircleGeometry(9, 72).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ color: IRO.yuka, roughness: 0.32, metalness: 0.25 })); scene.add(yuka);   // つやのある黒い床
  const enshutsu = tsukuruEnshutsu(scene);
  for (const r of [2.2, 4.4, 6.6]) { const wa = new T.Mesh(new T.RingGeometry(r, r + 0.02, 96).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: IRO.kami, transparent: true, opacity: 0.1 })); wa.position.y = 0.004; scene.add(wa); }
  const sora = new T.HemisphereLight(0xbcd6ff, 0x0a1a33, 1.0); scene.add(sora);
  const hi = new T.DirectionalLight(0xfff1dc, 1.1); hi.position.set(3, 8, 6); scene.add(hi);
  const gakki = { vib: tsukuruVib(), pno: tsukuruPiano(), bass: tsukuruGen(BASS_O), drums: tsukuruDrums(), org: tsukuruSynth(), gtr: tsukuruGen(GTR_O), leslie: tsukuruLeslie(), sax: tsukuruLyricon() }, akari = {};
  const EGAKU = { vib: (o, m, t, dt) => o.egaku(m("vib"), t, dt), pno: (o, m, t, dt) => o.egaku([...m("pno"), ...m("pnoL"), ...m("pnoR").map(e => ({ ...e, nagai: true }))], t, dt), bass: (o, m, t, dt) => o.egaku(m("bass"), t, dt),
    org: (o, m, t, dt) => o.egaku(m, t, dt), gtr: (o, m, t, dt) => o.egaku(m("gtr"), t, dt),
    sax: (o, m, t, dt) => o.egaku((n) => n === "sax" ? m("lyr") : [], t, dt) };
  for (const [na, o] of Object.entries(gakki)) { o.g.position.set(...BASHO[na]); scene.add(o.g);
    const s = new T.SpotLight(0xffe9c8, 1.2, 0, 0.42, 0.55, 0); s.position.set(BASHO[na][0] * 0.9, 7, BASHO[na][2] + 2.5); s.target.position.set(BASHO[na][0], 0.8, BASHO[na][2] - (na === "pno" ? 0.9 : 0)); scene.add(s, s.target); akari[na] = s;
    const maru = new T.Mesh(new T.CircleGeometry(na === "pno" ? 2.6 : 1.7, 48).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: 0x9fd0ff, transparent: true, opacity: 0, depthWrite: false })); maru.position.set(BASHO[na][0], 0.008, BASHO[na][2] - (na === "pno" ? 1.3 : 0)); scene.add(maru); o.maru = maru; }
  const ima = { miru: new T.Vector3(...SHITEN.zen.miru), oku: new T.Vector3(...SHITEN.zen.oku) }, mato = { miru: new T.Vector3(), oku: new T.Vector3() };
  let maeToki = performance.now(), jikan = 0, W = 0, H = 0;
  // 照明の色は曲の展開に合わせてゆっくり移る。iro = いまの色(背景の色相・彩度・明るさ、照明の暖かさ 0 冷〜1 熱)。
  // テーマは曲ごとの藍(調で少し違い、短調は紫寄り)。ソロは熱が上がるにつれ藍から紫、葡萄色へ、照明は白から琥珀、橙へ。ベースのソロは青緑に沈む。終わりは暗く引く
  const iro = { h: 214, s: 0.73, l: 0.19, at: 0.3 }, SP = [new T.Color(0xdfeaff), new T.Color(0xffe9c8), new T.Color(0xff9d62)], hikari = new T.Color();
  const matoIro = (ba) => { if (!ba) return { h: 214, s: 0.73, l: 0.19, at: 0.3 };
    const moto = 214 + (((ba.key ?? 0) * 7) % 5 - 2) * 7 + (ba.tan ? 18 : 0), t = Math.max(0, Math.min(1, ((ba.netsu ?? 0.4) - 0.3) / 0.65)), shizuka = ba.fuu === "jojou";
    if (ba.shu === "owari") return { h: moto, s: 0.6, l: 0.11, at: 0.2 };
    if (ba.shu === "hajime") return { h: moto, s: 0.7, l: 0.17, at: 0.3 };
    if (ba.shu === "solo" && ba.dare === "bass") return { h: 178, s: 0.6, l: 0.15, at: 0.15 };
    if (ba.shu === "tema") return { h: moto, s: 0.72, l: 0.19, at: 0.3 };
    if (ba.shu === "ato") return { h: moto + 18, s: 0.66, l: 0.2, at: 0.45 };
    return { h: moto + t * (shizuka ? 62 : 118) + (ba.dare === "drums" ? 24 : 0), s: (0.7 - t * 0.08) * (shizuka ? 0.8 : 1), l: 0.185 + t * 0.03, at: 0.25 + t * 0.75 }; };
  const sen = new T.Raycaster(), ten = new T.Vector2(), basho = new T.Vector3();
  return {
    canvas,
    // 画面の点(-1〜1)にある楽器。{ na: 楽器の名前, temoto: 指板や鍵盤に当たったか }。何も無ければ null
    ataru(x, y) { ten.set(x, y); sen.setFromCamera(ten, camera); let yoi = null;
      for (const [na, o] of Object.entries(gakki)) { if (!o.g.visible || na === "leslie") continue; const h = sen.intersectObject(o.g, true)[0]; if (h && (!yoi || h.distance < yoi.d)) yoi = { na, d: h.distance, p: h.point, o }; }
      if (!yoi) return null; yoi.o.g.worldToLocal(basho.copy(yoi.p)); return { na: yoi.na, kanou: !!APPU[yoi.na], temoto: !!(APPU[yoi.na] && yoi.o.temoto && yoi.o.temoto(basho)) }; },
    ookisa(w, h) { if (w === W && h === H) return; W = w; H = h; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); },
    // d: いまの位置(無ければ待機)。mado(名前): いまの小節の頭を 0 とした音の並び。shiten: 見せる楽器。yoko: 寄りの角度を少し振る(-1〜1)
    egaku({ d, mado, shiten = "zen", yoko = 0, hensei = "quartet", ba = null, appu = false }) {   // appu = 手元のアップ(弾いている指板、鍵盤の所へ寄る)   // ba = 曲のいまの場面 {shu, dare, netsu, key, tan, fuu}
      gakki.org.kata(hensei === "fusionH");
      const deru = DERU[hensei] || DERU.quartet; for (const na in gakki) gakki[na].g.visible = akari[na].visible = deru.includes(na);
      if (shiten !== "zen" && !deru.includes(shiten)) shiten = "zen";
      const toki = performance.now(), dt = Math.min(0.1, (toki - maeToki) / 1000); maeToki = toki; jikan += dt;
      const tick = d ? d.tick : 0, kara = () => [];
      const m = d ? mado : kara;
      for (const na of deru) (EGAKU[na] || ((o, mm, t, d2) => o.egaku(mm, t, d2)))(gakki[na], m, tick, dt);
      const yori = shiten !== "zen", s = yori ? SHITEN[shiten] || SHITEN.zen : hensei === "trio" ? SHITEN.zenTrio : hensei === "organ" || hensei.startsWith("fusion") ? SHITEN.zenOrgan : SHITEN.zen;
      mato.miru.set(...s.miru); mato.oku.set(...s.oku);
      const temoto = yori && appu && APPU[shiten] && gakki[shiten].te;
      if (temoto) { gakki[shiten].te(mato.miru); const [x, y, z] = APPU[shiten]; mato.oku.copy(mato.miru); mato.oku.x += x + yoko * 0.15 + Math.sin(jikan * 0.23) * 0.04; mato.oku.y += y; mato.oku.z += z; }
      else { mato.oku.x += yori ? yoko * 1.1 + Math.sin(jikan * 0.23) * 0.18 : Math.sin(jikan * 0.11) * 0.9;
        mato.oku.y += Math.sin(jikan * 0.17) * (yori ? 0.06 : 0.15); }
      if (W / H < 1.6) mato.oku.sub(mato.miru).multiplyScalar(1 + (1.6 - W / H) * 0.7).add(mato.miru);   // 縦長の画面では引く
      const a = 1 - Math.exp(-dt / 0.42); ima.miru.lerp(mato.miru, a); ima.oku.lerp(mato.oku, a);
      camera.position.copy(ima.oku); camera.lookAt(ima.miru);
      for (const [na, l] of Object.entries(akari)) { const t = !yori ? 1.2 : na === shiten ? 2.6 : 0.35; l.intensity += (t - l.intensity) * Math.min(1, dt * 3);
        const o = gakki[na].maru.material; o.opacity += ((yori && na === shiten ? 0.1 : 0) - o.opacity) * Math.min(1, dt * 3); }
      const kurai = yori ? 0.6 : 1.0; sora.intensity += (kurai - sora.intensity) * Math.min(1, dt * 3); hi.intensity += ((yori ? 0.65 : 1.1) - hi.intensity) * Math.min(1, dt * 3);
      { const mi = matoIro(ba), k = 1 - Math.exp(-dt / 2.4); for (const x in iro) iro[x] += (mi[x] - iro[x]) * k;
        const h = (((iro.h % 360) + 360) % 360) / 360; scene.background.setHSL(h, iro.s, iro.l * 0.36); scene.fog.color.copy(scene.background);   // 背景と床は暗くして、色のついた光を立たせる
        yuka.material.color.setHSL(h, Math.min(1, iro.s * 0.97), iro.l * 0.3 + 0.015); sora.color.setHSL(h, 0.9, 0.87); sora.groundColor.setHSL(h, 0.67, 0.12);
        if (iro.at < 0.5) hikari.copy(SP[0]).lerp(SP[1], iro.at * 2); else hikari.copy(SP[1]).lerp(SP[2], (iro.at - 0.5) * 2);
        for (const na in akari) { akari[na].color.copy(hikari); gakki[na].maru.material.color.setHSL(h, 1, 0.81); } hi.color.copy(hikari).lerp(SP[1], 0.5); }
      { const ate = (na) => { let k = 0; for (const e of m(na)) { const dd = tick - e.t; if (dd >= 0 && dd < 10) k = Math.max(k, Math.exp(-dd / 3)); } return k; };
        enshutsu.ugoku({ naru: !!d, tick, jikan, dt, at: iro.at, ba, don: ate("kick"), tan: ate("snare") }); }
      renderer.render(scene, camera);
      return { h: iro.h, s: iro.s, l: iro.l, at: iro.at };
    },
  };
}
