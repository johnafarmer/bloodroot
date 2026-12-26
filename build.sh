#!/usr/bin/env bash
# Builds dist/: the WebAssembly, the element and the page. SHAPE.md and README.md say what they are.
set -euo pipefail
cd "$(dirname "$0")"

mkdir -p dist

if [[ -z "${BLOOD_CC:-}" ]] && command -v clang-20 >/dev/null; then export BLOOD_CC=clang-20; fi
BLOOD_WASM_LD="$PWD/tools/link.sh" blood build view --target wasm32-unknown-unknown --emit cdylib --opt s -o dist/bloodroot.wasm
gzip -9nc dist/bloodroot.wasm | base64 | tr -d '\n' > dist/bloodroot.txt
bun build web/bloodroot.js web/page/page.js --target browser --format esm --minify --entry-naming '[name].[ext]' --outdir dist
node tools/page.mjs
