#!/bin/sh
# Builds the Y8 copy of Moonpeep: index.html with Y8's SDK snippet (from the portal's
# SDK Initialization tab, 8 Dec) put at the end of <head>. No adConfig: the game shows no ads.
# Output: y8/out/index.html and y8/moonpeep-y8.zip. out/ and the zip are built, not edited.
set -e
cd "$(dirname "$0")"
rm -rf out moonpeep-y8.zip && mkdir out
python3 - <<'PY'
src = open("../index.html", encoding="utf-8").read()
snippet = '''<script src="https://cdn.y8.com/minimal-sdk/2-0/y8.min.js" async></script>
<script>
  let y8Sdk;
  window.addEventListener("y8sdk.ready", function () {
    y8Sdk = y8.sdk();
    y8Sdk.init({ appId: "6b18e909c8af6493fcacb2e8", autoLogin: true });
    y8Sdk.onAuth(function (user, error) {});
  }, { once: true });
  if (window.y8 && window.y8.emitReadyEvent) { window.y8.emitReadyEvent(); }
</script>
'''
assert src.count("</head>") == 1
open("out/index.html", "w", encoding="utf-8").write(src.replace("</head>", snippet + "</head>"))
PY
cd out && python3 -c "import zipfile; z=zipfile.ZipFile('../moonpeep-y8.zip','w',zipfile.ZIP_DEFLATED); z.write('index.html'); z.close()"
ls -l ../moonpeep-y8.zip index.html
