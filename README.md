# 無限フュージョン機関

押すたびに新しい曲を作り、止めるまで演奏し続ける日本のフュージョンバンド。
曲・メロディ・キメ・ソロ・伴奏は決まりごとと乱数で作り、ブラウザの Web Audio API で演奏する。演奏中に生成 AI へは問い合わせない。

[無限ジャズコンボ](https://github.com/matsuo-koya/mugen-jazz-combo) の土台の上に作った。

**ブラウザで聴く: https://matsuo-koya.github.io/mugen-fusion-kikan/**

## 曲調

| 選ぶ値 | 曲調 |
|---|---|
| `shissou` | 疾走 16 ビート。スラップベースと 16 分のカッティング |
| `sawayaka` | 爽快ポップ。8 ビート、指弾きのベース |
| `natsu` | 夏のラテン。カウベルとリムショット |
| `kouha` | 硬派マイナー。短調、歪んだギター |
| `soul` | ソウルなハモンド。ハモンドが旋律とソロと伴奏、指弾きのベース、コンガ |

主役は曲ごとにリリコン(シンセで作った吹く楽器の音)かギターに替わる。ソウルなハモンドではハモンドかギター。
曲の形は、イントロ、A メロ 2 回、B メロ、サビ、ソロ 2 人、B メロ、サビ、ハモりのサビ、エンディング。

## ギターを聴き比べる

[ギターが主役の曲を開く](https://matsuo-koya.github.io/mugen-fusion-kikan/?fuu=kouha&seed=3) → 「演奏を始める」。ドラムの入りとイントロのあと、A メロからギターが鳴る。演奏中に「リードギター」を切り替えると、歪みと明るさのつまみもその音色の値に戻る。曲とテンポは変わらない。

| 音色 | 特徴 | URL の値 |
|---|---|---|
| Fusion Lead | 中域に芯を残した標準のリード | `amp=fusion` |
| Hot Lead | 高いゲインで倍音を強調 | `amp=hot` |
| Warm Drive | ゲインと高域を抑えた柔らかい音 | `amp=warm` |

- `?fuu=kouha&seed=3&amp=hot&drive=70&tone=55` のように初期値を指定できる。歪みと明るさは 0〜100。旧 `?gtr=mukashi` は Warm Drive に対応する。
- `&dake=gtr` を付けるとリードギターだけが聴ける。ほかのパートだけの小節は無音。
- リードはクリーンの録音を使い、弦を合わせてからアンプに通す。入力 EQ、4 倍オーバーサンプリングの非対称歪み 2 段、合成したキャビネットのインパルス応答、出力 EQ、左右で時刻の違う反射とディレイを使う。特定機種の実測モデルではない。
- 食って入る音とビブラートの後半を前の音につなぎ、同じ弦の音程を時間に沿って変える。ハンマリングとプリングではピックが当たる瞬間を飛ばす。カッティングは別系統で鳴らす。

## 中身

- `fusion.js` が曲と演奏データを作る。1 拍は 12、1 小節は 48。
- `web/main.js` が 44 小節の譜面を更新し、音声時計で小節の開始時刻を決める。舞台、五線譜、MP4 収録で同じ演奏を使う。音量つまみはモニター専用。ギターの調整は録音にも入る。
- `web/audio.js` が全パートを再生する。ギターとドラムの FLAC は同じサイトから初回に読み込む。外部の音源サーバー、WASM、AudioWorklet は不要。
- `web/guitar.js` がリードギターの奏法とアンプを担当する。
- `tools/build.mjs` が GitHub Pages 用の `docs/` を作る。別サーバー用は `sh tools/kubaru.sh all`（配り先は `tools/kubaru.local`）。
- 旧版と比較するため、従来の書き出し用に `tools/ikkyoku.mjs`、`tools/stem.sh`、`audio/gtrs/`、[walzer](https://github.com/matsuo-koya/walzer) サブモジュールを残している。これらのツールの音色はブラウザ版とは異なる。

## 用意

```sh
npm ci
npm test
npm run build
python3 -m http.server 8000 --directory docs
```

## 画面の切り替え(URL)

- `?fuu=shissou|sawayaka|natsu|kouha|soul` 曲調を決める(無ければおまかせ)
- `?seed=数` 同じ演奏を再現する
- `?mute=1` 音を出さずに動かす(収録には音が入る)
- `?tanshuku=1` テーマ 1 回だけの短い曲にする

## 音源の出どころ

- ギターは [tonejs-instruments](https://github.com/nbrosowsky/tonejs-instruments) の guitar-electric（Nicholaus P. Brosowsky、[CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)）。頭の無音を切って FLAC に変換した。録音の詳細は `audio/gtr/CREDITS.txt`。
- ドラムは uzu-drumkit（Unlicense）。出典と変換方法は `audio/UZU-SOURCES.json` に記録している。
- リリコン、シンセ、パッド、ブラス、ハモンド、コンガ、エレピ、ベースはブラウザで合成する。

## ライセンス

このリポジトリのコードは MIT ライセンス（[LICENSE](LICENSE)）。各音源と従来の書き出し用の walzer にはそれぞれの許諾が適用される。
