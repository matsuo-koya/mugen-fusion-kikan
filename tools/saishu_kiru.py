# 弾き直しのステムから、選んだ長い音をサンプルとして切り出す。頭は音の出だしの 2 ms 手前、終わりは 40 ms で絞る。高さを測って、ずれは速さを変えて直す。大きさをそろえる
# 音より短い録音は鳴りやんでしまうので、伸びの部分を継いで全部 4 秒にそろえる
# 使い方: python saishu_kiru.py ステム.wav 出力の置き場 高さ:始まり:長さ …   (始まりと長さは saishu_miru.py の表から)
import sys, os, numpy as np, librosa, soundfile as sf
NAGASA = 4.0   # そろえる長さ(秒)。fusion.js の ROKUON と同じにする
NA = ["C", "Cs", "D", "Ds", "E", "F", "Fs", "G", "Gs", "A", "As", "B"]
y, sr = sf.read(sys.argv[1], always_2d=True); out = sys.argv[2]; os.makedirs(out, exist_ok=True); mono = y.mean(1)
for s in sys.argv[3:]:
    p, t, d = s.split(":"); p = int(p); t = float(t); d = float(d); f = 440 * 2 ** ((p - 69) / 12)
    # 出だし: 前後 150 ms で、大きさがいちばん急に上がる所
    a = int((t - 0.15) * sr); w = mono[max(0, a):a + int(0.3 * sr)]; e = np.convolve(w ** 2, np.ones(int(0.004 * sr)) / int(0.004 * sr), "same"); db = 10 * np.log10(e + 1e-10); k = int(0.008 * sr); on = max(0, a) + int(np.argmax(db[k:] - db[:-k])) + k // 2 - int(0.002 * sr)
    seg = y[on:on + int(d * sr)]; m = seg.mean(1)
    fy = f / 2 if p >= 70 else f   # 高い音は yin が暴れるので 1 オクターブ下の周期で測る(ずれのセントは同じ)
    f0 = librosa.yin(m.astype(np.float32), fmin=fy * 0.8, fmax=fy * 1.25, sr=sr, frame_length=4096, hop_length=512); c = 1200 * np.log2(f0 / fy); c = c[4:-4]; zure = float(np.median(c)); yure = float(np.percentile(c, 92) - np.percentile(c, 8))
    r = 2 ** (zure / 1200); seg = np.stack([librosa.resample(seg[:, ch].astype(np.float32), orig_sr=sr * r, target_sr=sr) for ch in range(seg.shape[1])], 1) if abs(zure) > 3 else seg
    # 頭を整える: 切り出した頭には、前の音の残りや、音程の定まらない所、いったん音量が落ちる所がある(2026-12-23 持ち主「遅れ気味に入る」の原因)。音程が落ち着いて音量も戻った所から始める
    hp = int(0.01 * sr); fl = int(sr / fy * 4); mm0 = seg.mean(1).astype(np.float32); cc = 1200 * np.log2(librosa.yin(mm0[:int(0.5 * sr)], fmin=fy * 0.7, fmax=fy * 1.4, sr=sr, frame_length=fl, hop_length=hp, center=False) / fy) - zure
    lv = np.array([10 * np.log10(np.mean(mm0[i * hp:i * hp + hp] ** 2) + 1e-12) for i in range(len(cc))]); sus = np.median(lv[20:]); k0 = next((i for i in range(len(cc) - 4) if np.all(np.abs(cc[i:i + 4]) < 30) and np.all(lv[i:i + 4] > sus - 2.5)), 0)
    seg = seg[k0 * hp:].copy(); atama = k0 * 10
    # 伸ばす: 鳴りが落ち着いた所(0.45 秒)から終わりの手前までを、波の形が合う位置で重ねてつなぎ、NAGASA 秒にする(歪んだ音は伸びが平らなので継ぎ目が目立ちにくい)
    xf = int(0.12 * sr); la = int(0.45 * sr); lb = len(seg) - int(0.1 * sr); out_ = seg[:lb].copy(); mm = seg.mean(1)
    while len(out_) < NAGASA * sr:
        tail = out_[-xf:].mean(1); best = max(range(la, la + int(sr / f * 2) + 1), key=lambda i: float(np.dot(tail, mm[i:i + xf]))); w = np.sin(np.linspace(0, np.pi / 2, xf))[:, None]
        out_[-xf:] = out_[-xf:] * np.cos(np.linspace(0, np.pi / 2, xf))[:, None] + seg[best:best + xf] * w; out_ = np.concatenate([out_, seg[best + xf:lb]])
    seg = out_[:int(NAGASA * sr)]
    n = int(0.04 * sr); seg[-n:] *= np.linspace(1, 0, n)[:, None]; seg[:int(0.003 * sr)] *= np.linspace(0, 1, int(0.003 * sr))[:, None]
    rms = np.sqrt(np.mean(seg[int(0.1 * sr):int(0.8 * sr)] ** 2)); seg = seg * (0.12 / rms); na = f"{NA[p % 12]}{p // 12 - 1}"
    sf.write(f"{out}/{na}.flac", seg, sr, subtype="PCM_16"); print(na, p, "頭", round(on / sr, 3), "長さ", round(len(seg) / sr, 2), "ずれ", round(zure), "揺れ", round(yure), "山", round(float(np.abs(seg).max()), 2), "頭を削った ms", atama)
