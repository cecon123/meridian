# Meridian

Deterministic complete-set binary prediction markets with optimistic bond resolution, deployed on **Gno.land Mainnet (`gnoland-1`)** and **Testnet (`onyx-1`)**.

Built for the **Gnome Tavern Hackathon 2026**.

## Mainnet Deployment (`gnoland-1`)

- **Mainnet deployment link:** https://gno.land/r/g1wxcmy8ngwf2mxpa2sd3le6qhfzvt0eqv3e966n/meridian
- **Mainnet realm or package path:** `gno.land/r/g1wxcmy8ngwf2mxpa2sd3le6qhfzvt0eqv3e966n/meridian`

| Package | Block Height | Transaction Hash | Gnoweb URL |
|---|---:|---|---|
| `gno.land/p/g1wxcmy8ngwf2mxpa2sd3le6qhfzvt0eqv3e966n/cpmm` | `2254716` | `Y9tnCRFRirmLIpUQfO0eUxGWs3U06+4HjcbC1gvKhhk=` | https://gno.land/p/g1wxcmy8ngwf2mxpa2sd3le6qhfzvt0eqv3e966n/cpmm |
| `gno.land/p/g1wxcmy8ngwf2mxpa2sd3le6qhfzvt0eqv3e966n/chartsvg` | `2254781` | `W7bAkvKMA6HieItvRY7n9oalydhfQ6cX0sRekK/bd8U=` | https://gno.land/p/g1wxcmy8ngwf2mxpa2sd3le6qhfzvt0eqv3e966n/chartsvg |
| `gno.land/r/g1wxcmy8ngwf2mxpa2sd3le6qhfzvt0eqv3e966n/meridian` | `2254815` | `x6RVcyNQqz8Xe3ecphvhbV197ENZ0lZW/rq++k9aokQ=` | https://gno.land/r/g1wxcmy8ngwf2mxpa2sd3le6qhfzvt0eqv3e966n/meridian |

- **Mainnet RPC:** `https://rpc.gno.land:443` (`chain-id`: `gnoland-1`)
- **GPAS Package Status:** All 3 packages **`live` (`HTTP 200`)** — https://gpas.gno.land/?path=gno.land/r/g1wxcmy8ngwf2mxpa2sd3le6qhfzvt0eqv3e966n/meridian
- **Live Mainnet Activity (34 Verified On-Chain TXs across 2 Mainnet Wallets):**
  - **5 active markets (`#1`–`#5`) + 16 live GNOT trades** (Blocks `2,294,940`–`2,294,979`, `17.3 GNOT` 1:1 backed collateral, `6.7 GNOT` traded volume, 7 live base64 SVG sparklines on `gnoweb`).
  - **Unchallenged Optimistic Resolution Proof (Market `#6`, Resolved YES):**
    - `CreateMarket` (`#2,294,990`, `DLsgCtrF0rRlPiHO/WET8RQY0NaT/9K9abwGzjMBhCo=`) → `Buy YES` (`#2,294,997`) → `ProposeResolution YES` with `1 GNOT` bond (`#2,295,002`) → `FinalizeResolution` after 300s challenge window (`#2,295,091`, bond refunded) → `Claim` (`#2,295,092`) → `WithdrawLiquidity` (`#2,295,094`).
  - **2-Wallet Dispute & Bond-Slashing Proof (Market `#7`, Disputed → Slashed → Resolved YES):**
    - `CreateMarket` (`#2,295,232`, Wallet A `g1wxcmy8...`) → `Buy NO 0.20 GNOT` (`#2,295,233`, Wallet B `g1mvqhgy...`) → intentional false `ProposeResolution NO` with `1 GNOT` bond (`#2,295,255`, Wallet B) → `DisputeResolution` with `1 GNOT` bond (`#2,295,256`, Wallet A) → `ResolveDispute(7, true)` (`#2,295,258`, slashes Wallet B's 1 GNOT bond & awards **2 GNOT** to Wallet A) → `Claim` (`#2,295,259`) → `WithdrawLiquidity` (`#2,295,260`).
- **Live Mainnet Demo Video (HD + Voiceover):** https://cecon123.github.io/meridian/meridian-demo.mp4
- **Manifest:** [`deployments/gnoland-1.json`](deployments/gnoland-1.json)

![Meridian Live on Gno.land Mainnet (gnoland-1)](docs/screenshots/mainnet-live.png)

## Live Web App & Testnet Deployment (`onyx-1`)

| Surface | Live URL / Path |
|---|---|
| **Web Application (Mainnet + Testnet Switcher)** | https://cecon123.github.io/meridian/ |
| **Demo Video (HD + Voiceover)** | https://github.com/cecon123/meridian/releases/download/v1.0.0/meridian-demo.mp4 |
| **Testnet Main Realm (`gnoweb`)** | https://onyx.testnets.gno.land/r/g1wxcmy8ngwf2mxpa2sd3le6qhfzvt0eqv3e966n/meridian |
| **Testnet Pure Package: `cpmm`** | https://onyx.testnets.gno.land/p/g1wxcmy8ngwf2mxpa2sd3le6qhfzvt0eqv3e966n/cpmm |
| **Testnet Pure Package: `chartsvg`** | https://onyx.testnets.gno.land/p/g1wxcmy8ngwf2mxpa2sd3le6qhfzvt0eqv3e966n/chartsvg |
| **Testnet RPC** | `https://rpc.onyx.testnets.gno.land:443` (`chain-id`: `onyx-1`) |

### Verified Deployment Transactions (`onyx-1`, `v1.8.0-rc.1`)

| Package | Block Height | Transaction Hash |
|---|---:|---|
| `gno.land/p/g1wxcmy8ngwf2mxpa2sd3le6qhfzvt0eqv3e966n/cpmm` | `1553538` | `Yk8/KEkOG3ctuOihGQHqh6+JoPLhgvJsvQCGbeLEFdQ=` |
| `gno.land/p/g1wxcmy8ngwf2mxpa2sd3le6qhfzvt0eqv3e966n/chartsvg` | `1553565` | `3vtMTcW9XN0Ahqoqmkpfbu62tfLp5vqWTUQzeyfjE3A=` |
| `gno.land/r/g1wxcmy8ngwf2mxpa2sd3le6qhfzvt0eqv3e966n/meridian` | `1553575` | `jaTmSHdBe3jttrSlOSrYrqZyyrET6zMLR0vJlljk3+Y=` |

Five live markets (`#1`–`#5`) and 16 on-chain trades (`1553595`–`1553615`) are seeded on `onyx-1` with real `ugnot` collateral and live probability curves.

### Product Preview (Live on `onyx-1`)

![Meridian Markets Floor](docs/screenshots/markets-floor.png)

![Meridian Market Detail and Trade Desk](docs/screenshots/market-detail.png)

![Meridian Portfolio Inspector](docs/screenshots/portfolio.png)

---

## Architecture

```text
meridian/
├── contracts/
│   ├── p/cpmm/          # Pure 128-bit integer complete-set binary AMM (math/bits, zero floats)
│   ├── p/chartsvg/      # Pure gnoweb-safe base64 SVG sparklines & YES/NO split bars
│   └── r/meridian/      # Stateful realm: markets, trading, optimistic disputes, qeval_json, Render()
├── web/                 # Zero-backend Vite + React 19 + TS + Tailwind v4 editorial dApp
├── scripts/             # Reproducible gnoland-1 mainnet & onyx-1 testnet deploy/seeding scripts
└── deployments/         # Verified gnoland-1.json and onyx-1.json deployment manifests
```

### 1. Deterministic 1:1 Solvency (`/p/.../cpmm`)
- Every complete set (`1 YES + 1 NO`) is collateralized 1:1 by `1 ugnot`.
- All intermediate products and quadratic sell square roots execute in exact **128-bit unsigned arithmetic** using stdlib `math/bits` (`u128`), avoiding `int64` overflow and floating-point nondeterminism.
- Rounding strictly favors the pool invariant (`newYes * newNo >= oldYes * oldNo`), so zero-fee buy→sell round-trips can never extract value.
- **Skewed Initial Odds Without Trapped Dust:** When creating a market at `initialYesBps != 5000`, `NewPool` sets `max(Y0, N0) = seedUgnot` and returns the scarcer side's surplus `(creatorYesSurplus, creatorNoSurplus)` directly to the creator's tradeable/claimable `Position`, maintaining exact `pool.Yes + sum(user.Yes) == pool.No + sum(user.No) == CollateralUgnot` from block 0 through final settlement.

### 2. Optimistic Bond Resolution (`/r/.../meridian`)
Markets settle without single-click admin intervention:
1. **`OPEN`**: Permissionless `Buy` / `Sell` in `ugnot` with slippage bounds (`minSharesOut` / `minPayout`).
2. **`PROPOSED`**: After `closeTime`, any EOA posts a `1 GNOT` bond + public evidence via `ProposeResolution`.
3. **`FINALIZED` (Unchallenged)**: Once `challengeWindowSec` elapses, anyone calls `FinalizeResolution` to lock the outcome and refund the proposer's bond.
4. **`DISPUTED`**: Any other EOA may match the `1 GNOT` bond via `DisputeResolution` before the window closes. The arbiter settles via `ResolveDispute`, awarding **both bonds (`2 GNOT`)** to the truthful party.
5. **`Claim` & `WithdrawLiquidity`**: Winning shares redeem 1:1 in `ugnot`; creators withdraw remaining pool collateral plus accrued 1% LP fees.

### 3. Gno-Native Craft & Security
- **Payment Guards:** Every payable entrypoint enforces `cur.Previous().IsUserCall()` (blocking `MsgRun` ephemeral drain) paired with single-denom `ugnot` checks, verified by `testing.NewCodeRealm()` regression tests.
- **Zero-Overhead Reads:** Typed value getters return fresh structs/slices for **`vm/qeval_json`** (4×–25× cheaper gas than hand-built JSON in GnoVM).
- **Storage-Deposit Discipline (`100 ugnot/byte`):** Per-market price history uses a bounded 64-entry ring buffer.
- **Sanitized `gnoweb` UI:** `Render()` uses `<gno-columns>`, `<gno-frame>`, `<gno-button />`, base64 SVG charts from `/p/.../chartsvg`, and `gno.land/p/nt/markdown/sanitize/v0` + `$` escaping against Markdown/button/math injection.

### 4. Zero-Backend Editorial Web App (`web/`)
- Queries `https://rpc.gno.land:443` (`gnoland-1`) and `https://rpc.onyx.testnets.gno.land:443` (`onyx-1`) directly from the browser (`vm/qeval_json`, `vm/qrender`, `vm/qpkgmeta_json`, `bank/balances`, `/status`) — zero backend servers or mock data.
- Auto-detects `gnoland-1` GPAS live status on startup and includes a one-click `Mainnet` / `onyx-1` switcher in the navbar.
- **Live On-Chain Vault Solvency Proof (`/protocol`):** Cross-checks the realm's native `bank/balances` (`g1qcgu3q3mzprar2uhye9nh4tjpskd0h2khkvzz4`) against `GetStats().TotalCollateralUgnot` straight from ABCI.
- **Exact Integer CPMM Depth Ladder & Shareable PNG Cards (`/market/:id`):** Computes YES/NO buy impact across `0.5–10 GNOT` using BigInt matching `/p/.../cpmm`, plus one-click `1200×630` editorial PNG forecast cards and deep links.
- Signs real `/vm.m_call` transactions via **Adena Wallet**, with copyable `gnokey` CLI commands available directly in the Trade Ticket and Create Market screens.

---

## Reusing `/p/.../cpmm` in Other Realms

```go
package myrealm

import (
    "gno.land/p/g1wxcmy8ngwf2mxpa2sd3le6qhfzvt0eqv3e966n/cpmm"
)

func Example() {
    // Seed a 70% YES binary pool backed by 10 GNOT (10_000_000 ugnot)
    pool, creatorYes, creatorNo, err := cpmm.NewPool(10_000_000, 7000, 100)
    if err != nil {
        panic(err)
    }
    sharesOut, fee, err := pool.ApplyBuy(true, 1_000_000)
    _, _, _, _ = creatorYes, creatorNo, sharesOut, fee
}
```

---

## Running Locally & Verification

### Gno Contracts (`v1.8.0-rc.1` toolchain matching `onyx-1`)

```bash
cd contracts
gno mod download -remote-overrides "gno.land=https://rpc.onyx.testnets.gno.land:443"
gno test -v ./...
gno lint ./...
```

All 12 tests across `./p/cpmm`, `./p/chartsvg`, and `./r/meridian` pass, including exact zero-dust solvency checks, dispute bond settlement, `NewCodeRealm` payment-guard regressions, 64-point ring buffer capping, and `Render()` injection sanitization.

### Web Application

```bash
cd web
npm install
npm test        # Vitest unit tests (Amino TypedValue decoder, formatters, MsgCall builder)
npm run dev     # Start local dev server connected live to onyx-1
npm run build   # Strict TypeScript check + production bundle
```

---

## License

MIT
