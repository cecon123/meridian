#!/usr/bin/env bash
set -euo pipefail

GNOKEY="${GNOKEY:-$HOME/.cache/gno-toolchains/v1.8.0-rc.1/gnokey}"
KEY_NAME="${KEY_NAME:-meridian-onyx}"
ADDR="${ADDR:-g1wxcmy8ngwf2mxpa2sd3le6qhfzvt0eqv3e966n}"
PKG="gno.land/r/$ADDR/meridian"
CHAIN_ID="${CHAIN_ID:-onyx-1}"
RPC="${RPC:-https://rpc.onyx.testnets.gno.land:443}"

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
    "$KEY_NAME" | grep -E "TX HASH|HEIGHT|OK!|DATA:" || true
}

# Market 1: Gnome Tavern BUIDLs
call_tx "3000000ugnot" CreateMarket \
  "Will Gnome Tavern Hackathon surpass 200 total BUIDL submissions before close?" \
  "Gno" \
  "Resolves YES if the official DoraHacks Gnome Tavern BUIDL counter displays 200 or more submitted projects at 2026-12-18 01:00 UTC." \
  "1797555600" "3600" "5800"

# Market 2: Gno.land mainnet transfer unlock
call_tx "4000000ugnot" CreateMarket \
  "Will Gno.land mainnet unlock GNOT token transfers before Q2 2027?" \
  "Gno" \
  "Resolves YES if GovDAO executes a proposal clearing params/bank:p:restricted_denoms on gnoland-1 before 2027-04-01 00:00 UTC." \
  "1806537599" "7200" "6200"

# Market 3: BTC year-end close
call_tx "3000000ugnot" CreateMarket \
  "Will Bitcoin close above \$120,000 USD on December 31, 2026?" \
  "Crypto" \
  "Resolves YES if the Coinbase BTC-USD daily candle close on 2026-12-31 UTC is strictly greater than 120,000.00 USD." \
  "1798761599" "3600" "4600"

# Market 4: gnomcp Top-2 at Gnome Tavern
call_tx "2500000ugnot" CreateMarket \
  "Will a project integrating gnomcp win a Top-2 prize at Gnome Tavern?" \
  "Tech" \
  "Resolves YES if either the 1st or 2nd place winner announced by Gno.land on 2026-12-21 explicitly integrates gnomcp in its repository." \
  "1797897599" "3600" "4000"

# Market 5: December 2026 FOMC rate cut
call_tx "2500000ugnot" CreateMarket \
  "Will the Federal Reserve cut rates at the December 2026 FOMC meeting?" \
  "Macro" \
  "Resolves YES if the official Federal Reserve FOMC statement in December 2026 lowers the federal funds target range by at least 25 bps." \
  "1797551999" "3600" "6800"

echo "=== Executing real on-chain trades to build live probability histories ==="
# Market 1 trades
call_tx "800000ugnot" Buy "1" "true" "1"
call_tx "400000ugnot" Buy "1" "false" "1"
call_tx "650000ugnot" Buy "1" "true" "1"

# Market 2 trades
call_tx "1200000ugnot" Buy "2" "true" "1"
call_tx "700000ugnot" Buy "2" "false" "1"
call_tx "500000ugnot" Buy "2" "true" "1"
call_tx "350000ugnot" Buy "2" "false" "1"

# Market 3 trades
call_tx "900000ugnot" Buy "3" "false" "1"
call_tx "500000ugnot" Buy "3" "true" "1"
call_tx "850000ugnot" Buy "3" "true" "1"

# Market 4 trades
call_tx "600000ugnot" Buy "4" "true" "1"
call_tx "550000ugnot" Buy "4" "true" "1"
call_tx "400000ugnot" Buy "4" "false" "1"

# Market 5 trades
call_tx "700000ugnot" Buy "5" "false" "1"
call_tx "400000ugnot" Buy "5" "true" "1"
call_tx "500000ugnot" Buy "5" "false" "1"

echo "=== Seeding complete! Remaining balance ==="
"$GNOKEY" query "bank/balances/$ADDR" -remote "$RPC"
