# 音の並び(時刻 秒・長さ 秒・高さ MIDI)から旋律の癖を数える。採譜した相手にも、こちらの機関の出力にも同じ物差しを当てる
# 使い方: python senritsu.py 並び.json bpm [kara made]。並びは [[始まり, 終わり, 高さ, 強さ], …]
import sys, json, numpy as np
def ue(ev, lo=60):
    # いちばん上の声を主役とみなす: その音が鳴っている間の 6 割以上、もっと高い音が鳴っていないこと
    ev = sorted(ev); out = []
    for a, b, p, v in ev:
        if p < lo or b - a < 0.04: continue
        kaburi = sum(max(0, min(b, d) - max(a, c)) for c, d, q, _ in ev if q > p and c < b and d > a)
        if kaburi < 0.4 * (b - a): out.append([a, b, p, v])
    # 同じ高さで切れ目なく続く欠片はつなぐ
    m = []
    for n in out:
        if m and n[2] == m[-1][2] and n[0] - m[-1][1] < 0.03: m[-1][1] = n[1]
        else: m.append(list(n))
    return m
def kazoeru(ev, bpm):
    haku = 60 / bpm; j16 = haku / 4; ts = np.array([e[0] for e in ev]); te = np.array([e[1] for e in ev]); ps = np.array([e[2] for e in ev]); ds = te - ts
    ioi = np.diff(ts); gaps = ts[1:] - te[:-1]; iv = np.diff(ps); ku = []; a = 0
    for i in range(1, len(ev) + 1):
        if i == len(ev) or gaps[i-1] > haku / 2: ku.append((a, i)); a = i
    kuL = np.array([(te[b-1] - ts[a]) / haku for a, b in ku]); kuN = np.array([b - a for a, b in ku]); naka = iv[gaps <= haku / 2]; io = ioi[gaps <= haku / 2] / j16
    q = lambda x, p: round(float(np.percentile(x, p)), 2) if len(x) else None; w = lambda c: round(float(np.mean(c)), 2) if len(c) else None
    pos = np.round(ts / j16) % 4; zen = te[-1] - ts[0]
    # 句の中の向き: 同じ向きに 4 音以上つづく走句の割合
    hashiri = 0; k = 0
    for a, b in ku:
        s = np.sign(np.diff(ps[a:b])); run = 1
        for i in range(1, len(s)):
            run = run + 1 if s[i] == s[i-1] and s[i] != 0 else 1
            if run == 3: hashiri += 4
            elif run > 3: hashiri += 1
    return dict(oto=len(ev), byou=round(float(zen), 1), oto_per_haku=round(len(ev) / (zen / haku), 2), naru=round(float(ds.sum() / zen), 2),
        kankaku16=dict(p25=q(io, 25), p50=q(io, 50), p75=q(io, 75)), kizami=dict(j16ika=w(io <= 1.3), j8=w((io > 1.3) & (io <= 2.6)), j4=w((io > 2.6) & (io <= 5)), nagai=w(io > 5)),
        ontei=dict(onaji=w(naka == 0), jun=w((abs(naka) >= 1) & (abs(naka) <= 2)), san=w((abs(naka) >= 3) & (abs(naka) <= 4)), go=w((abs(naka) >= 5) & (abs(naka) <= 7)), tobi=w(abs(naka) >= 8)),
        hashiri=round(hashiri / len(ev), 2), takasa=dict(p10=q(ps, 10), p50=q(ps, 50), p90=q(ps, 90)),
        ku=dict(kazu=len(ku), haku_p50=q(kuL, 50), haku_p90=q(kuL, 90), oto_p50=q(kuN, 50), oto_p90=q(kuN, 90), ma_p50=q(gaps[gaps > haku / 2] / haku, 50), ma_p90=q(gaps[gaps > haku / 2] / haku, 90)),
        owari_nagai=w(np.array([ds[b-1] >= haku for a, b in ku])), ichi=dict(omote=w(pos == 0), ura8=w(pos == 2), ura16=w((pos == 1) | (pos == 3))))
if __name__ == "__main__":
    ev = json.load(open(sys.argv[1])); bpm = float(sys.argv[2])
    if len(sys.argv) > 4: ev = [e for e in ev if float(sys.argv[3]) <= e[0] < float(sys.argv[4])]
    if "--sono-mama" not in sys.argv: ev = ue(ev)
    print(json.dumps(kazoeru(ev, bpm), ensure_ascii=False))
