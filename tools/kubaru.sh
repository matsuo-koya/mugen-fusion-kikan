#!/bin/sh
# まとめて試聴ページ置き場へ配る。使い方: tools/kubaru.sh [音源も送るなら all]。配り先は tools/kubaru.local(git には入れない)
cd "$(dirname "$0")/.." || exit 1
node tools/build.mjs dist || exit 1
[ -f tools/kubaru.local ] || { echo "dist/ にまとめた(tools/kubaru.local が無いので配っていない)"; exit 0; }
. tools/kubaru.local
if [ "$1" = all ]; then tar -C dist --exclude kiku -cf - . | SP "mkdir -p $SAKI && tar -C $SAKI -xf -"; else tar -C dist -cf - index.html app.js | SP "tar -C $SAKI -xf -"; fi
echo kubatta
