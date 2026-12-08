#!/bin/sh
# Copies each game's one-file page into public/<game>/index.html. public/ is built, not edited.
set -e
cd "$(dirname "$0")"
rm -rf public && mkdir -p public
cp home.html public/index.html
cp 404.html public/404.html
for g in moonpeep; do mkdir -p "public/$g" && cp "../$g/index.html" "public/$g/index.html"; done
ls -R public
