#!/bin/sh
# Copies each game's one-file page into public/<game>/index.html. public/ is built, not edited.
set -e
cd "$(dirname "$0")"
rm -rf public && mkdir -p public
cp home.html public/index.html
cp 404.html public/404.html
for g in moonpeep; do mkdir -p "public/$g" && cp "../$g/index.html" "public/$g/index.html"; done
# store-page cover and video, so they can be downloaded from a phone
mkdir -p public/files && cp ../moonpeep/store/cover-1920x1080.png public/files/moonpeep-cover.png && cp ../moonpeep/store/preview-12s.mp4 public/files/moonpeep-preview.mp4
ls -R public
