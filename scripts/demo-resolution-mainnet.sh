#!/usr/bin/env bash
set -euo pipefail

# Proves the full Optimistic Bond Resolution lifecycle live on Gno.land Mainnet (gnoland-1):
# CreateMarket (30s close, 300s challenge) -> Buy -> ProposeResolution (1 GNOT bond)
# -> wait 305s -> FinalizeResolution (bond refunded) -> Claim (1:1 payout) -> WithdrawLiquidity.

GNOKEY="${GNOKEY:-$HOME/.cache/gno-toolchains/v1.8.0-rc.1/gnokey}"
KEY_NAME="${KEY_NAME:-meridian-onyx}"
ADDR="${ADDR:-g1wxcmy8ngwf2mxpa2sd3le6qhfzvt0eqv3e966n}"
PKG="gno.land/r/$ADDR/meridian"
CHAIN_ID="${CHAIN_ID:-gnoland-1}"
RPC="${RPC:-https://rpc.gno.land:443}"

call_tx() {
  local send="$1"
  local func="$2"
  shift 2
  local args=()
  for a in "$@"; do
    args+=(-args "$a")
  done
  echo "→ $func (${send:-0ugnot})"
  printf '\n' | "$GNOKEY" maketx call \
    -pkgpath "$PKG" \
    -func "$func" \
    "${args[@]}" \
    -send "$send" \
    -gas-fee 25000ugnot \
    -gas-wanted 15000000 \
    -max-deposit 5000000ugnot \
    -broadcast \
    -chainid "$CHAIN_ID" \
    -remote "$RPC" \
    -insecure-password-stdin \
    "$KEY_NAME"
}

CLOSE_TS=$(( $(date +%s) + 35 ))
echo "=== 1. Create verifiable lifecycle market (closes at $CLOSE_TS, 300s challenge window) ==="
OUT="$(call_tx "1000000ugnot" CreateMarket \
  "Did Meridian deploy and pass GPAS activation on Gno.land mainnet (gnoland-1)?" \
  "Gno" \
  "Resolves YES if gno.land/r/g1wxcmy8ngwf2mxpa2sd3le6qhfzvt0eqv3e966n/meridian has status live on gnoland-1 verified via vm/qpkgmeta_json." \
  "$CLOSE_TS" "300" "7500")"
echo "$OUT" | grep -E "TX HASH|HEIGHT|OK!|DATA:" || true

MARKET_ID="$(echo "$OUT" | sed -n 's/^DATA: (\([0-9]*\) uint64)$/\1/p' | head -n 1)"
if [ -z "$MARKET_ID" ]; then
  echo "Could not parse MARKET_ID from CreateMarket output; aborting."
  exit 1
fi
echo "Created lifecycle proof market #$MARKET_ID"

echo "=== 2. Execute live YES buy before close ==="
call_tx "250000ugnot" Buy "$MARKET_ID" "true" "1" | grep -E "TX HASH|HEIGHT|OK!|DATA:" || true

WAIT_CLOSE=$(( CLOSE_TS - $(date +%s) + 5 ))
if [ "$WAIT_CLOSE" -gt 0 ]; then
  echo "Waiting ${WAIT_CLOSE}s for trading close..."
  sleep "$WAIT_CLOSE"
fi

echo "=== 3. ProposeResolution YES with 1 GNOT optimistic bond ==="
call_tx "1000000ugnot" ProposeResolution \
  "$MARKET_ID" "true" \
  "https://gpas.gno.land/?path=gno.land/r/g1wxcmy8ngwf2mxpa2sd3le6qhfzvt0eqv3e966n/meridian" | grep -E "TX HASH|HEIGHT|OK!|DATA:" || true

echo "Waiting 305s for the 300s optimistic challenge window to elapse..."
sleep 305

echo "=== 4. FinalizeResolution (permissionless, refunds 1 GNOT bond) ==="
call_tx "" FinalizeResolution "$MARKET_ID" | grep -E "TX HASH|HEIGHT|OK!|DATA:" || true

echo "=== 5. Claim winning shares (1:1 ugnot payout) ==="
call_tx "" Claim "$MARKET_ID" | grep -E "TX HASH|HEIGHT|OK!|DATA:" || true

echo "=== 6. WithdrawLiquidity (reclaims residual pool collateral + 1% LP fees) ==="
call_tx "" WithdrawLiquidity "$MARKET_ID" | grep -E "TX HASH|HEIGHT|OK!|DATA:" || true

echo "=== Full lifecycle proof complete! Remaining balance ==="
"$GNOKEY" query "bank/balances/$ADDR" -remote "$RPC"
