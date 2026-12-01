# Meridian — On-Chain Prediction & Conviction Market on Gno.land (`onyx-1`)

**Date:** 2026-12-02  
**Target Hackathon:** Gnome Tavern Hackathon | Gno.land (Deadline: Dec 18, 2026 01:00 UTC)  
**Target Network:** Gno.land `onyx-1` (`https://rpc.onyx.testnets.gno.land:443`, `gnoweb`: `https://onyx.gno.land`)  
**Naming Compliance:** `Meridian` (no forbidden `"Gno"` prefix).

---

## 1. Intent & Why

Build a genuinely useful, technically rigorous, and visually polished decentralized prediction market on Gno.land (`onyx-1`) designed to stand out on all four Gnome Tavern judging dimensions:

- **Technical quality (40%):** Deterministic, integer-only fixed-point binary AMM (`/p/.../cpmm`) and zero-dependency inline SVG chart package (`/p/.../chartsvg`) + stateful prediction market realm with optimistic bond resolution (`/r/.../meridian`), verified by comprehensive `gno test` suites and live on-chain transactions on `onyx-1`.
- **User appeal (20%):** Editorial financial-terminal web app with zero-wallet read-only browsing, real-time `onyx-1` ABCI queries, native Adena Wallet signing, and a crisp `gnoweb` `Render()` interface with inline SVG charts.
- **Creativity (20%):** Targets a completely open gap — **0 prediction markets** among the first 72 submitted hackathon builds — and pairs binary CPMM trading with optimistic bond-backed resolution instead of admin-controlled settlement.
- **Docs & demo (20%):** Clear README, verified `onyx-1` realm links & transaction hashes, composable `/p/` import examples, and a clean walkthrough demo video.

---

## 2. Goals, Non-Goals & Anti-Goals

### Goals
- Ship two reusable pure Gno packages (`/p/<ns>/cpmm` and `/p/<ns>/chartsvg`) importable by other Gno realms (supporting future Retention Pool adoption criteria).
- Ship a live, fully functional stateful Gno realm (`/r/<ns>/meridian`) on `onyx-1` supporting market creation, `ugnot`-denominated YES/NO trading, slippage protection, optimistic resolution with bond & dispute window, arbiter dispute settlement, and winning share claims + LP withdrawal.
- Ship a production-grade React/TypeScript web application that reads live state directly from `https://rpc.onyx.testnets.gno.land:443` (no centralized backend required) and executes real signed `MsgCall` transactions through Adena Wallet.
- Deliver an unmistakably **non-AI-slop** editorial financial UI: restrained alabaster/ink palette, semantic emerald/crimson outcome accents, tabular numerals, bespoke Meridian SVG brand mark, real interactive probability charts, and zero clutter.
- Seed 4–6 live markets with real on-chain trades on `onyx-1` so judges immediately experience live liquidity, charts, and price history.

### Non-Goals
- No off-chain oracle network or external price-feed bridge (resolution is fully on-chain via optimistic bond + challenge window + arbiter fallback).
- No multi-outcome (>2 outcome) categorical markets in v1 — binary YES/NO only to keep CPMM math airtight and UX instantly legible.
- No custom GRC20 collateral token — markets settle directly in native `ugnot` so judges can test immediately with `faucet.gno.land` funds.
- No centralized backend database or indexer — all reads go straight to `onyx-1` ABCI (`vm/qeval` and `vm/qrender`).

### Anti-Goals (Failure even if code compiles)
- **AI-slop aesthetics:** Any violet/purple gradients, neon glows, generic glassmorphism, fake mock stats, filler marketing buzzwords, or cluttered unaligned cards.
- **Broken or undeployed contracts:** Mocked transactions, stale pre-2025 `std.*` Gno syntax that fails on `onyx-1`, or unverified testnet deployments.
- **Solvency bugs:** Any rounding error in buy/sell/claim math that lets traders drain more `ugnot` than the vault holds.
- **Rule violations:** Using `"Gno"` as a prefix anywhere in the project name or branding.

---

## 3. Approaches Considered

1. **Meridian — Binary Prediction Market + Optimistic Resolution (`ugnot`) [SELECTED]**
   - *Pros:* 0 direct competitors in top 72 builds; deep Gno-native math & state machine (`/p/` + `/r/`); single-asset `ugnot` UX (zero extra token faucet friction for judges); naturally suited to editorial fintech UI; high viral/shareable potential for the Retention Pool.
   - *Trade-offs:* Requires airtight integer fixed-point CPMM math and careful state-machine transitions for optimistic resolution + disputes.
2. **Kestrel — On-Chain Limit-Order Book (CLOB) (`ugnot`/GRC20)**
   - *Pros:* 0 CLOB competitors; strong technical depth via AVL price-time priority.
   - *Trade-offs:* Requires deploying & fauceting a test GRC20 token for judges to trade both sides; narrower non-trader appeal.
3. **Cartograph — Realm Dependency Graph & Interactive Workbench**
   - *Pros:* Useful developer tool for `onyx-1`; directly inspectable against other realms.
   - *Trade-offs:* Value skews heavily toward frontend/RPC tooling rather than smart-contract depth, risking lower marks on the 40% Gno technical rubric.

---

## 4. Architecture & Technical Design

### 4.1 Repository Structure

```text
meridian/
├── contracts/
│   ├── p/
│   │   ├── cpmm/          # Pure fixed-point binary CPMM math package
│   │   │   ├── gnomod.toml
│   │   │   ├── cpmm.gno
│   │   │   └── cpmm_test.gno
│   │   └── chartsvg/      # Pure deterministic SVG sparkline & bar renderer for gnoweb
│   │       ├── gnomod.toml
│   │       ├── chartsvg.gno
│   │       └── chartsvg_test.gno
│   └── r/
│       └── meridian/      # Stateful prediction market realm
│           ├── gnomod.toml
│           ├── types.gno
│           ├── market.gno
│           ├── resolution.gno
│           ├── queries.gno
│           ├── render.gno
│           └── meridian_test.gno
├── web/                   # Vite + React 19 + TypeScript + Tailwind v4 SPA
│   ├── src/
│   │   ├── lib/
│   │   │   ├── gnoRpc.ts      # Direct JSON-RPC ABCI vm/qeval & vm/qrender client
│   │   │   ├── adena.ts       # Adena Wallet integration + MsgCall builder
│   │   │   └── format.ts      # ugnot/GNOT & probability formatting
│   │   ├── components/        # Brand mark, SVG prob chart, trade ticket, market card, timeline
│   │   ├── pages/             # Markets floor, Market detail, Portfolio, Create, Protocol/Gnoweb
│   │   └── styles/            # Design tokens & editorial typography
│   └── ...
├── scripts/               # Deployment & testnet seeding helper scripts (gnokey)
├── docs/
│   └── superpowers/specs/
└── README.md
```

### 4.2 Gno Smart Contracts (`onyx-1` Mainnet Release Line)

All contracts target Gno.land `onyx-1` (`chain`, `chain/banker`, `chain/runtime`, `cur realm` crossing syntax, `gno.land/p/nt/avl/v0`, `gno.land/p/nt/ufmt/v0`). Exact import paths and standard library signatures will be verified against the installed `gno` binary built from the `onyx-1` release line before implementation.

#### A. Pure Package: `/p/<ns>/cpmm`
Implements a **Complete-Set Constant-Product Market Maker** in pure `int64` / `math/big` (using `big.Int` for intermediate products `x * y` and integer square roots so `int64` multiplication can never overflow!).

- **Core Model:**
  - Pool holds reserves `(YesReserve, NoReserve int64)` representing YES and NO shares in the AMM pool, plus `FeeBps int64` (default `100` = 1%, max `500` = 5%).
  - **Initial Skewed Probability & Exact 1:1 Solvency (Builder Decision — Gnosis/Manifold Standard):**
    - `NewPool(seedUgnot, initialYesBps, feeBps)` mints `seedUgnot` complete sets (`seedUgnot` YES + `seedUgnot` NO).
    - If `initialYesBps == 5000`: `YesReserve = seedUgnot`, `NoReserve = seedUgnot`, surplus = `(0, 0)`.
    - If `initialYesBps > 5000` (YES favored, so YES is scarcer): `NoReserve = seedUgnot`, `YesReserve = (seedUgnot * (10000 - initialYesBps)) / initialYesBps` (clamped `>= 1`), and `creatorYesSurplus = seedUgnot - YesReserve`.
    - If `initialYesBps < 5000` (NO favored, so NO is scarcer): `YesReserve = seedUgnot`, `NoReserve = (seedUgnot * initialYesBps) / (10000 - initialYesBps)` (clamped `>= 1`), and `creatorNoSurplus = seedUgnot - NoReserve`.
    - `CreateMarket` credits `(creatorYesSurplus, creatorNoSurplus)` directly to the creator's `Position` (tradeable before close and claimable on win). This guarantees **exact 1:1 collateralization with zero permanently locked dust**: `pool.Yes + sum(user.Yes) == pool.No + sum(user.No) == CollateralUgnot` at block 0 and after every trade.
  - **Implied YES Probability (in basis points, `0..10000`):**
    - `ProbYesBps = (NoReserve * 10000) / (YesReserve + NoReserve)` (since higher `NoReserve` relative to `YesReserve` means YES shares are scarcer and therefore pricier).
  - **Buy YES with `amountIn` `ugnot`:**
    1. Deduct fee: `fee = (amountIn * FeeBps) / 10000`, `netIn = amountIn - fee`. (Fee remains inside the vault as LP revenue; `netIn` mints `netIn` complete sets: `netIn` YES + `netIn` NO).
    2. The `netIn` NO shares are swapped into the pool for additional YES shares:
       - `newNo = NoReserve + netIn`
       - `k = big(YesReserve) * big(NoReserve)`
       - `newYes = ceilDiv(k, newNo)` *(ceiling division guarantees `newYes * newNo >= k`, strictly favoring pool solvency)*
       - `swappedYes = YesReserve - newYes`
    3. Total YES shares credited to buyer: `sharesOut = netIn + swappedYes`.
    4. Updated reserves: `(newYes, newNo)`.
  - **Sell `sharesIn` YES shares for `ugnot`:**
    - Solve for the maximum `grossOut` complete sets to merge back into `ugnot` while preserving `k`:
      - User contributes `sharesIn` YES shares; pool absorbs `(sharesIn - grossOut)` YES and releases `grossOut` NO so `grossOut` YES + `grossOut` NO merge into `grossOut` `ugnot`.
      - Quadratic equation: `(YesReserve + sharesIn - grossOut) * (NoReserve - grossOut) = k`.
      - Solved cleanly with exact integer `big.Int` square root (`isqrt`), flooring `grossOut` so pool invariant `k` never decreases; fee deducted from `grossOut` (`payout = grossOut - fee`).
  - **Exported API:**
    - `NewPool(seedUgnot int64, initialYesBps int64, feeBps int64) (pool *Pool, creatorYesSurplus int64, creatorNoSurplus int64, err error)`
    - `QuoteBuy(pool *Pool, buyYes bool, amountIn int64) (sharesOut int64, fee int64, newYesProbBps int64, err error)`
    - `ApplyBuy(pool *Pool, buyYes bool, amountIn int64) (sharesOut int64, fee int64, err error)`
    - `QuoteSell(pool *Pool, sellYes bool, sharesIn int64) (payout int64, fee int64, newYesProbBps int64, err error)`
    - `ApplySell(pool *Pool, sellYes bool, sharesIn int64) (payout int64, fee int64, err error)`
    - `ProbYesBps(pool *Pool) int64`
  - **Solvency Guarantee:** Every minted complete set is 1:1 backed by `1 ugnot`. Both `ApplyBuy` and `ApplySell` strictly preserve `newYes * newNo >= k` and never mint unbacked shares. Unit tests verify this across extreme probabilities (1% to 99%), skewed seeds, tiny trades, huge trades, and buy→sell round-trips.

#### B. Pure Package: `/p/<ns>/chartsvg`
Generates deterministic, crisp inline SVGs for `gnoweb` (`onyx.gno.land` explicitly permits `data:image/svg+xml` under `img-src 'self' data:`):
- `Sparkline(points []int64, width, height int, strokeHex string) string` — Renders a clean probability polyline (`0..10000` bps) with 50% dashed reference line and endpoint dot.
- `SplitBar(yesBps int64, width, height int) string` — Renders a two-tone emerald/crimson horizontal probability split bar.
- `DataURI(svg string) string` — Encodes SVG via `data:image/svg+xml;base64,...` (using `encoding/base64` rather than raw `utf8` so parentheses, quotes, and `#` inside SVG never break Markdown `![](...)` parsing).
- **Defensive Fallback (Builder Decision):** Also exports `SparklineText(points []int64)` and `SplitBarText(yesBps int64, width int)` (crisp Unicode block bars/sparklines) for CLI/plain-text viewers — and if live `onyx.gno.land` HTML inspection ever reveals Goldmark stripping SVG data URIs, `render.gno` switches cleanly to the text bars while keeping `/p/<ns>/chartsvg` SVG exports intact for external/web consumers.

#### C. Stateful Realm: `/r/<ns>/meridian`
- **State Storage (AVL Trees for deterministic iteration & pagination):**
  - `markets *avl.Tree` (key: zero-padded uint64 ID `"0000000001"`, value: `*Market`)
  - `positions *avl.Tree` (key: `fmt("%010d:%s", marketID, addr)`, value: `*Position{YesShares, NoShares, Claimed}`)
  - `arbiter address` (set in `init()` to deployer; changeable via `TransferArbiter`)
  - Global counters: `nextMarketID`, `totalVolumeUgnot`, `totalCollateralUgnot`, `totalTrades`.
- **Market Struct:**
  - Metadata: `ID`, `Creator`, `Question` (max 180 chars), `Category` (validated enum: `Gno`, `Crypto`, `Tech`, `Macro`, `Other`), `Criteria` (max 500 chars), `CreatedAt`, `CloseTime` (Unix seconds), `ChallengeWindowSec` (min `300`s for testnet demoability, default `3600`s / 1h, max `604800`s / 7d).
  - Pool & Accounting: `Pool *cpmm.Pool`, `CollateralUgnot int64`, `FeesAccrued int64`, `VolumeUgnot int64`, `TradeCount uint64`, `LiquidityWithdrawn bool`.
  - Bounded History Ring Buffer: `History []PricePoint` (max 64 entries: `{Timestamp, BlockHeight, YesProbBps, VolumeUgnot}` — prevents unbounded storage-deposit bloat).
  - Resolution State: `Status` (`Open`, `Proposed`, `Disputed`, `ResolvedYes`, `ResolvedNo`), `ResolutionBond int64` (default `1,000,000 ugnot` = 1 GNOT), `Proposer`, `ProposedYes`, `ProposedAt`, `EvidenceURL`, `Challenger`, `ChallengeEvidenceURL`.
- **State-Mutating Entrypoints (all using `cur realm` and `banker`):**
  1. `CreateMarket(cur realm, question, category, criteria string, closeTime int64, challengeWindowSec int64, initialYesBps int64) uint64` — Requires attached `ugnot` >= `1,000,000` (1 GNOT initial liquidity seed). Mints initial pool reserves, credits creator as LP.
  2. `Buy(cur realm, marketID uint64, buyYes bool, minSharesOut int64) int64` — Market must be `Open` and `time.Now().Unix() < CloseTime`. Accepts attached `ugnot` (min `10,000 ugnot` = 0.01 GNOT), runs `cpmm.ApplyBuy`, checks `sharesOut >= minSharesOut`, updates position & bounded price history.
  3. `Sell(cur realm, marketID uint64, sellYes bool, sharesIn int64, minPayout int64) int64` — Market must be `Open` and before `CloseTime`. Burns user shares, runs `cpmm.ApplySell`, checks `payout >= minPayout`, sends `ugnot` via `BankerTypeRealmSend`.
  4. `ProposeResolution(cur realm, marketID uint64, outcomeYes bool, evidenceURL string)` — Requires `Status == Open` and `time.Now().Unix() >= CloseTime`, plus exact attached `ResolutionBond` (`ugnot`). Moves to `Proposed`.
  5. `DisputeResolution(cur realm, marketID uint64, counterEvidenceURL string)` — Requires `Status == Proposed`, within `ProposedAt + ChallengeWindowSec`, caller != `Proposer`, plus exact attached `ResolutionBond`. Moves to `Disputed`.
  6. `FinalizeResolution(cur realm, marketID uint64)` — Permissionless! Requires `Status == Proposed` and `time.Now().Unix() >= ProposedAt + ChallengeWindowSec`. Locks `ResolvedYes`/`ResolvedNo` and refunds `ResolutionBond` to `Proposer`.
  7. `ResolveDispute(cur realm, marketID uint64, outcomeYes bool)` — Arbiter-only when `Status == Disputed`. Locks final outcome and awards **both bonds (`2 × ResolutionBond`)** to whichever of `Proposer` or `Challenger` was right.
  8. `Claim(cur realm, marketID uint64) int64` — Available when `ResolvedYes` or `ResolvedNo`. Redeems caller's winning shares 1:1 in `ugnot` (marks `Claimed = true` before sending).
  9. `WithdrawLiquidity(cur realm, marketID uint64) int64` — Available to market `Creator` after market is resolved. Calculates residual LP value: remaining pool winning shares (redeemable 1:1) + `FeesAccrued`! (Crucial accounting invariant: `CollateralUgnot` always covers all user winning shares + remaining pool winning shares + `FeesAccrued`!).
- **Read-Only Query Entrypoints (non-crossing, callable via ABCI `vm/qeval_json` and `vm/qrender`):**
  - *Idiomatic Gno `v1.8.0-rc.1` pattern:* Return freshly copied structs/slices (never stored pointers or manual JSON strings) so the node serializes Amino JSON via `vm/qeval_json` outside the metered VM!
  - `Render(path string) string` — Full `gnoweb` UI using `<gno-columns>`, `<gno-frame>`, `<gno-button />`, `gno.land/p/nt/markdown/sanitize/v0`, and `chartsvg` base64 SVG charts (`""` = market directory; `"market/<id>"` = market detail + SVG chart + resolution state + transaction links).
  - `GetStats() ProtocolStats`
  - `GetMarkets(offset, limit int) []MarketView`
  - `GetMarket(marketID uint64) (MarketDetailView, error)`
  - `GetPosition(marketID uint64, addr string) PositionView`
  - `QuoteBuy(marketID uint64, buyYes bool, amountUgnot int64) (QuoteView, error)`
  - `QuoteSell(marketID uint64, sellYes bool, sharesIn int64) (QuoteView, error)`
  - `GetUserPortfolio(addr string) []PortfolioEntry`
  - `chain.Emit(...)` events emitted on `MarketCreated`, `Trade`, `ResolutionProposed`, `ResolutionDisputed`, `MarketResolved`, `SharesClaimed`, `LiquidityWithdrawn`.

### 4.3 Web Application & Anti-AI-Slop Design System

#### Aesthetic & Brand System (Strict Anti-AI-Slop)
- **Visual archetype:** Editorial Financial Publication × Precision Trading Terminal (inspired by Financial Times / Kalshi / Linear — calm, authoritative, high signal density, zero gimmicks).
- **Color Palette (Zero Violet/Purple):**
  - Canvas ground: `#FAF8F5` (warm alabaster paper)
  - Elevated surface: `#FFFFFF` (crisp white cards/tickets with `1px solid #E4E0D8` hairline borders)
  - Subtle surface / hover: `#F2EFE9`
  - Primary ink: `#121417`
  - Secondary ink: `#555B66`
  - Primary brand / CTA: `#121417` (deep obsidian ink button with `#FAF8F5` text — clean, confident, never generic blue/purple!)
  - Outcome YES / Positive: `#0E7A56` (forest emerald) + soft tint `#E9F5F0`
  - Outcome NO / Risk / Dispute: `#C83E2B` (vermilion crimson) + soft tint `#FBECE9`
  - Pending / Challenge Window: `#B4690E` (burnished ochre) + soft tint `#FDF4E3`
- **Typography:**
  - Display / Market Questions: `Newsreader` (optical editorial serif, tight tracking `-0.02em`)
  - UI Body & Controls: `Plus Jakarta Sans` (clean geometric sans)
  - Numbers, Prices, Addresses, Hashes: `IBM Plex Mono` (`font-variant-numeric: tabular-nums`)
- **Custom Assets:**
  - Custom geometric SVG **Meridian** logo mark (clean meridian longitude arc + horizon axis).
  - Custom interactive React SVG probability curve chart (smooth area/line path, 50% baseline, hover vertical crosshair with tooltip showing exact YES ¢, NO ¢, timestamp, and block height).
  - Custom SVG resolution lifecycle stepper (`Open` → `Proposed + Bond` → `Challenge Window` → `Settled`).
- **Motion & Interaction Restraint:**
  - Subtle 2px card hover lift, instant button press scale (`0.985`), smooth bar width transitions (`200ms ease-out`), crisp focus rings (`2px solid #121417`), zero scroll-fade gimmicks, zero parallax, full `prefers-reduced-motion` support.
  - Responsive across `1440px`, `1024px`, `768px`, `390px`, and `320px` with `>= 44px` tap targets.

#### Blockchain Integration (`gnoRpc.ts` & `adena.ts`)
- **Direct RPC Reads (No Backend):**
  - Calls `https://rpc.onyx.testnets.gno.land:443` via JSON-RPC `abci_query` (`path: "vm/qeval"` and `path: "vm/qrender"`) + `/status` (for live block height & chain sync indicator) + `bank/balances/<addr>` (for connected wallet `ugnot` balance).
  - Parses Gno's `vm/qeval` return tuple cleanly (`("..." string)` → JSON).
  - Automatic graceful retry + clear error banner if RPC is unreachable (never fakes on-chain data).
- **Adena Wallet Transactions (`window.adena`):**
  - `AddEstablish("Meridian")` + `GetAccount()` + `SwitchNetwork("onyx-1")` check (prompts user cleanly if on wrong chain, or offers 1-click link to Adena install & `faucet.gno.land` if missing/unfunded).
  - Builds exact `/vm.m_call` messages with `send: "<amount>ugnot"` for `CreateMarket`, `Buy`, `ProposeResolution`, `DisputeResolution`, and `send: ""` for `Sell`, `FinalizeResolution`, `Claim`, `WithdrawLiquidity`.
  - Shows clear transaction lifecycle state (`Awaiting Adena signature` → `Broadcasting to onyx-1` → `Confirmed` with clickable tx hash / `onyx.gno.land` realm link) and immediately refreshes on-chain state.

---

## 5. Verification, Deployment & Submission Plan

1. **Toolchain Setup:** Install Go and build `gno` & `gnokey` from `gnolang/gno` matching `onyx-1`.
2. **Contract Verification (`gno test -v`):**
   - `/p/.../cpmm`: probability bounds, rounding solvency invariant (`newYes * newNo >= k`), buy/sell round-trip conservation, overflow safety with large `ugnot` values, error cases.
   - `/p/.../chartsvg`: valid SVG markup, edge cases (0/1/flat points), DataURI encoding.
   - `/r/.../meridian`: full lifecycle (create → multi-user buy/sell → slippage revert → closeTime enforcement → optimistic propose → unchallenged finalize → claim → LP withdraw → double-claim revert), disputed lifecycle (propose → dispute → arbiter resolves for proposer OR challenger → bond payout verification), and `Render()` output verification.
3. **Live `onyx-1` Deployment:**
   - Generate testnet key via `gnokey`, fund via `https://faucet.gno.land`.
   - Deploy `/p/<ns>/cpmm`, `/p/<ns>/chartsvg`, `/r/<ns>/meridian` to `onyx-1`.
   - Seed 5 realistic markets (e.g., Gno.land mainnet milestones, Gnome Tavern adoption, developer ecosystem events) with real initial trades so charts & order history are alive immediately.
   - Verify live `gnoweb` pages at `https://onyx.gno.land/r/<ns>/meridian`.
4. **Frontend Verification:**
   - Build passes cleanly (`npm run build` with strict TypeScript).
   - Automated browser check across `1440`, `1024`, `768`, `390`, `320` viewports verifying zero console errors, zero horizontal overflow, real `onyx-1` RPC data rendering, and live trade quote updates.
5. **Deliverables for DoraHacks:**
   - Public GitHub repository with clean commit history and thorough `README.md` (architecture, contract addresses, `onyx-1` tx hashes, import guide for `/p/.../cpmm`, local run instructions).
   - Live deployed web app URL (e.g., Vercel / Cloudflare Pages / GitHub Pages) + live `onyx.gno.land` realm link.
   - Crisp 2–3 minute demo video showing live `onyx-1` trading via Adena, optimistic resolution flow, and `gnoweb` SVG rendering.

---

## 6. Decisions Left to the Builder

- Exact Tailwind v4 utility structuring, component file decomposition, and CSS variable naming.
- Exact wording of the 5 seeded initial markets on `onyx-1`.
- Choice of testnet namespace format (`gno.land/r/<registered_username>/meridian` if username registration is straightforward on `onyx-1`, otherwise `gno.land/r/<deployer_bech32_addr>/meridian` — both are valid on `onyx-1`).
- Static hosting target for the public web app link (Vercel / Cloudflare Pages / GitHub Pages, confirmed before submission).
