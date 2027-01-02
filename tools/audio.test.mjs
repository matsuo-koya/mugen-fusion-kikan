import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { ensou, hairi, owari, ransuu, shinkou, tsukuruKyoku } from "../fusion.js";
import { samples } from "../web/audio.js";
import { guitarPitch, joinGuitar } from "../web/guitar.js";

test("食いとビブラートをつないでも、次のピッキングは別の音", () => {
  const original = [
    { t: 45, d: 3, p: [72], n: -.06 },
    { t: 48, d: 8, p: [72], tsuzuki: true },
    { t: 56, d: 10, p: [72], tsuzuki: true, pa: 1, vr: 5.3, vb: .6, rl: .2 },
    { t: 66, d: 3, p: [72] },
  ];
  const notes = joinGuitar(original);
  assert.equal(notes.length, 2);
  assert.deepEqual(notes[0], { t: 45, d: 21, p: [72], n: -.06, vibratoAt: 11, vr: 5.3, vb: .6, rl: .2 });
  assert.equal(original[0].d, 3);
});

test("チョーキング後に原音で止まり、指定位置以降だけ上向きに揺れる", () => {
  const pitch = guitarPitch({ sl: -2, sd: .1, vibratoAt: 10, vb: .7 }, .05, 1);
  assert.equal(pitch[0], -200);
  assert.ok(pitch.slice(20, 101).every(c => c === 0));
  assert.ok(pitch.slice(101).every(c => c >= 0));
  assert.ok(Math.max(...pitch) > 30);
});

test("全曲調で続きの弾き直しがなく、打楽器の全音が収録済み", async () => {
  for (const name of Object.values(samples)) {
    const bytes = await readFile(new URL("../audio/" + name, import.meta.url));
    assert.equal(bytes.toString("ascii", 0, 4), "fLaC");
  }
  for (const style of ["shissou", "sawayaka", "natsu", "kouha", "soul"]) {
    for (const seed of [2, 3, 19, 901]) {
      const r = ransuu(seed), ky = tsukuruKyoku(r, null, null, style);
      const scenes = shinkou(ky, r), state = {};
      const parts = [hairi(ky, r), ...scenes.map(y => ensou(ky, y, r, state)), owari(ky, r)];
      for (const tr of parts) {
        for (const events of Object.values(tr)) {
          for (const e of events) if (typeof e.p === "string") assert.ok(samples[e.p], e.p);
        }
        const joined = joinGuitar(tr.gtr);
        assert.equal(joined.length, tr.gtr.filter(e => !e.tsuzuki).length);
        assert.equal(joined.reduce((n, e) => n + e.d, 0), tr.gtr.reduce((n, e) => n + e.d, 0));
      }
    }
  }
});
