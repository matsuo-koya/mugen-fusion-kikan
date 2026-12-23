# 主役の音(単音の線)から旋律と音色を数字にして抜き出す。使い方: python nuku.py 主役.wav 出力.json [ドラム.wav か bpm]
# 旋律: 音の並び(時刻・長さ・高さ)、句、間、音程の動き、押し上げ、ビブラート。音色: 帯域、倍音の並び、立ち上がり、伸び
import sys, json, numpy as np, librosa
p, out = sys.argv[1], sys.argv[2]; hint = sys.argv[3] if len(sys.argv) > 3 else None; FMIN = float(sys.argv[4]) if len(sys.argv) > 4 else 110   # FMIN: これより低い音は主役とみなさない(伴奏のギターを外す)
sr = 22050; y, _ = librosa.load(p, sr=sr, mono=True); hop = 128
f0, vf, vp = librosa.pyin(y, fmin=FMIN, fmax=2100, sr=sr, hop_length=hop, frame_length=1024, fill_na=None)
rms = librosa.feature.rms(y=y, frame_length=1024, hop_length=hop)[0][:len(f0)]
db = 20*np.log10(rms+1e-9); yuka = np.percentile(db, 95) - 34
m = 69 + 12*np.log2(np.where(vf & (f0 > 0), f0, np.nan)/440); m[db < yuka] = np.nan; m[vp < 0.5] = np.nan
dt = hop/sr
# 音に区切る: 高さが半音の 0.6 以上動いたら別の音。短い途切れ(30 ms)はつなぐ
notes = []; i = 0; N = len(m)
while i < N:
    if np.isnan(m[i]): i += 1; continue
    j = i; ref = [m[i]]; gap = 0; last = i
    while j + 1 < N:
        x = m[j+1]
        if np.isnan(x):
            gap += 1
            if gap * dt > 0.03: break
        else:
            med = np.median(ref[-12:])
            if abs(x - med) > 0.6 and len(ref) > 4: break
            ref.append(x); gap = 0; last = j + 1
        j += 1
    if (last - i + 1) * dt >= 0.045:
        seg = m[i:last+1]; seg = seg[~np.isnan(seg)]; ochi = float(np.median(seg[len(seg)//3:]))
        notes.append(dict(t=i*dt, d=(last-i+1)*dt, p=ochi, i0=i, i1=last, hajime=float(np.median(seg[:3]) - ochi)))
    i = last + 1
# つながった滑り(押し上げ・スライド)をまとめる: 直前の音と切れ目なく、半音〜全音半上へ着く短い音は、次の音の頭とみなす
mat = []
for n in notes:
    if mat and n["t"] - (mat[-1]["t"] + mat[-1]["d"]) < 0.02 and mat[-1]["d"] < 0.09 and 0.5 < n["p"] - mat[-1]["p"] < 3.6:
        a = mat.pop(); n = dict(n, t=a["t"], d=n["t"] + n["d"] - a["t"], i0=a["i0"], hajime=a["p"] - n["p"])
    mat.append(n)
notes = mat
# 拍
if hint and hint.endswith(".wav"):
    yd, _ = librosa.load(hint, sr=sr, mono=True); bpm = float(np.atleast_1d(librosa.beat.beat_track(y=yd, sr=sr, hop_length=256)[0])[0])
else: bpm = float(hint) if hint else float(np.atleast_1d(librosa.beat.beat_track(y=y, sr=sr)[0])[0])
haku = 60/bpm; j16 = haku/4
# ビブラート
def vib(n):
    seg = m[n["i0"]:n["i1"]+1]
    if n["d"] < 0.35 or np.isnan(seg).mean() > 0.2: return None
    s = seg[int(0.12/dt):]; s = s[~np.isnan(s)]
    if len(s) < 40: return None
    s = s - np.polyval(np.polyfit(np.arange(len(s)), s, 1), np.arange(len(s)))
    sp = np.abs(np.fft.rfft(s*np.hanning(len(s)), 4096)); fr = np.fft.rfftfreq(4096, dt); k = (fr > 3.5) & (fr < 9)
    pk = fr[k][np.argmax(sp[k])]; fuka = float(np.percentile(s, 95) - np.percentile(s, 5)) * 50
    tsuyoi = sp[k].max() > 3 * np.median(sp[(fr > 1) & (fr < 15)])
    return (float(pk), fuka) if tsuyoi and fuka > 12 else (0.0, fuka)
ps = np.array([n["p"] for n in notes]); ds = np.array([n["d"] for n in notes]); ts = np.array([n["t"] for n in notes])
iv = np.diff(np.round(ps)); gaps = ts[1:] - (ts[:-1] + ds[:-1])
ku = []; a = 0
for i in range(1, len(notes)+1):
    if i == len(notes) or gaps[i-1] > haku/2: ku.append((a, i)); a = i
kuL = np.array([(ts[b-1] + ds[b-1] - ts[a]) / haku for a, b in ku]); kuN = np.array([b - a for a, b in ku])
vs = [v for v in (vib(n) for n in notes) if v is not None]; vy = [v for v in vs if v[0] > 0]
q = lambda a, pp: float(np.percentile(a, pp)) if len(a) else None
naka = iv[gaps < haku/2] if len(iv) else iv
pos = np.round((ts / j16)) % 4
F = dict(bpm=round(bpm, 1), oto=len(notes), nagasa=round(len(y)/sr, 1), oto_per_haku=round(len(notes) * haku / max(1e-9, sum(ds) + sum(g for g in gaps if g < haku/2)), 2),
    naru_wariai=round(float(np.sum(ds) / (len(y)/sr)), 2),
    nagasa16=dict(p25=round(q(ds, 25)/j16, 2), p50=round(q(ds, 50)/j16, 2), p75=round(q(ds, 75)/j16, 2), p95=round(q(ds, 95)/j16, 2)),
    mijikai=round(float(np.mean(ds <= j16*1.3)), 2), nagai=round(float(np.mean(ds >= haku)), 2),
    ontei=dict(onaji=round(float(np.mean(naka == 0)), 2), jun=round(float(np.mean((np.abs(naka) >= 1) & (np.abs(naka) <= 2))), 2), san=round(float(np.mean((np.abs(naka) >= 3) & (np.abs(naka) <= 4))), 2),
               go=round(float(np.mean((np.abs(naka) >= 5) & (np.abs(naka) <= 7))), 2), tobi=round(float(np.mean(np.abs(naka) >= 8)), 2), ue=round(float(np.mean(naka > 0)), 2)),
    takasa=dict(p10=round(q(ps, 10), 1), p50=round(q(ps, 50), 1), p90=round(q(ps, 90), 1)),
    ku=dict(kazu=len(ku), haku_p50=round(q(kuL, 50), 2), haku_p90=round(q(kuL, 90), 2), oto_p50=q(kuN, 50), ma_haku_p50=round(q(gaps[gaps > haku/2], 50)/haku, 2) if (gaps > haku/2).any() else None),
    ichi=dict(omote=round(float(np.mean(pos == 0)), 2), ura8=round(float(np.mean(pos == 2)), 2), ura16=round(float(np.mean((pos == 1) | (pos == 3))), 2)),
    oshiage=round(float(np.mean([n["hajime"] < -0.7 for n in notes])), 2), oshiage_haba=round(float(np.median([-n["hajime"] for n in notes if n["hajime"] < -0.7] or [0])), 2),
    vib=dict(nagai_oto=len(vs), kakaru=round(len(vy)/max(1, len(vs)), 2), hz=round(float(np.median([v[0] for v in vy])), 1) if vy else None, cent=round(float(np.median([v[1] for v in vy])), 0) if vy else None))
# 音色
S = np.abs(librosa.stft(y, n_fft=4096, hop_length=hop))**2; fr = librosa.fft_frequencies(sr=sr, n_fft=4096); naru = ~np.isnan(m[:S.shape[1]])
Sn = S[:, :len(naru)][:, naru]; tot = Sn.sum(); e = [0, 200, 500, 1000, 2000, 4000, 8000, sr/2]
taiiki = [round(float(10*np.log10(Sn[(fr >= a) & (fr < b)].sum()/tot + 1e-12)), 1) for a, b in zip(e, e[1:])]
cent = float(np.sum(fr[:, None]*Sn)/tot)
H = []
for k in np.where(naru)[0][::4]:
    f = 440*2**((m[k]-69)/12)
    if f*10 > sr/2: continue
    amp = [S[max(0, int(round(f*h/(sr/4096)))-1):int(round(f*h/(sr/4096)))+2, k].max() for h in range(1, 11)]
    H.append(10*np.log10(np.array(amp)/max(amp) + 1e-9))
bai = [round(float(x), 1) for x in np.median(np.array(H), axis=0)] if H else None
tachi = []; nobi = []
for n in notes:
    seg = rms[max(0, n["i0"]-6):n["i1"]+1]
    if len(seg) < 12: continue
    pk = seg.max(); k1 = np.argmax(seg >= 0.9*pk); k0 = np.where(seg[:k1+1] <= 0.2*pk)[0]
    if len(k0): tachi.append((k1 - k0[-1]) * dt * 1000)
    if n["d"] > 0.5: s = db[n["i0"]+int(0.1/dt):n["i1"]]; nobi.append(float(np.polyfit(np.arange(len(s))*dt, s, 1)[0]))
ov = db[naru[:len(db)] if len(naru) >= len(db) else np.pad(naru, (0, len(db)-len(naru)))]
T = dict(taiiki_dB=taiiki, omosa_hz=round(cent), baion_dB=bai, tachi_ms=round(q(np.array(tachi), 50), 1) if tachi else None, nobi_dB_s=round(float(np.median(nobi)), 1) if nobi else None,
    kyoujaku_dB=round(q(ov, 90) - q(ov, 10), 1), hirasa=round(float(np.median(librosa.feature.spectral_flatness(S=np.sqrt(Sn)))), 4))
json.dump(dict(senritsu=F, neiro=T, oto=[dict(t=round(n["t"], 3), d=round(n["d"], 3), p=round(n["p"], 2), h=round(n["hajime"], 2)) for n in notes]), open(out, "w"), ensure_ascii=False)
print(json.dumps(dict(senritsu=F, neiro=T), ensure_ascii=False))
