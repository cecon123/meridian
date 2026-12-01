# Meridian — Demo Video Walkthrough Script (~2 min 30 sec)

## Scene 1: Live Markets Floor & Live `onyx-1` Telemetry (0:00 – 0:30)
- **Show:** `https://cecon1204.github.io/meridian/` at 1440px.
- **Highlight:** Point to the live `onyx-1` block height badge in the navbar, the 3 live on-chain telemetry stats (5 Active Markets, 10.0 GNOT Volume, 24.9 GNOT Collateral 1:1 backed), and the 5 real markets with sparklines and YES/NO split bars.
- **Voiceover:** *"Meridian is an on-chain binary prediction market on Gno.land onyx-1 with zero centralized backend. Every number you see is queried live from onyx-1 ABCI via `vm/qeval_json`."*

## Scene 2: Market Detail, Interactive Chart & Live CPMM Quote (0:30 – 1:15)
- **Show:** Click **Buy YES** on Market #1 (*"Will Gnome Tavern Hackathon surpass 200 total BUIDL submissions before close?"*).
- **Highlight:**
  1. Hover across the SVG probability curve to inspect exact on-chain block heights (`#1553595` → `#1553602`) and trade volumes.
  2. Click **2 GNOT** in the Trade Ticket — show live `QuoteBuy` RPC updating estimated shares (`2.59 YES`), avg price (`77¢`), new probability (`83.3%`), 1% LP fee, and max payout (`+29%`).
  3. Scroll to **Optimistic Bond Resolution** (4-step stepper: Open → 1 GNOT Bond Proposal → Challenge Window → Settled) and **On-Chain CPMM Pool State** (YES/NO reserves, collateral, fees).
  4. *(If Adena Wallet is unlocked in Chrome)* Execute a live `Buy` transaction on `onyx-1` and show the confirmed tx hash + updated probability curve.

## Scene 3: Portfolio Inspector & Create Market (1:15 – 1:45)
- **Show:** Click **Portfolio** — show real on-chain positions for `g1wxcmy8ngwf2mxpa2sd3le6qhfzvt0eqv3e966n` across all 5 markets.
- **Show:** Click **Create Market** — slide the **Starting YES Probability** slider from `50%` to `75%` to demonstrate the live card preview and transparent creator surplus-share solvency accounting.

## Scene 4: Protocol, Reusable `/p/` Packages & Live `gnoweb` SVG (1:45 – 2:25)
- **Show:** Click **Protocol & Gnoweb** — show the 3 verified `onyx-1` deployments (`cpmm`, `chartsvg`, `meridian`), the copyable `/p/.../cpmm` import snippet, and the live `vm/qrender` output.
- **Show:** Click **Open on onyx.testnets.gno.land** → show Meridian's native `gnoweb` home page and `:market/1` detail page rendering crisp inline base64 SVG sparklines, YES/NO split bars, and `<gno-button />` transaction actions with zero frontend required!
- **Close (2:25 – 2:30):** *"12/12 `gno test` suites passing, 100% live on `onyx-1`, and reusable `/p/cpmm` and `/p/chartsvg` packages ready for any Gno realm to import."*
