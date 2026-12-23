# 同じ楽譜を弾いた 2 つの音源を、音符 1 つずつ比べるための計器。楽譜(こちらの音の並び)の時刻に合わせて、主役の音から音符ごとの弾き方と音色を測る
# 使い方: python niteru.py 主役.wav 並び.json 出力.json [採譜.json]   採譜を渡すと時刻のずれ(弾き直しで伸び縮みした分)を先に合わせる
# 並び: [[始まり, 終わり, 高さ, 強さ, 重ねた数, ビブラート, 押し上げ, 滑り, 左手, 小節], …]
import sys, json, numpy as np, librosa
wav, narabi, out = sys.argv[1:4]; saifu = sys.argv[4] if len(sys.argv) > 4 else None
mo = [e for e in json.load(open(narabi))]; sr = 22050; hop = 64; nf = 4096; dt = hop / sr
y, _ = librosa.load(wav, sr=sr, mono=True); S = np.abs(librosa.stft(y, n_fft=nf, win_length=1024, hop_length=hop)) ** 2; fr = np.arange(S.shape[0]) * sr / nf; NT = S.shape[1]
# 1) 時刻合わせ: 同じ高さの採譜音を探し、ずれの中央値を時間に沿ってならす
if saifu:
    al = json.load(open(saifu)); ts = np.array([e[0] for e in mo])
    def sagasu(off0, haba):
        r = []
        for a, b, p, *_ in mo:
            c = [x[0] - a for x in al if x[2] == p and abs(x[0] - a - off0(a)) < haba]
            r.append(min(c, key=lambda d: abs(d - off0(a))) if c else np.nan)
        return np.array(r)
    # 粗く: 区間ごとに一致がいちばん多いずれ
    def ara(a):
        k = (ts > a - 8) & (ts < a + 8); best = (0, 0)
        for o in np.arange(-4, 4, 0.05):
            n = sum(any(x[2] == m[2] and abs(x[0] - m[0] - o) < 0.1 for x in al) for m, kk in zip(mo, k) if kk)
            if n > best[0]: best = (n, o)
        return best[1]
    kado = {round(a): ara(a) for a in np.arange(0, ts.max() + 4, 4)}; off0 = lambda a: kado[round(a / 4) * 4]
    z = sagasu(off0, 0.18); ok = ~np.isnan(z)
    def off(a):
        k = ok & (np.abs(ts - a) < 5); return float(np.median(z[k])) if k.sum() >= 3 else off0(a)
    print("時刻合わせ: 一致", round(float(ok.mean()), 2), "ずれ", [round(off(a), 2) for a in (2, 10, 50, 60, 70, 78)], file=sys.stderr)
else: off = lambda a: 0.0
def obi(f, haba_c):   # f のまわり ±haba_c セントの帯
    return (fr >= f * 2 ** (-haba_c / 1200)) & (fr <= f * 2 ** (haba_c / 1200))
R = []
for i, e in enumerate(mo):
    a, b, p, v, kasane, vb, bg, sl, hidari, bar = e; a0 = a + off(a); d = b - a; f = 440 * 2 ** ((p - 69) / 12)
    k0 = int((a0 - 0.12) / dt); k1 = int((a0 + d + 0.25) / dt)
    if k0 < 0 or k1 >= NT: continue
    B = obi(f, 250); en = S[B, k0:k1].sum(0) + S[obi(2 * f, 120), k0:k1].sum(0); db = 10 * np.log10(en + 1e-12)
    # 立ち上がり: 予定の時刻の前後 90 ms で、いちばん急に上がる所
    w0 = int(0.03 / dt); w1 = int(0.21 / dt); df = db[4:] - db[:-4]; ko = w0 + int(np.argmax(df[w0:w1])) + 2; on = (k0 + ko) * dt
    nx = mo[i + 1][0] + off(mo[i + 1][0]) if i + 1 < len(mo) else a0 + d + 0.25; ke = min(len(db), int((min(nx, a0 + d + 0.2) - k0 * dt) / dt))
    seg = db[ko:ke]
    if len(seg) < 8: continue
    pk = seg[:max(4, int(0.08 / dt))].max(); naru = np.where(seg > pk - 18)[0]; nagasa = (naru[-1] + 1) * dt if len(naru) else 0
    tachi = None; mae = db[max(0, ko - int(0.05 / dt)):ko + int(0.06 / dt)]; lo_ = np.where(mae <= pk - 14)[0]; hi_ = np.where(mae >= pk - 2)[0]
    if len(lo_) and len(hi_) and hi_[0] > lo_[lo_ < hi_[0]][-1] if len(lo_[lo_ < (hi_[0] if len(hi_) else 0)]) else False: tachi = (hi_[0] - lo_[lo_ < hi_[0]][-1]) * dt * 1000
    # 高さの線
    Sb = S[B, k0 + ko:k0 + ke]; fb = fr[B]; j = Sb.argmax(0); j = np.clip(j, 1, len(fb) - 2); al_, be, ga = (np.log(Sb[j + q, np.arange(Sb.shape[1])] + 1e-12) for q in (-1, 0, 1))
    ff = fb[j] + 0.5 * (al_ - ga) / (al_ - 2 * be + ga + 1e-12) * (fb[1] - fb[0]); c = 1200 * np.log2(ff / f); c[seg < pk - 18] = np.nan
    ochi = np.nanmedian(c[len(c) // 2:]) if np.isfinite(c[len(c) // 2:]).any() else np.nan; hajime = np.nanmedian(c[:max(3, int(0.025 / dt))]) - ochi if np.isfinite(c[:8]).any() else np.nan
    vib = None
    if nagasa > 0.42:
        s = c[int(0.12 / dt):int(nagasa / dt)]; s = s[np.isfinite(s)]
        if len(s) > 80:
            s = s - np.polyval(np.polyfit(np.arange(len(s)), s, 2), np.arange(len(s))); sp = np.abs(np.fft.rfft(s * np.hanning(len(s)), 8192)); q = np.fft.rfftfreq(8192, dt); kk = (q > 3.5) & (q < 9)
            haba = float(np.percentile(s, 92) - np.percentile(s, 8)); tsu = sp[kk].max() > 3.5 * np.median(sp[(q > 1) & (q < 20)])
            vib = [round(float(q[kk][np.argmax(sp[kk])]), 1) if tsu and haba > 14 else 0, round(haba)]
    # 倍音: 鳴りはじめ 25 ms と、そのあとの伸び
    def bai(x0, x1):
        if x1 - x0 < 3: return None
        fc = f * 2 ** ((ochi if np.isfinite(ochi) else 0) / 1200); am = [S[obi(fc * h, 60), k0 + x0:k0 + x1].max(0).mean() for h in range(1, 9) if fc * h * 1.04 < sr / 2]
        return [round(float(10 * np.log10(x / am[0] + 1e-9)), 1) for x in am]
    atama = bai(ko, ko + int(0.025 / dt)); nobi = bai(ko + int(0.05 / dt), ko + max(int(0.05 / dt) + 3, min(ke - ko, int(nagasa / dt))))
    kata = float(np.polyfit(np.arange(len(seg[int(0.08 / dt):int(nagasa / dt)])) * dt, seg[int(0.08 / dt):int(nagasa / dt)], 1)[0]) if nagasa > 0.4 else None
    R.append(dict(t=round(a, 3), off=round(a0 - a, 3), bar=bar, p=p, d=round(d, 3), v=round(v, 3), kasane=kasane, vb=round(vb, 2), bg=round(bg, 2), sl=sl, hidari=hidari, zure=round((on - a0) * 1000, 1), oto_db=round(float(pk), 1),
        nagasa=round(float(nagasa), 3), tachi=tachi and round(tachi, 1), hajime=None if not np.isfinite(hajime) else round(float(hajime)), vib=vib, atama=atama, nobi=nobi, kata=kata and round(kata, 1)))
json.dump(R, open(out, "w"))
# まとめ
A = lambda k, c=lambda r: True: np.array([r[k] for r in R if c(r) and r[k] is not None], float); q = lambda x, p: round(float(np.percentile(x, p)), 1) if len(x) else None
tan = lambda r: r["kasane"] == 1; na = lambda r: tan(r) and r["d"] >= 0.45; mi = lambda r: tan(r) and r["d"] < 0.25
v = A("v", tan); od = A("oto_db", tan); kei = np.polyfit(v, od, 1)[0] if len(v) > 5 else 0
bm = lambda key, c: [round(float(x), 1) for x in np.median(np.array([r[key][:6] for r in R if c(r) and r[key] and len(r[key]) >= 6]), 0)]
vb = [r["vib"] for r in R if na(r) and r["vib"]]
M = dict(oto=len(R), zure_ms=dict(p50=q(A("zure"), 50), haba=round(q(A("zure"), 84) - q(A("zure"), 16), 1)),
    kyoujaku=dict(haba_dB=round(q(od, 90) - q(od, 10), 1), v1_atari_dB=round(float(kei), 1), soukan=round(float(np.corrcoef(v, od)[0, 1]), 2)),
    nagasa_hi=dict(mijikai=q(A("nagasa", mi) / A("d", mi), 50), naka=q(A("nagasa", lambda r: tan(r) and 0.25 <= r["d"] < 0.45) / A("d", lambda r: tan(r) and 0.25 <= r["d"] < 0.45), 50), nagai=q(A("nagasa", na) / A("d", na), 50)),
    tachi_ms=q(A("tachi"), 50), hajime_cent=dict(p50=q(A("hajime", tan), 50), shita50=round(float(np.mean(A("hajime", tan) < -50)), 2), ue50=round(float(np.mean(A("hajime", tan) > 50)), 2)),
    vib=dict(nagai=len(vb), kakaru=round(float(np.mean([x[0] > 0 for x in vb])), 2) if vb else None, hz=q(np.array([x[0] for x in vb if x[0] > 0]), 50), cent=q(np.array([x[1] for x in vb if x[0] > 0]), 50)),
    kata_dB_s=q(A("kata", na), 50), bai_atama=bm("atama", tan), bai_nobi=bm("nobi", tan), bai_nobi_nagai=bm("nobi", na))
print(json.dumps(M, ensure_ascii=False))
