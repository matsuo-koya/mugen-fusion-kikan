#!/bin/sh
# GitHub Pages 用の一式を docs/ に作る(main の /docs を公開している)。使い方: tools/pages.sh
cd "$(dirname "$0")/.." || exit 1
node -e 'require("./walzer/node_modules/esbuild").build({entryPoints:["web/main.js"],bundle:true,format:"esm",minify:true,outfile:"docs/app.js",target:"es2022",logLevel:"warning"}).catch(()=>process.exit(1))' || exit 1
cp web/index.html docs/
rsync -a --delete walzer/public/engine/ docs/engine/
rsync -a --delete --exclude gtr walzer/public/audio/ docs/audio/
mkdir -p docs/audio/gtr docs/audio/gtrs && rsync -a --delete audio/gtr/ docs/audio/gtr/ && rsync -a --delete audio/gtrs/ docs/audio/gtrs/
cp walzer/LICENSE docs/engine/LICENSE-walzer.txt; cp walzer/public/THIRD_PARTY_NOTICES.txt docs/engine/
touch docs/.nojekyll
du -sh docs
