#!/bin/sh
# GitHub Pages は main の docs/ を公開している。
cd "$(dirname "$0")/.." || exit 1
node tools/build.mjs || exit 1
du -sh docs
