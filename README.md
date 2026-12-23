# 無限フュージョン機関

押すたびに新しい曲を作り、止めるまで演奏し続ける日本のフュージョンバンド。
曲・メロディ・キメ・ソロ・伴奏は決まりごとと乱数で作り、音は [walzer](https://github.com/DominikScholz/walzer) が鳴らす。演奏中に生成 AI へは問い合わせない。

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

## 中身

- `fusion.js` 曲と演奏を作る。音は出さず、walzer の曲(文字列)を書き出す
- `web/` 画面。44 小節の輪を walzer に鳴らさせ、鳴っている所より先の小節だけを書き足し続ける。立体のステージ(three.js)、流れる五線譜、MP4 収録
- `audio/gtr/` カッティングのギターの録音(頭の無音を切ったもの)
- `audio/gtrs/` リードギターの音。歪んだギターの長い音を 12 個、3 半音おきに切り出したもの。あいだの高さは近い音をずらして鳴らす。前の音に戻すには URL に `?gtr=mukashi`
- `walzer/` 演奏エンジン walzer(MIT、Dominik Scholz 作)に手を入れたもの(https://github.com/matsuo-koya/walzer の枝 `fusion-fx`)。歪みの後ろの音色の段(`postlpf` `posthpf` `posteq`)と、左右に広がるコーラス(`space`)を足してある。リードギターはこのコーラスを使う
- `docs/` GitHub Pages に出している一式(`tools/pages.sh` が作る)
- `tools/kubaru.sh` まとめて自分のサーバーへ配る(配り先は `tools/kubaru.local` に書く)
- `tools/ikkyoku.mjs` 1 曲を walzer の曲ファイルにする
- `tools/stem.sh` `tools/hakaru.py` 楽器ごとに書き出して音量と帯域を測る
- `walzer/` 音を鳴らすエンジン(サブモジュール、MIT)

## 用意

```sh
git submodule update --init
npm ci
(cd walzer && PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1 npm ci)
sh tools/pages.sh        # docs/ に一式ができる
python3 -m http.server 8000 --directory docs
```

## 画面の切り替え(URL)

- `?fuu=shissou|sawayaka|natsu|kouha|soul` 曲調を決める(無ければおまかせ)
- `?seed=数` 同じ演奏を再現する
- `?mute=1` 音を出さずに動かす(収録には音が入る)
- `?tanshuku=1` テーマ 1 回だけの短い曲にする

## 音源の出どころ

- リリコン、シンセ、パッド、ブラス、ハモンド、コンガ: 合成音
- リードギター: 作者が用意した録音から切り出した 12 音(`audio/gtrs/`)
- エレピ、ベース: FluidR3 GM (MIT、実行時に取得)。`?gtr=mukashi` のリードギターも同じ音源で、クリーンのジャズギターの録音を歪ませたもの
- カッティングのギター: tonejs-instruments の guitar-electric (Nicholaus P. Brosowsky、CC BY 3.0)。頭の無音を切って FLAC にした
- ドラム: uzu-drumkit と Sonic Pi (CC0)

それぞれの許諾文は `docs/audio/` と `docs/engine/` に置いてある。

## ライセンス

このリポジトリのコードは MIT ライセンス([LICENSE](LICENSE))。walzer と音源はそれぞれの許諾に従う(上の「音源の出どころ」と `docs/audio/`、`docs/engine/` を参照)。
