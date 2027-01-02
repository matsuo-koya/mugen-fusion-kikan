import { GAKKI, SYN_IRO, synIro, ransuu } from "../fusion.js";
import { guitarAmp, guitarPitch } from "./guitar.js";

const strings = [
  [40, "E2"], [45, "A2"], [48, "C3"], [54, "Fs3"], [57, "A3"], [60, "C4"],
  [66, "Fs4"], [69, "A4"], [72, "C5"], [75, "Ds5"], [81, "A5"], [84, "C6"],
];
const drums = {
  kick: ["bd-0", .33], snare: ["sd-3", .45], rim: ["rim-0", .73], hh: ["hh-2", .88],
  oh: ["oh-2", .63], rd: ["rd-0", 1.22], cr: ["cr-1", 1.08], ht: ["ht-0", .42],
  mt: ["mt-0", .42], lt: ["lt-0", .42], cb: ["cb-0", .45],
};

export const samples = {
  ...Object.fromEntries(strings.map(([m, name]) => [m, "gtr/" + name + ".flac"])),
  ...Object.fromEntries(Object.entries(drums).map(([key, [name]]) => [key, "uzu-" + name + ".flac"])),
};

export async function loadSamples(ctx, progress) {
  let done = 0;
  const files = Object.entries(samples), total = files.length;
  const bank = {};
  async function read() {
    while (files.length) {
      const [id, name] = files.shift();
      const response = await fetch("audio/" + name);
      if (!response.ok) throw new Error(name + " (HTTP " + response.status + ")");
      bank[id] = await ctx.decodeAudioData(await response.arrayBuffer());
      progress(++done, total);
    }
  }
  await Promise.all(Array.from({ length: 4 }, read));
  return bank;
}

const hz = m => 440 * 2 ** ((m - 69) / 12);
const gain = (ctx, value) => new GainNode(ctx, { gain: value });
const filter = (ctx, type, frequency, Q = -3) => new BiquadFilterNode(ctx, { type, frequency, Q });
const pan = (ctx, value) => new StereoPannerNode(ctx, { pan: value });

function room(ctx, master) {
  const sr = ctx.sampleRate, ir = ctx.createBuffer(2, Math.round(sr * 1.38), sr);
  const rand = ransuu(4391);
  for (let c = 0; c < 2; c++) {
    const data = ir.getChannelData(c);
    for (let i = Math.round(.018 * sr); i < data.length; i++)
      data[i] = (rand() * 2 - 1) * Math.exp(-5.2 * i / sr) * Math.sqrt(31 / sr);
  }
  const reverb = ctx.createConvolver();
  reverb.normalize = false;
  reverb.buffer = ir;
  reverb.connect(filter(ctx, "highpass", 190)).connect(filter(ctx, "lowpass", 5900)).connect(master);
  return reverb;
}

function mix(ctx, output) {
  const master = gain(ctx, 1.24);
  const compressor = new DynamicsCompressorNode(ctx, { threshold: -9, knee: 7, ratio: 3.5, attack: .004, release: .18 });
  const safety = ctx.createWaveShaper();
  safety.curve = Float32Array.from({ length: 4097 }, (_, i) => {
    const x = i / 2048 - 1;
    return Math.abs(x) < .75 ? x : Math.sign(x) * (.75 + .14 * Math.tanh((Math.abs(x) - .75) / .14));
  });
  master.connect(compressor).connect(safety).connect(output);
  const reverb = room(ctx, master);
  const echo = filter(ctx, "highpass", 270);
  for (const [time, side, level] of [[.264, .68, .15], [.391, -.65, .115], [.655, .32, .045]]) {
    echo.connect(new DelayNode(ctx, { delayTime: time })).connect(filter(ctx, "lowpass", 3250))
      .connect(pan(ctx, side)).connect(gain(ctx, level)).connect(master);
  }
  const sends = new Map();
  function bus(side, send, delay = 0) {
    const input = pan(ctx, side);
    input.connect(master);
    const wet = gain(ctx, send);
    input.connect(wet).connect(reverb);
    sends.set(input, wet.gain);
    if (delay) input.connect(gain(ctx, delay)).connect(echo);
    return input;
  }
  return {
    gtr: bus(-.12, .14, 1), cut: bus(-.46, .15), bass: bus(0, .025), ep: bus(.32, .17),
    syn: bus(.18, .22, .8), lyr: bus(.1, .24, .85), brs: bus(.33, .21), pad: bus(-.25, .35),
    kick: bus(0, .035), snare: bus(-.06, .18), tom: bus(.12, .15), perc: bus(-.31, .14),
    hat: bus(-.28, .07), ride: bus(.36, .13), crash: bus(.28, .18), sends,
  };
}

function wave(ctx, harmonics) {
  const imag = Float32Array.from([0, ...harmonics]);
  return ctx.createPeriodicWave(new Float32Array(imag.length), imag);
}

export function createBand(ctx, output, bank, options) {
  const end = gain(ctx, 1);
  end.connect(output);
  const buses = mix(ctx, end);
  const amp = guitarAmp(ctx, buses.gtr, options);
  const cut = filter(ctx, "highpass", 225);
  cut.connect(new DynamicsCompressorNode(ctx, { threshold: -20, ratio: 4, knee: 7, attack: .003, release: .1 })).connect(gain(ctx, .38)).connect(buses.cut);
  const bass = wave(ctx, [1, .56, .25, .08, .14, .09, .03, .05]);
  const slap = wave(ctx, [1, .43, .12, .28, .08, .13, .11, .055, .12, .07, .01, .07]);
  const organ = wave(ctx, [.89, 1, .78, .4, 0, .25, 0, .16]);
  const manual = wave(ctx, [1, .72, .4, .2, 0, .06]);
  const pulse = width => wave(ctx, Array.from({ length: 40 }, (_, i) => Math.sin(Math.PI * width * (i + 1)) / (i + 1)));
  const leads = [pulse(.32), pulse(.5), pulse(.14), "sawtooth", "triangle"];
  const noise = ctx.createBuffer(1, Math.ceil(.05 * ctx.sampleRate), ctx.sampleRate);
  const rand = ransuu(993), data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = rand() * 2 - 1;
  const active = new Set();
  let openHat;
  function play(src, dest, at, stop, offset = 0) {
    src.connect(dest);
    active.add(src);
    src.onended = () => active.delete(src);
    if (offset) src.start(at, offset);
    else src.start(at);
    src.stop(stop);
  }
  function envelope(dest, at, dur, level, attack, decay, sustain, release) {
    const env = gain(ctx, 0), a = at + Math.min(dur * .8, attack);
    env.gain.setValueAtTime(0, at);
    env.gain.linearRampToValueAtTime(level, a);
    const time = Math.min(decay, at + dur - a);
    env.gain.exponentialRampToValueAtTime(level * sustain ** (time / decay), Math.min(a + decay, at + dur));
    env.gain.setTargetAtTime(0, at + dur, release / 6);
    env.connect(dest);
    return env;
  }
  const osc = (type, frequency) => typeof type === "string" ? new OscillatorNode(ctx, { frequency, type })
    : new OscillatorNode(ctx, { frequency, periodicWave: type });
  function pluck(dest, at, level, frequency) {
    const band = filter(ctx, "bandpass", frequency, .95);
    band.connect(envelope(dest, at, .032, level, .001, .026, .01, .01));
    play(new AudioBufferSourceNode(ctx, { buffer: noise }), band, at, at + .045);
  }
  function guitar(e, p, at, dur, tick, lead) {
    const [root] = strings.reduce((a, b) => Math.abs(a[0] - p) <= Math.abs(b[0] - p) ? a : b);
    const src = new AudioBufferSourceNode(ctx, { buffer: bank[root], playbackRate: hz(p) / hz(root) });
    if (!lead) {
      const lp = filter(ctx, "lowpass", e.le || 4800);
      lp.connect(cut);
      play(src, envelope(lp, at, dur, .49 * e.v, .0015, .1, .8, e.rl), at, at + dur + e.rl);
      return;
    }
    const release = Math.min(e.rl ?? .09, dur < .26 ? .042 : .44);
    if (p === e.p[0]) amp.touch.setTargetAtTime(.34 + .74 * e.v, at, .008);
    const stop = at + dur + release, offset = e.hidari ? .072 : 0;
    const dynamics = (.29 + .85 * e.v ** 1.6) * (e.p.length > 1 ? .6 : 1);
    const lp = filter(ctx, "lowpass", 1850 + 3400 * e.v);
    lp.frequency.setTargetAtTime(1750 + 1450 * e.v, at + .008, .036);
    lp.connect(amp.input);
    // 減衰の速い高音は弦の余韻を起こし、アンプへの入力を保つ。
    const tail = root >= 81 ? 4.7 : root >= 66 ? 2.5 : 1.8;
    const level = dynamics * (root === 69 || root === 75 ? .78 : 1);
    const env = gain(ctx, 0);
    env.gain.setValueAtTime(0, at);
    env.gain.linearRampToValueAtTime(level * (e.n < -.02 ? .38 : 1), at + .003);
    if (e.n < -.02) env.gain.linearRampToValueAtTime(level, at - e.n);
    env.gain.exponentialRampToValueAtTime(level * tail ** Math.min(1.8, dur), at + dur);
    env.gain.setTargetAtTime(0, at + dur, release / 7);
    env.connect(lp);
    if (e.sl || e.vb) src.detune.setValueCurveAtTime(guitarPitch(e, tick, stop - at), at, stop - at);
    play(src, env, at, stop, offset);
  }

  function stringBass(e, p, at, dur, isSlap) {
    const f = hz(p), dest = buses.bass;
    const src = osc(isSlap ? slap : bass, f);
    src.detune.setValueAtTime(isSlap ? 42 : 17, at);
    src.detune.setTargetAtTime(0, at, .018);
    const lp = filter(ctx, "lowpass", (isSlap ? 4300 : 1900) * e.v);
    lp.frequency.setTargetAtTime(f * 5, at + .006, isSlap ? .043 : .085);
    lp.connect(envelope(dest, at, dur, .26 * e.v, .003, .39, .52, .06));
    play(src, lp, at, at + dur + .06);
    pluck(dest, at, (isSlap ? .16 : .038) * e.v ** 2, isSlap ? 2700 : 880);
  }

  function keys(g, e, p, at, dur, ky) {
    const f = hz(p), dest = buses[g], v = e.v;
    const rel = e.rl ?? (g === "pad" ? .57 : .1);
    const stop = at + dur + rel;
    if (ky.K.hammond && g !== "lyr") {
      const fast = g === "syn" || g === "brs";
      const src = osc(fast ? organ : manual, g === "syn" ? f / 2 : f);
      const env = envelope(dest, at, dur, (g === "syn" ? .18 : .061) * v, .004, .052, .84, rel);
      const lfo = osc("sine", fast ? 6.7 : .9);
      lfo.connect(gain(ctx, 11)).connect(src.detune);
      const rotor = gain(ctx, 1);
      rotor.connect(env);
      play(src, rotor, at, stop);
      const depth = gain(ctx, .19);
      depth.connect(rotor.gain);
      play(lfo, depth, at, stop);
    } else if (g === "ep") {
      const carrier = osc("sine", f), modulator = osc("sine", f * 2.002);
      const depth = envelope(carrier.frequency, at, dur, f * 1.7 * v ** 2, .001, .33, .12, rel);
      play(modulator, depth, at, stop);
      const key = pan(ctx, Math.max(-.6, Math.min(.6, (p - 65) * .035)));
      key.connect(dest);
      play(carrier, envelope(key, at, dur, .091 * v, .004, 1.22, .32, rel), at, stop);
    } else {
      const pad = g === "pad", brs = g === "brs", lyr = g === "lyr";
      const type = g === "syn" ? leads[SYN_IRO.indexOf(synIro(ky))] : "sawtooth";
      const env = envelope(dest, at, dur, (pad ? .028 : brs ? .069 : .15) * v, e.at ?? (pad ? .13 : .012), .22, brs ? .54 : .84, rel);
      const lp = filter(ctx, "lowpass", pad ? 1400 : brs ? 3400 : lyr ? 1250 : 2700, lyr ? 3 : -2);
      lp.frequency.setTargetAtTime(pad ? 990 : brs ? 1650 : (lyr ? 1420 : 2100) + 490 * (e.le || 0), at + .033, .11);
      lp.connect(env);
      const spread = pad ? 10 : brs ? 8 : 3;
      for (const cents of [-spread, spread]) {
        const src = osc(type, f);
        src.detune.setValueAtTime(cents + (e.sl || 0) * 100, at);
        src.detune.linearRampToValueAtTime(cents, at + (e.sd || .05));
        if (e.vb) {
          const depth = gain(ctx, e.vb * 70);
          depth.connect(src.detune);
          play(osc("sine", lyr ? 5.6 : 6), depth, at, stop);
        }
        const side = pan(ctx, Math.sign(cents) * (brs || pad ? .63 : .19));
        side.connect(lp);
        play(src, side, at, stop);
      }
    }
  }

  function bar(wa, w, ky, start, only) {
    const tick = 5 / ky.tempo;
    for (const g of GAKKI) {
      if (only && !only.some(name => g.startsWith(name))) continue;
      for (const e of wa[g]?.[w] || []) {
        const when = start + e.t * tick, at = when + (e.n || 0) + (e.yurui || 0);
        if (at < ctx.currentTime) continue; // 復帰時に過去の音をまとめて鳴らさない
        const dur = Math.max(.012, when + e.d * tick - at);
        if (g === "gtr" || g === "lyr" || g === "syn") {
          const room = e.rm ?? (g === "gtr" ? .14 : .23);
          buses.sends.get(buses[g]).setTargetAtTime(room, at, .036);
        }
        if (typeof e.p === "string") {
          const buf = bank[e.p], level = drums[e.p][1] * e.v;
          const src = new AudioBufferSourceNode(ctx, { buffer: buf });
          if (e.p === "hh" || e.p === "snare") src.detune.value = ((w * 7 + e.t) % 11 - 5) * 3;
          const volume = gain(ctx, level);
          if (e.p === "hh" && openHat) {
            openHat.gain.setTargetAtTime(0, at, .012);
            openHat = null;
          }
          if (e.p === "oh") openHat = volume;
          volume.connect(buses[g]);
          play(src, volume, at, at + buf.duration + .05);
          continue;
        }
        for (const p of e.p) {
          if (g === "gtr" || g.startsWith("cut")) guitar(e, p, at, dur, tick, g === "gtr");
          else if (g === "bass") stringBass(e, p, at, dur, ky.K.slap !== false);
          else if (g === "perc") {
            const skin = osc("sine", hz(p));
            skin.detune.setValueAtTime(460, at);
            skin.detune.setTargetAtTime(0, at, .009);
            play(skin, envelope(buses.perc, at, .17, .24 * e.v, .001, .155, .015, .03), at, at + .2);
            pluck(buses.perc, at, .12 * e.v, 1480);
          } else keys(g, e, p, at, dur, ky);
        }
      }
    }
  }

  return {
    bar, setAmp: amp.set,
    dispose() {
      const t = ctx.currentTime;
      end.gain.setTargetAtTime(0, t, .004);
      for (const src of active) src.stop(t + .025);
      active.clear();
      setTimeout(() => end.disconnect(), 50);
    },
  };
}
