#!/bin/sh
# Lets Blood call the page (its card_ functions come from there), and writes every address as short as it can be.
for ld in wasm-ld-23 wasm-ld-22 wasm-ld-21 wasm-ld-20 wasm-ld-19 wasm-ld; do command -v "$ld" >/dev/null && break; done
exec "$ld" "$@" --allow-undefined --compress-relocations
