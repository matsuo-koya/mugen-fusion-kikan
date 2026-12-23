# 音の頭のカチッという雑音を測る。niteru.py の出力(音符ごとの時刻)を使い、頭 12 ms の高域(3.5 kHz から上)が、その音の伸びの高域より何 dB 大きいかを出す
# atama_tobidashi: 頭 25 ms の全帯域の山が、伸びより何 dB 飛び出しているか
# 使い方: python kachi.py 主役.wav niteru出力.json [ずれ秒の関数は niteru の zure に含まれないので、弾き直し版は 採譜.json も渡す]
import sys, json, numpy as np, librosa
y, sr = librosa.load(sys.argv[1], sr=22050, mono=True); R = json.load(open(sys.argv[2])); off = json.load(open(sys.argv[3])) if len(sys.argv) > 3 else None
S = np.abs(librosa.stft(y, n_fft=256, hop_length=32)) ** 2; fr = np.arange(129) * sr / 256; hi = S[fr >= 3500].sum(0); zen = S.sum(0); dt = 32 / sr; o = []; w = []; z = []
for r in R:
    if r["kasane"] != 1 or r["nagasa"] < 0.15: continue
    t = r["t"] + r.get("off", 0) + r["zure"] / 1000; k = int(t / dt); a = hi[max(0, k - 4):k + 5].max(); b = np.median(hi[k + int(0.06 / dt):k + int(0.14 / dt)]) + 1e-12
    o.append(10 * np.log10(a / b)); z.append(10 * np.log10(zen[max(0, k - 4):k + 9].max() / (np.median(zen[k + int(0.06 / dt):k + int(0.14 / dt)]) + 1e-12))); w.append(10 * np.log10(a / (np.median(zen[k + int(0.06 / dt):k + int(0.14 / dt)]) + 1e-12)))
print(json.dumps(dict(oto=len(o), atama_takai_dB=round(float(np.median(o)), 1), p90=round(float(np.percentile(o, 90)), 1), nobi_zentai_hi_dB=round(float(np.median(w)), 1), atama_tobidashi_dB=round(float(np.median(z)), 1), tobidashi_p90=round(float(np.percentile(z, 90)), 1))))
