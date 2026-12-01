import { createRequire } from 'node:module'
import { execSync, execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'

const require = createRequire(import.meta.url)
const { chromium } = require('/home/catcat1204/.local/share/ai-agent-tools/node_modules/playwright')

const OUT_DIR = path.resolve('docs/demo')
const RAW_DIR = path.join(OUT_DIR, 'raw')
const AUDIO_DIR = path.join(OUT_DIR, 'audio')
fs.rmSync(RAW_DIR, { recursive: true, force: true })
fs.rmSync(AUDIO_DIR, { recursive: true, force: true })
fs.mkdirSync(RAW_DIR, { recursive: true })
fs.mkdirSync(AUDIO_DIR, { recursive: true })

const APP_URL = 'https://cecon123.github.io/meridian/'
const GNOWEB_URL = 'https://onyx.testnets.gno.land/r/g1wxcmy8ngwf2mxpa2sd3le6qhfzvt0eqv3e966n/meridian'
const VIEWPORT = { width: 1440, height: 810 }
const VOICE = 'en-US-AndrewNeural'

const NARRATION = [
  {
    id: '01_intro',
    caption: 'Meridian — Deterministic Binary Prediction Markets on Gno.land onyx-1.',
    speech:
      'Meet Meridian: deterministic complete-set binary prediction markets with optimistic bond resolution, deployed live on Gno.land onyx-1.',
  },
  {
    id: '02_markets',
    caption: 'Live onyx-1 ABCI queries (vm/qeval_json) — zero centralized backend.',
    speech:
      'Every market, price, and reserve on this floor is queried directly from onyx-1 via ABCI qeval JSON, with zero centralized backend. Five live markets and sixteen real trades are already active on-chain.',
  },
  {
    id: '03_detail_chart',
    caption: 'Interactive SVG probability trajectory from bounded 64-point on-chain history.',
    speech:
      'Opening Market One reveals the interactive probability curve, stored in a bounded sixty-four point ring buffer to keep Gno storage deposits minimal. Hovering any trade inspects the exact block height and volume.',
  },
  {
    id: '04_trade_quote',
    caption: 'Live QuoteBuy RPC from /p/cpmm — 128-bit integer math with zero floats.',
    speech:
      'Our sticky trade ticket simulates quotes live against the pure CPMM package using exact 128-bit integer math with math slash bits—zero floating-point nondeterminism, strict k-invariant rounding, and native Adena Wallet signing.',
  },
  {
    id: '05_resolution',
    caption: 'Permissionless Optimistic Bond Resolution — 1 GNOT bond, challenge window & arbiter.',
    speech:
      'Instead of admin-controlled settlement, anyone can propose an outcome after close with a one GNOT bond. Unchallenged proposals finalize permissionlessly, while disputes escalate to an arbiter who awards both bonds to the truthful party.',
  },
  {
    id: '06_portfolio',
    caption: 'Portfolio Inspector — real onyx-1 positions, LP vaults, and 1:1 claims.',
    speech:
      'The Portfolio Inspector reads live YES and NO share balances for any onyx-1 address, letting winners redeem shares one-to-one in GNOT and market creators withdraw residual liquidity plus one percent LP fees.',
  },
  {
    id: '07_create',
    caption: 'Permissionless market creation with zero-dust skewed-seed solvency.',
    speech:
      'Anyone can launch a new market with at least one GNOT. When seeding skewed starting odds like seventy-four percent YES, surplus shares are credited directly to the creator position so collateral stays one hundred percent backed with zero trapped dust.',
  },
  {
    id: '08_protocol',
    caption: 'Two reusable /p/ packages (/p/cpmm & /p/chartsvg) + live vm/qrender.',
    speech:
      'Under the hood, Meridian ships two reusable pure packages—cpmm and chartsvg—that any other Gno realm can import directly, alongside live qrender output verified on onyx-1.',
  },
  {
    id: '09_gnoweb',
    caption: 'Native gnoweb UI on onyx.testnets.gno.land with inline base64 SVG charts.',
    speech:
      'Finally, Meridian works natively on gnoweb with zero frontend required. Every market renders sanitized Markdown, inline base64 SVG probability sparklines, split bars, and direct gno-button transaction links straight from Gno.',
  },
  {
    id: '10_outro',
    caption: '12/12 gno test passing · Live on onyx-1 · github.com/cecon123/meridian',
    speech:
      'Twelve out of twelve Gno tests pass, all contracts are live on onyx-1, and the full codebase is open source. Thanks for watching Meridian.',
  },
]

function generateTtsClips() {
  console.log('Synthesizing neural TTS voiceover clips via edge-tts...')
  const clips = []
  for (const item of NARRATION) {
    const mp3Path = path.join(AUDIO_DIR, `${item.id}.mp3`)
    execFileSync(
      'uvx',
      ['--from', 'edge-tts', 'edge-tts', '--voice', VOICE, '--rate=+4%', '--text', item.speech, '--write-media', mp3Path],
      { stdio: 'pipe' },
    )
    const durStr = execFileSync(
      'ffprobe',
      ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=noprint_wrappers=1:nokey=1', mp3Path],
      { encoding: 'utf8' },
    ).trim()
    const durationMs = Math.ceil(Number(durStr) * 1000)
    clips.push({ ...item, mp3Path, durationMs })
    console.log(`  ✓ ${item.id}: ${(durationMs / 1000).toFixed(2)}s`)
  }
  return clips
}

async function injectOverlayHelpers(page) {
  await page.evaluate(() => {
    if (document.getElementById('demo-caption-bar')) return
    const bar = document.createElement('div')
    bar.id = 'demo-caption-bar'
    Object.assign(bar.style, {
      position: 'fixed',
      left: '50%',
      bottom: '20px',
      transform: 'translateX(-50%)',
      zIndex: '999999',
      background: 'rgba(18, 20, 23, 0.92)',
      color: '#FAF8F5',
      padding: '10px 20px',
      borderRadius: '6px',
      border: '1px solid rgba(250, 248, 245, 0.16)',
      fontFamily: '"Plus Jakarta Sans", -apple-system, sans-serif',
      fontSize: '15px',
      fontWeight: '500',
      maxWidth: '84vw',
      textAlign: 'center',
      boxShadow: '0 8px 24px rgba(0,0,0,0.22)',
      transition: 'opacity 200ms ease',
      opacity: '0',
      pointerEvents: 'none',
    })
    document.body.appendChild(bar)

    const dot = document.createElement('div')
    dot.id = 'demo-cursor'
    Object.assign(dot.style, {
      position: 'fixed',
      width: '18px',
      height: '18px',
      borderRadius: '50%',
      background: 'rgba(14, 122, 86, 0.25)',
      border: '2px solid #0E7A56',
      transform: 'translate(-50%, -50%)',
      left: '-40px',
      top: '-40px',
      zIndex: '999998',
      pointerEvents: 'none',
      transition: 'left 35ms linear, top 35ms linear, transform 120ms ease',
    })
    document.body.appendChild(dot)
  })
}

async function setCaption(page, text) {
  await injectOverlayHelpers(page)
  await page.evaluate((t) => {
    const bar = document.getElementById('demo-caption-bar')
    if (!bar) return
    bar.textContent = t
    bar.style.opacity = t ? '1' : '0'
  }, text)
}

async function moveCursorTo(page, x, y, steps = 18) {
  await page.mouse.move(x, y, { steps })
  await page.evaluate(
    ([cx, cy]) => {
      const dot = document.getElementById('demo-cursor')
      if (dot) {
        dot.style.left = `${cx}px`
        dot.style.top = `${cy}px`
      }
    },
    [x, y],
  )
}

async function smoothClick(page, locator) {
  await locator.scrollIntoViewIfNeeded()
  const box = await locator.boundingBox()
  if (!box) return
  const x = box.x + box.width / 2
  const y = box.y + box.height / 2
  await moveCursorTo(page, x, y, 16)
  await page.waitForTimeout(140)
  await page.mouse.click(x, y)
  await page.waitForTimeout(120)
}

async function smoothScroll(page, targetY, steps = 20, delay = 24) {
  const startY = await page.evaluate(() => window.scrollY)
  for (let i = 1; i <= steps; i++) {
    const y = startY + ((targetY - startY) * i) / steps
    await page.evaluate((ny) => window.scrollTo(0, ny), y)
    await page.waitForTimeout(delay)
  }
}

async function showTitleCard(page, title, subtitle, meta) {
  await page.setContent(`
    <!doctype html>
    <html>
    <head>
      <link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500&family=Newsreader:wght@400;500;600&family=Plus+Jakarta+Sans:wght@400;500;600&display=swap" rel="stylesheet"/>
      <style>
        body {
          margin: 0; width: 100vw; height: 100vh; background: #FAF8F5; color: #121417;
          display: flex; align-items: center; justify-content: center;
          font-family: "Plus Jakarta Sans", sans-serif;
        }
        .card {
          max-width: 980px; padding: 64px 72px; background: #FFFFFF;
          border: 1px solid #E4E0D8; border-radius: 8px;
        }
        .kicker {
          display: inline-flex; align-items: center; gap: 10px;
          font-family: "IBM Plex Mono", monospace; font-size: 13px;
          letter-spacing: 0.08em; text-transform: uppercase; color: #0E7A56;
          margin-bottom: 22px;
        }
        .dot { width: 8px; height: 8px; border-radius: 50%; background: #0E7A56; }
        h1 {
          font-family: "Newsreader", Georgia, serif; font-size: 62px;
          font-weight: 500; letter-spacing: -0.025em; margin: 0 0 18px 0; line-height: 1.08;
        }
        p { font-size: 20px; color: #555B66; line-height: 1.5; margin: 0 0 28px 0; }
        .meta {
          font-family: "IBM Plex Mono", monospace; font-size: 13px; color: #7C828D;
          padding-top: 20px; border-top: 1px solid #E4E0D8;
        }
      </style>
    </head>
    <body>
      <div class="card">
        <div class="kicker"><span class="dot"></span>GNOME TAVERN HACKATHON · GNO.LAND ONYX-1</div>
        <h1>${title}</h1>
        <p>${subtitle}</p>
        <div class="meta">${meta}</div>
      </div>
    </body>
    </html>
  `)
}

async function main() {
  const clips = generateTtsClips()
  const byId = Object.fromEntries(clips.map((c) => [c.id, c]))

  const browser = await chromium.launch({ headless: true })
  const context = await browser.newContext({
    viewport: VIEWPORT,
    recordVideo: { dir: RAW_DIR, size: VIEWPORT },
  })
  const page = await context.newPage()
  const recordStart = Date.now()
  const audioCues = []

  async function runScene(id, actionFn) {
    const clip = byId[id]
    const sceneStart = Date.now()
    const offsetMs = Math.max(0, sceneStart - recordStart)
    audioCues.push({ mp3Path: clip.mp3Path, offsetMs })
    await actionFn(clip)
    const elapsed = Date.now() - sceneStart
    const targetMs = clip.durationMs + 450
    if (elapsed < targetMs) {
      await page.waitForTimeout(targetMs - elapsed)
    }
  }

  // 1. Intro
  await runScene('01_intro', async () => {
    await showTitleCard(
      page,
      'Meridian',
      'Deterministic complete-set binary prediction markets with optimistic bond resolution, live on Gno.land onyx-1.',
      'github.com/cecon123/meridian  ·  cecon123.github.io/meridian  ·  onyx.testnets.gno.land/r/g1wx...966n/meridian',
    )
  })

  // Pre-load app cleanly before narration 02 starts
  await page.goto(APP_URL, { waitUntil: 'networkidle' })
  await page.waitForSelector('article.editorial-card', { timeout: 20000 })

  // 2. Live Markets Floor
  await runScene('02_markets', async (clip) => {
    await setCaption(page, clip.caption)
    await page.waitForTimeout(2600)
    await smoothClick(page, page.getByRole('tab', { name: 'Gno' }))
    await page.waitForTimeout(1800)
    await smoothClick(page, page.getByRole('tab', { name: 'All' }))
    await page.waitForTimeout(800)
    await smoothScroll(page, 360)
    await page.waitForTimeout(1500)
  })

  // Navigate to Market #1 cleanly before narration 03
  await page.goto(`${APP_URL}#/market/1?side=yes`, { waitUntil: 'networkidle' })
  await page.waitForSelector('svg[aria-label="On-chain YES probability trajectory chart"]', { timeout: 20000 })

  // 3. Market #1 Detail + Interactive Chart
  await runScene('03_detail_chart', async (clip) => {
    await setCaption(page, clip.caption)
    const chartBox = await page
      .locator('svg[aria-label="On-chain YES probability trajectory chart"]')
      .boundingBox()
    if (chartBox) {
      for (const frac of [0.14, 0.4, 0.68, 0.93]) {
        await moveCursorTo(page, chartBox.x + chartBox.width * frac, chartBox.y + chartBox.height * 0.45, 16)
        await page.waitForTimeout(950)
      }
    }
  })

  // 4. Live CPMM Trade Ticket Quotes
  await runScene('04_trade_quote', async (clip) => {
    await setCaption(page, clip.caption)
    await smoothClick(page, page.getByRole('button', { name: '2 GNOT', exact: true }))
    await page.waitForTimeout(2400)
    await smoothClick(page, page.getByRole('button', { name: '5 GNOT', exact: true }))
    await page.waitForTimeout(2600)
  })

  // 5. Optimistic Resolution Stepper & Pool Solvency
  await runScene('05_resolution', async (clip) => {
    await setCaption(page, clip.caption)
    await smoothScroll(page, 620)
    await page.waitForTimeout(3800)
  })

  // 6. Portfolio Inspector
  await page.goto(`${APP_URL}#/portfolio`, { waitUntil: 'networkidle' })
  await page.waitForSelector('table tbody tr', { timeout: 20000 })
  await runScene('06_portfolio', async (clip) => {
    await setCaption(page, clip.caption)
    await page.waitForTimeout(3000)
    await smoothScroll(page, 220)
  })

  // 7. Create Market (Skewed Seed Solvency)
  await page.goto(`${APP_URL}#/create`, { waitUntil: 'networkidle' })
  await page.waitForSelector('#m-question', { timeout: 15000 })
  await runScene('07_create', async (clip) => {
    await setCaption(page, clip.caption)
    await page.fill('#m-question', 'Will Gno.land mainnet surpass 500 active realms in Q1 2027?')
    await page.waitForTimeout(1400)
    await page.locator('#m-prob').fill('74')
    await page.locator('#m-prob').dispatchEvent('input')
    await page.locator('#m-prob').dispatchEvent('change')
    await page.waitForTimeout(3200)
  })

  // 8. Protocol & Reusable /p/ Packages
  await page.goto(`${APP_URL}#/protocol`, { waitUntil: 'networkidle' })
  await page.waitForSelector('pre', { timeout: 15000 })
  await runScene('08_protocol', async (clip) => {
    await setCaption(page, clip.caption)
    await page.waitForTimeout(2800)
    await smoothScroll(page, 540)
  })

  // 9. Native gnoweb on onyx.testnets.gno.land
  await page.goto(GNOWEB_URL, { waitUntil: 'networkidle' })
  await runScene('09_gnoweb', async (clip) => {
    await setCaption(page, clip.caption)
    await page.waitForTimeout(4200)
    await page.goto(`${GNOWEB_URL}:market/1`, { waitUntil: 'networkidle' })
    await setCaption(page, clip.caption)
    await page.waitForTimeout(2400)
    await smoothScroll(page, 380)
  })

  // 10. Outro Card
  await runScene('10_outro', async () => {
    await showTitleCard(
      page,
      'Built for Gno.land',
      '12/12 gno test passing  ·  Zero-dust 1:1 solvency  ·  Reusable /p/cpmm & /p/chartsvg  ·  Live on onyx-1',
      'Repo: github.com/cecon123/meridian  ·  App: cecon123.github.io/meridian',
    )
  })

  const videoPath = await page.video().path()
  await context.close()
  await browser.close()

  // Build ffmpeg filter_complex to align each neural TTS clip to its exact scene start offset
  const inputs = ['-i', videoPath]
  const filterParts = []
  const mixInputs = []
  audioCues.forEach((cue, i) => {
    inputs.push('-i', cue.mp3Path)
    const idx = i + 1
    filterParts.push(`[${idx}:a]adelay=${cue.offsetMs}|${cue.offsetMs},volume=1.15[a${idx}]`)
    mixInputs.push(`[a${idx}]`)
  })
  const filterComplex = `${filterParts.join(';')};${mixInputs.join('')}amix=inputs=${audioCues.length}:duration=longest:normalize=0,loudnorm=I=-16:TP=-1.5:LRA=11[aout]`

  const finalMp4 = path.join(OUT_DIR, 'meridian-demo.mp4')
  execFileSync(
    'ffmpeg',
    [
      '-y',
      ...inputs,
      '-filter_complex',
      filterComplex,
      '-map',
      '0:v:0',
      '-map',
      '[aout]',
      '-c:v',
      'libopenh264',
      '-b:v',
      '2500k',
      '-pix_fmt',
      'yuv420p',
      '-c:a',
      'aac',
      '-b:a',
      '192k',
      '-shortest',
      '-movflags',
      '+faststart',
      finalMp4,
    ],
    { stdio: 'inherit' },
  )

  fs.rmSync(RAW_DIR, { recursive: true, force: true })
  fs.rmSync(AUDIO_DIR, { recursive: true, force: true })
  const sizeMb = (fs.statSync(finalMp4).size / (1024 * 1024)).toFixed(2)
  const finalDur = execFileSync(
    'ffprobe',
    ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=noprint_wrappers=1:nokey=1', finalMp4],
    { encoding: 'utf8' },
  ).trim()
  console.log(`DEMO_WITH_TTS_READY: ${finalMp4} (${sizeMb} MB, ${Number(finalDur).toFixed(1)}s)`)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
