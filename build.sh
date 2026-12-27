#!/usr/bin/env bash
# Builds dist/: the WebAssembly, the element and the page, and then the ones that know rot, from the same source. SHAPE.md and README.md say what they are.
# With `green` or `rot` after it, only those.
set -euo pipefail
cd "$(dirname "$0")"

mkdir -p dist

if [[ -z "${BLOOD_CC:-}" ]] && command -v clang-20 >/dev/null; then export BLOOD_CC=clang-20; fi
export BLOOD_WASM_LD="$PWD/tools/link.sh"
# The WebAssembly of the source in this folder, packed as the element carries it.
wasm() {
  mkdir -p dist
  blood build view --target wasm32-unknown-unknown --emit cdylib --opt s -o dist/bloodroot.wasm
  gzip -9nc dist/bloodroot.wasm | base64 | tr -d '\n' > dist/bloodroot.txt
}

if [[ "${1:-green}" == green ]]; then
  wasm
  bun build web/bloodroot.js web/page/page.js --target browser --format esm --minify --entry-naming '[name].[ext]' --outdir dist
  node tools/page.mjs
fi

if [[ "${1:-rot}" == rot ]]; then
  # A copy of the source in which the one constant that leaves rot out is turned over. Its store stays, so the next build is quick.
  mkdir -p dist/rot
  for part in shade stage growth rot body medium view web; do rm -rf "dist/rot/$part"; cp -r "$part" dist/rot/; done
  cp workspace.blood dist/rot/
  sed -i 's/^pub const ON: bool = false$/pub const ON: bool = true/' dist/rot/rot/on.blood
  grep -q 'ON: bool = true' dist/rot/rot/on.blood
  (cd dist/rot && wasm && bun build web/bloodroot-rot.js web/rot/page.js --target browser --format esm --minify --define ROTS=true --entry-naming '[name].[ext]' --outdir dist)
  cp dist/rot/dist/bloodroot-rot.js dist/
  node tools/rot-page.mjs
fi
