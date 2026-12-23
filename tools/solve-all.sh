#!/bin/sh
# Alle (oder die genannten) Level verteilt auf mehrere Prozesse lösen: solve-all.sh <ms je Level> <Ausgabeordner> [Nummern…]
ms=$1; out=$2; shift 2; mkdir -p "$out"
[ $# -eq 0 ] && set -- $(seq 1 123)
printf '%s\n' "$@" | xargs -P ${P:-8} -I{} sh -c "node '$(dirname "$0")/solve.js' {} $ms '$out/{}.json'" | sort -n
