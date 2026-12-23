#!/bin/sh
# まとめて試聴ページ置き場へ配る。使い方: tools/kubaru.sh [音源も送るなら all]。配り先は tools/kubaru.local(git には入れない)
cd "$(dirname "$0")/.." || exit 1
node -e 'require("./walzer/node_modules/esbuild").build({entryPoints:["web/main.js"],bundle:true,format:"esm",outfile:"dist/app.js",target:"es2022",logLevel:"warning"}).catch(()=>process.exit(1))' || exit 1
cp web/index.html dist/
mkdir -p dist/audio/gtrs && rsync -a audio/gtrs/ dist/audio/gtrs/
[ -d dist/engine ] || { rsync -a walzer/public/engine walzer/public/audio dist/; mkdir -p dist/audio/gtr && rsync -a audio/gtr/ dist/audio/gtr/; }
[ -f tools/kubaru.local ] || { echo "dist/ にまとめた(tools/kubaru.local が無いので配っていない)"; exit 0; }
. tools/kubaru.local
if [ "$1" = all ]; then tar -C dist --exclude kiku -cf - . | SP "mkdir -p $SAKI && tar -C $SAKI -xf -"; else tar -C dist -cf - index.html app.js | SP "tar -C $SAKI -xf -"; fi
echo kubatta
