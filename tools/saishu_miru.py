# 採取用の譜面(tools/saishu.mjs)を弾き直したステムから、サンプルに使える長い音を探す。採譜(bp.py の出力)で的の高さの長い音を拾い、きれいさを測る
# 使い方: python saishu_miru.py ステム.wav 採譜.json 出力.json   表: 高さ 始まり 長さ 高さのずれ(セント) 揺れ(セント) 混ざりの少なさ(その音の倍音の帯に入る割合) 大きさ
import sys, json, numpy as np, librosa
TAKASA = [40, 45, 48, 54, 57, 60, 66, 69, 72, 75, 81, 84]
sr = 22050; hop = 128; nf = 8192; y, _ = librosa.load(sys.argv[1], sr=sr, mono=True); S = np.abs(librosa.stft(y, n_fft=nf, win_length=2048, hop_length=hop)) ** 2; fr = np.arange(S.shape[0]) * sr / nf; dt = hop / sr
obi = lambda f, c: (fr >= f * 2 ** (-c / 1200)) & (fr <= f * 2 ** (c / 1200)); R = []
for a0, b0, p, v in json.load(open(sys.argv[2])):
    if b0 - a0 < 0.9 or not 38 <= p <= 86: continue
    f = 440 * 2 ** ((p - 69) / 12); a = int(a0 / dt); b = min(S.shape[1] - 1, int(b0 / dt)); H = np.zeros(S.shape[0], bool)
    for h in range(1, 200):
        if f * h < sr / 2: H |= obi(f * h, 40)
    en = S[H, a:b].sum(0); zen = S[:, a:b].sum(0) + 1e-12; B = obi(f, 150); Sb = S[B, a:b]; fb = fr[B]; c = 1200 * np.log2(fb[Sb.argmax(0)] / f); c = c[int(0.15 / dt):]
    # オクターブの見分け: 半分・基音・2 倍・1.5 倍の所の強さ(基音との差 dB)。2 倍が基音よりずっと強ければ実際は 1 オクターブ上、半分と 1.5 倍が強ければ下
    M = S[:, a + int(0.15 / dt):b].mean(1); lv = lambda x: 10 * np.log10(M[obi(f * x, 50)].max() + 1e-12); okt = [round(lv(x) - lv(1)) for x in (0.5, 1.5, 2, 3)]
    R.append(dict(p=p, t=round(a0, 2), d=round(b0 - a0, 2), zure=round(float(np.median(c))), yure=round(float(np.percentile(c, 92) - np.percentile(c, 8))), junsui=round(float(np.median(en / zen)), 2), db=round(float(10 * np.log10(np.median(zen))), 1), okt=okt))
R.sort(key=lambda r: (r["p"], r["t"])); json.dump(R, open(sys.argv[3], "w"))
for r in R: print(r["p"], r["t"], r["d"], r["zure"], r["yure"], r["junsui"], r["db"], r["okt"])
