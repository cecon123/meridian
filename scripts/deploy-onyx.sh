#!/usr/bin/env bash
set -euo pipefail

GNOKEY="${GNOKEY:-$HOME/.cache/gno-toolchains/v1.8.0-rc.1/gnokey}"
KEY_NAME="${KEY_NAME:-meridian-onyx}"
ADDR="${ADDR:-g1wxcmy8ngwf2mxpa2sd3le6qhfzvt0eqv3e966n}"
CHAIN_ID="${CHAIN_ID:-onyx-1}"
RPC="${RPC:-https://rpc.onyx.testnets.gno.land:443}"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"

is_live() {
  local pkg="$1"
  out="$("$GNOKEY" query vm/qpkgmeta_json -data "$pkg" -remote "$RPC" 2>&1 || true)"
  echo "$out" | grep -q '"status": *"live"'
}

wait_live() {
  local pkg="$1"
  echo "Waiting for $pkg to become live on $CHAIN_ID..."
  for i in $(seq 1 30); do
    if is_live "$pkg"; then
      echo "✓ LIVE: $pkg"
      return 0
    fi
    sleep 3
  done
  echo "✗ Timed out waiting for $pkg to become live. Last status:"
  "$GNOKEY" query vm/qpkgmeta_json -data "$pkg" -remote "$RPC" || true
  return 1
}

deploy_pkg() {
  local pkgpath="$1"
  local pkgdir="$2"
  local gas_wanted="$3"
  local gas_fee="$4"
  if is_live "$pkgpath"; then
    echo "✓ ALREADY LIVE: $pkgpath (skipping)"
    return 0
  fi
  echo "=== Deploying $pkgpath from $pkgdir ==="
  printf '\n' | "$GNOKEY" maketx addpkg \
    -pkgpath "$pkgpath" \
    -pkgdir "$pkgdir" \
    -gas-fee "$gas_fee" \
    -gas-wanted "$gas_wanted" \
    -max-deposit 15000000ugnot \
    -broadcast \
    -chainid "$CHAIN_ID" \
    -remote "$RPC" \
    -insecure-password-stdin \
    "$KEY_NAME"
  wait_live "$pkgpath"
}

deploy_pkg "gno.land/p/$ADDR/cpmm" "$ROOT_DIR/contracts/p/cpmm" 30000000 50000ugnot
deploy_pkg "gno.land/p/$ADDR/chartsvg" "$ROOT_DIR/contracts/p/chartsvg" 30000000 50000ugnot
deploy_pkg "gno.land/r/$ADDR/meridian" "$ROOT_DIR/contracts/r/meridian" 80000000 100000ugnot

echo "=== Remaining balance ==="
"$GNOKEY" query "bank/balances/$ADDR" -remote "$RPC"
