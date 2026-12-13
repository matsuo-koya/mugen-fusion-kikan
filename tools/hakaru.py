# ステムごとの大きさと帯域を場面ごとに測る。使い方: python3 tools/hakaru.py 名前 テンポ 場面の頭の小節,... ステム名...
import sys, wave, numpy as np
na, tempo, kugiri, stems = sys.argv[1], float(sys.argv[2]), [int(x) for x in sys.argv[3].split(',')], sys.argv[4:]
def yomu(p):
    w=wave.open(p); sr=w.getframerate(); ch=w.getnchannels(); sw=w.getsampwidth(); raw=w.readframes(w.getnframes())
    a=np.frombuffer(raw,dtype={2:np.int16,4:np.int32}[sw])/float(1<<(8*sw-1)); return a.reshape(-1,ch).mean(axis=1), sr
OBI=[(40,150),(150,400),(400,1000),(1000,2500),(2500,6000),(6000,16000)]
bar=240/tempo
print('ステム'.ljust(8),'peak ', ' '.join(f'{k:>6}' for k in kugiri[:-1]), ' | 帯域(全体)', ' '.join(f'{lo}-{hi}' for lo,hi in OBI))
for s in stems:
    x,sr=yomu(f'walzer/artifacts/{na}_{s}-wasm.wav' if s!='zen' else f'walzer/artifacts/{na}-wasm.wav')
    lv=[]
    for a,b in zip(kugiri[:-1],kugiri[1:]):
        seg=x[int(a*bar*sr):int(b*bar*sr)]; lv.append(20*np.log10(np.sqrt((seg**2).mean())+1e-9))
    S=np.abs(np.fft.rfft(x))**2/len(x)**2*2; f=np.fft.rfftfreq(len(x),1/sr)
    print(s.ljust(8), f'{np.abs(x).max():.2f}', ' '.join(f'{v:6.1f}' for v in lv), ' | ', ' '.join(f'{10*np.log10(S[(f>=lo)&(f<hi)].sum()+1e-20):6.1f}' for lo,hi in OBI))
