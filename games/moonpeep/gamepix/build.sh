#!/bin/sh
# Builds the GamePix copy of Moonpeep: index.html with no SDK (GamePix: "a game can also be entirely SDK-free").
# Changes for GamePix's submission guidelines, read 26 Dec 2026:
#  - pauses only when the page is hidden, never on a click outside the iframe (Y8's rule is the opposite);
#  - no other store's code: Wavedash call, Android app bridge and its two buttons, test hook all removed.
# Output: gamepix/out/index.html and gamepix/moonpeep-gamepix.zip. Built, not edited.
set -e
cd "$(dirname "$0")"
rm -rf out moonpeep-gamepix.zip && mkdir out
python3 - <<'PY'
import re
s = open("../index.html", encoding="utf-8").read()
def cut(start, end, new=""):
    global s
    assert s.count(start) == 1, start
    i = s.index(start); j = s.index(end, i) + len(end)
    s = s[:i] + new + s[j:]
cut('// Pause and silence whenever the player leaves', '\n', '// Pause and silence when the page is hidden.\n')
cut('addEventListener("blur"', '\n')
cut('addEventListener("focus"', '\n')
cut('// The Android app puts window.MoonpeepHost', 'state !== "title"; }, 200);\n')
cut('// Wavedash puts window.Wavedash', 'window.Wavedash.init();\n')
cut('// test hook:', 'planets: planets.length });\n')
cut('  if (host) host.submitScore(score);', '\n')
cut('<button id="board"', '</button>\n')
cut('<button id="privacy"', '</button>\n')
cut('  #board { position', 'cursor: pointer; z-index: 2; }\n')
cut('  #board[hidden]', '\n')
cut('  #privacy { position', 'cursor: pointer; z-index: 2; }\n')
for bad in ("http", "Wavedash", "MoonpeepHost", "(host", "host ", "host.", "leaderboard", "Leaderboard", "privacy", "__mp", '"blur"', "y8"):
    assert bad not in s, bad
open("out/index.html", "w", encoding="utf-8").write(s)
PY
cd out && python3 -c "import zipfile; z=zipfile.ZipFile('../moonpeep-gamepix.zip','w',zipfile.ZIP_DEFLATED); z.write('index.html'); z.close()"
ls -l ../moonpeep-gamepix.zip index.html
