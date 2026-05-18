# Self-Healing E2E Test Platform

An autonomous testing framework that detects broken UI selectors, repairs them using an LLM, and validates the fixes in real time — with a live metrics dashboard and CI pipeline that auto-generates PRs.

## How It Works

```
┌──────────────┐     ┌──────────────┐     ┌──────────────┐     ┌──────────────┐
│  Target App  │     │ Playwright   │     │  LLM Healer  │     │  Dashboard   │
│  (V1 / V2)   │────▶│  Test Suite  │────▶│  (Claude AI)  │────▶│  (Next.js)   │
│              │     │              │     │              │     │              │
│ V1: Stable   │     │ Detects      │     │ Analyzes HTML│     │ Shows healed │
│ V2: Breaking │     │ broken       │     │ Generates new│     │ selectors,   │
│    refactor  │     │ selectors    │     │ CSS selector │     │ metrics, PRs │
└──────────────┘     └──────────────┘     └──────────────┘     └──────────────┘
```

**The breaking change:** V1 uses `<button id="login-submit-btn" class="btn-primary">`. V2 deletes the ID and renames the class to `<button class="auth-submit-global-v2">`. The framework detects this, calls the LLM, and heals it autonomously.

## Quick Start

### Prerequisites

- Node.js 20+
- npm

### Setup

```bash
git clone https://github.com/pragatig25/self-healing-e2e-platform.git
cd self-healing-e2e-platform
npm run setup
```

### Run Everything (One Command)

```bash
npm run heal
```

This starts both app versions, runs the self-healing test suite, and launches the dashboard. All services:

| Service | URL | Description |
|---------|-----|-------------|
| Target V1 | http://localhost:3000 | Stable login app |
| Target V2 | http://localhost:3001 | Broken release (selectors changed) |
| Dashboard | http://localhost:3002 | Live metrics + PR control |

**Login credentials:** `admin@acme.com` / `admin123`

### Run with a Real LLM (Optional)

By default, the mock provider is used (deterministic, no API key needed). To use a real LLM:

```bash
# Option 1: Anthropic Claude (recommended)
ANTHROPIC_API_KEY=sk-ant-... npm run heal:live

# Option 2: Google Gemini
GOOGLE_API_KEY=AIza... LLM_PROVIDER=google npm run heal:live

# Option 3: Set it in .env
cp .env.example .env
# Edit .env and add your key
```

### API Key Configuration

Create a `.env` file in the project root:

```env
# Choose ONE provider:

# Anthropic Claude (recommended)
ANTHROPIC_API_KEY=sk-ant-your-key-here

# OR Google Gemini
GOOGLE_API_KEY=AIza-your-key-here

# Provider selection (auto | anthropic | google | mock)
LLM_PROVIDER=auto
```

**Where is the LLM used?** Only in `healer-core/src/llm-client.ts` during test execution. When Playwright can't find a selector, the healer extracts the page HTML, sends it to the LLM with the broken selector, and gets back a healed CSS selector. The dashboard does NOT call any LLM — it only displays the results.

## Project Structure

```
self-healing-e2e-platform/
├── target-app/                  # The app being tested
│   ├── v1/index.html            # Stable version (IDs intact)
│   ├── v2/index.html            # Breaking release (IDs removed)
│   └── server.ts                # Express server (APP_VERSION switches)
│
├── healer-core/                 # Self-healing Playwright engine
│   ├── src/
│   │   ├── healer.ts            # Core: SelfHealingLocator wraps Playwright
│   │   ├── llm-client.ts        # Multi-provider LLM client (Claude/Gemini/Mock)
│   │   ├── blueprint-cache.ts   # Caches working selectors from V1 runs
│   │   ├── reporter.ts          # Generates healing-report.json
│   │   └── types.ts             # TypeScript interfaces
│   ├── tests/
│   │   └── login.spec.ts        # 5 test cases using self-healing locators
│   ├── reports/                  # Generated reports (git-tracked)
│   │   ├── healing-report.json  # Latest run results
│   │   └── blueprint-cache.json # Cached selector blueprints
│   └── playwright.config.ts
│
├── dashboard/                   # Next.js metrics UI
│   ├── src/
│   │   ├── app/
│   │   │   ├── page.tsx         # Main dashboard (auto-refreshes from API)
│   │   │   ├── api/report/      # GET /api/report — reads live healing report
│   │   │   └── api/github/      # GET/POST /api/github — real GitHub PR actions
│   │   └── components/
│   │       ├── MetricCard.tsx    # Stat cards with glow effects
│   │       ├── StabilityChart.tsx# SVG donut chart
│   │       ├── HealingTable.tsx  # Side-by-side broken→repaired table
│   │       └── PRApprovalPanel.tsx # Live GitHub PR approve/merge/close
│   └── public/
│       └── healing-report.json  # Fallback report for static builds
│
├── .github/workflows/
│   └── self-heal-pipeline.yml   # CI: test → heal → push branch → open PR
│
├── scripts/
│   └── heal.sh                  # Orchestrator script
│
└── .env.example                 # Environment variable template
```

## How the Self-Healing Works

1. **Playwright runs a test** against V2 using V1's selectors (e.g., `#login-submit-btn`)
2. **Selector fails** — the element doesn't exist in V2 (ID was removed)
3. **SelfHealingLocator intercepts** the failure instead of crashing
4. **Extracts the HTML** of the login container from the live page
5. **Calls the LLM** with the old selector + current HTML
6. **LLM responds** with a new selector: `button.auth-submit-global-v2` (confidence: 0.95)
7. **Validates the new selector** against the live DOM — it works
8. **Completes the test** seamlessly — login succeeds
9. **Generates a healing report** with all events, token usage, and cost metrics

## CI/CD Pipeline

The GitHub Actions pipeline runs automatically on push to `master`, or manually via workflow dispatch.

**What the pipeline does:**
1. Spins up the V2 target app in CI
2. Runs the self-healing test suite
3. If selectors were healed: creates a `fix/` branch, pushes it, opens a PR
4. Uploads healing reports as artifacts

**To enable auto-PR creation:** Go to repo Settings → Actions → General → Workflow permissions → Check "Allow GitHub Actions to create and approve pull requests"

**To add your API key to CI:** Go to repo Settings → Secrets → Actions → New repository secret → Name: `ANTHROPIC_API_KEY`

**Manual trigger:** Go to Actions tab → "Self-Healing E2E Pipeline" → "Run workflow" → Select version and LLM provider

## Individual Commands

```bash
# Start target app V1 only
npm run app:v1

# Start target app V2 only
npm run app:v2

# Run tests against V1 (no healing needed)
npm run test:v1

# Run tests against V2 (triggers healing)
npm run test:v2

# Start dashboard only
npm run dashboard

# Full orchestration (start everything + run tests + dashboard)
npm run heal

# Full orchestration with real LLM
npm run heal:live
```

## Dashboard Features

- **Live API** — reads healing reports directly from disk, auto-refreshes every 10s
- **GitHub integration** — shows real PRs from the pipeline, with Approve / Merge / Close buttons
- **Metric cards** — total tests, healing rate, avg confidence, token usage, estimated cost
- **Stability chart** — SVG donut showing passed / healed / failed breakdown
- **Healing event table** — side-by-side comparison of every broken → repaired selector with AI reasoning

## Tech Stack

| Component | Technology |
|-----------|-----------|
| Target App | Vanilla HTML/CSS/JS, Express, TypeScript |
| Test Engine | Playwright, TypeScript |
| LLM Integration | Anthropic Claude SDK, Google GenAI SDK |
| Dashboard | Next.js 15, React 19, Tailwind CSS |
| CI/CD | GitHub Actions |
| Package Manager | npm |

## License

MIT
