#!/bin/sh
# ステムを書き出す。使い方: tools/stem.sh 名前 種 様式 KAZU ステム...   (環境変数 NERAI も通る)
cd "$(dirname "$0")/.." || exit 1
na=$1; seed=$2; fuu=$3; kazu=$4; shift 4
for s in "$@"; do
  if [ "$s" = zen ]; then KAZU=$kazu node tools/ikkyoku.mjs $seed tameshi/$na.music.js $fuu >/dev/null; f=$na; else KAZU=$kazu DAKE=$s node tools/ikkyoku.mjs $seed tameshi/${na}_$s.music.js $fuu >/dev/null; f=${na}_$s; fi
  (cd walzer && npm run render -- ../../fusion/tameshi/$f.music.js --wasm --fetch-samples 2>&1 | grep -i "error" | head -3)
done
