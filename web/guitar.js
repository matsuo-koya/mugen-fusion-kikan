// リードは弦を足してからアンプを通す。重音ではもう一方の弦にも歪みが掛かる。
export const amps = {
  fusion: { drive: 61, tone: 54, mid: 1.6, cut: 4800 },
  hot:    { drive: 77, tone: 67, mid: 2.8, cut: 5200 },
  warm:   { drive: 35, tone: 34, mid: 1.3, cut: 4050 },
};

function tube(ctx, bias, steepness) {
  const shaper = ctx.createWaveShaper();
  const curve = new Float32Array(8193);
  for (let i = 0; i < curve.length; i++) {
    const x = i / 4096 - 1;
    curve[i] = Math.tanh(steepness * x + bias) - Math.tanh(bias);
  }
  shaper.curve = curve;
  shaper.oversample = "4x";
  return shaper;
}

// 小さな箱の短い反射とコーンの共振。実機の録音を使わず、再生周波数ごとに一度作る。
function cabinet(ctx) {
  const sr = ctx.sampleRate, ir = ctx.createBuffer(1, Math.ceil(.012 * sr), sr), a = ir.getChannelData(0);
  a[0] = .87;
  for (const [ms, level] of [[.29, -.16], [.63, .14], [1.13, .09], [1.81, -.06], [2.7, .04]]) {
    a[Math.round(ms * sr / 1000)] += level;
  }
  for (const [hz, decay, gain] of [[127, .0027, .28], [730, .0009, .22], [1850, .0006, .34], [3180, .00038, .23]]) {
    for (let i = 0; i < a.length; i++) {
      const t = i / sr;
      a[i] += 2 * gain / (sr * decay) * Math.exp(-t / decay) * Math.sin(2 * Math.PI * hz * t);
    }
  }
  const node = ctx.createConvolver();
  node.normalize = false;
  node.buffer = ir;
  return node;
}

export function guitarAmp(ctx, output, options) {
  const input = new GainNode(ctx, { channelCount: 1, channelCountMode: "explicit" });
  const eq = (type, frequency, Q = 0, gain = 0) => new BiquadFilterNode(ctx, { type, frequency, Q, gain });
  const drive = ctx.createGain(), level = ctx.createGain(), touch = ctx.createGain();
  const mids = eq("peaking", 1570, .85), tone = eq("highshelf", 1910);
  // Web Audio の lowpass/highpass の Q は dB。2段でキャビネットの高域を落とす。
  const hi1 = eq("lowpass", 4650, -4), hi2 = eq("lowpass", 4650, 1);
  input.connect(eq("highpass", 110, -3)).connect(eq("lowshelf", 360, 0, -4))
    .connect(eq("peaking", 1250, .65, 3)).connect(drive).connect(tube(ctx, .25, 2.7))
    .connect(eq("highpass", 72, -3)).connect(eq("lowpass", 5600, -3))
    .connect(tube(ctx, -.09, 1.65)).connect(eq("highpass", 76, -3))
    .connect(cabinet(ctx)).connect(eq("peaking", 365, 1.15, -2.4)).connect(mids)
    .connect(eq("peaking", 670, 1.1, -1.7)).connect(eq("peaking", 3650, 2.1, -2)).connect(tone).connect(hi1).connect(hi2)
    .connect(level).connect(touch).connect(output);
  // 左右の短い初期反射。芯は中央に残す。
  for (const [time, side] of [[.013, -1], [.021, 1]]) {
    touch.connect(new DelayNode(ctx, { delayTime: time })).connect(eq("lowpass", 3800, -3))
      .connect(new StereoPannerNode(ctx, { pan: side })).connect(new GainNode(ctx, { gain: .17 })).connect(output);
  }

  function set({ preset, drive: amount, tone: color }, live = true) {
    const amp = amps[preset], now = ctx.currentTime;
    const change = (param, target) => {
      if (live) param.setTargetAtTime(target, now, .018);
      else param.value = target;
    };
    change(drive.gain, .6 * 10 ** (amount / 62));
    change(level.gain, .113 * (1 + .86 * Math.exp(-amount / 24)) * 10 ** ((50 - color) / 275));
    change(mids.gain, amp.mid);
    change(tone.gain, 3.6 + (color - 50) * .14);
    change(hi1.frequency, amp.cut);
    change(hi2.frequency, amp.cut);
  }
  set(options, false);
  return { input, set, touch: touch.gain };
}

// 譜面上で分けた「食い」「揺れ」の区間も発音は一度。小節に分ける前に戻す。
export function joinGuitar(notes) {
  const out = [];
  for (const note of notes) {
    const prev = out.at(-1);
    if (note.tsuzuki && prev && prev.t + prev.d === note.t && prev.p.length === note.p.length && prev.p.every((p, i) => p === note.p[i])) {
      if (note.pa) Object.assign(prev, { vibratoAt: prev.d, vb: note.vb, vr: note.vr });
      prev.d += note.d;
      prev.rl = note.rl;
    } else {
      out.push({ ...note });
    }
  }
  return out;
}

// スライドとチョーキングは最後を緩める。ビブラートは音程を上げる方向だけに。
export function guitarPitch(e, tick, length) {
  const points = new Float32Array(Math.ceil(length * 200) + 1);
  const start = (e.vibratoAt ?? 6) * tick, rate = e.vr || 5.3;
  for (let i = 0; i < points.length; i++) {
    const t = i * length / (points.length - 1), u = Math.min(1, t / (e.sd || .04));
    let cents = (e.sl || 0) * 100 * (1 - u) ** 2;
    if (e.vb && t > start) {
      const s = t - start;
      const phase = rate * s + .032 * Math.sin(9 * s);
      cents += Math.min(1, s / .17) * e.vb * 68 * Math.sin(Math.PI * phase) ** 2;
    }
    points[i] = cents;
  }
  return points;
}
