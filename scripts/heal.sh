#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
TARGET_DIR="$ROOT_DIR/target-app"
HEALER_DIR="$ROOT_DIR/healer-core"
DASHBOARD_DIR="$ROOT_DIR/dashboard"

V1_PORT="${V1_PORT:-3000}"
V2_PORT="${V2_PORT:-3001}"
DASH_PORT="${DASH_PORT:-3002}"
LLM_PROVIDER="${LLM_PROVIDER:-mock}"

RED='\033[0;31m'
GREEN='\033[0;32m'
BLUE='\033[0;34m'
AMBER='\033[0;33m'
PURPLE='\033[0;35m'
NC='\033[0m'
BOLD='\033[1m'

cleanup() {
  echo -e "\n${AMBER}[cleanup]${NC} Stopping background processes..."
  kill "$V1_PID" "$V2_PID" "$DASH_PID" 2>/dev/null || true
  wait "$V1_PID" "$V2_PID" "$DASH_PID" 2>/dev/null || true
  echo -e "${GREEN}[cleanup]${NC} Done."
}

trap cleanup EXIT

# Kill anything already running on our ports
for port in "$V1_PORT" "$V2_PORT" "$DASH_PORT"; do
  pid=$(lsof -ti :"$port" 2>/dev/null || true)
  if [ -n "$pid" ]; then
    kill "$pid" 2>/dev/null || true
  fi
done
sleep 1

echo -e "${BOLD}${PURPLE}"
echo "╔══════════════════════════════════════════════════╗"
echo "║       Self-Healing E2E Test Platform             ║"
echo "║       Full Orchestration Pipeline                ║"
echo "╚══════════════════════════════════════════════════╝"
echo -e "${NC}"

# ─── Step 1: Start target apps ───
echo -e "${BLUE}[1/5]${NC} Starting target applications..."

cd "$TARGET_DIR"
APP_VERSION=v1 PORT="$V1_PORT" npx tsx server.ts &
V1_PID=$!

APP_VERSION=v2 PORT="$V2_PORT" npx tsx server.ts &
V2_PID=$!

sleep 3

if curl -sf "http://localhost:$V1_PORT/health" > /dev/null; then
  echo -e "  ${GREEN}✓${NC} V1 (Stable)  → http://localhost:$V1_PORT"
else
  echo -e "  ${RED}✗${NC} V1 failed to start"; exit 1
fi

if curl -sf "http://localhost:$V2_PORT/health" > /dev/null; then
  echo -e "  ${GREEN}✓${NC} V2 (Broken)  → http://localhost:$V2_PORT"
else
  echo -e "  ${RED}✗${NC} V2 failed to start"; exit 1
fi

# ─── Step 2: Run against V1 to build blueprint cache ───
echo -e "\n${BLUE}[2/5]${NC} Running against V1 to build selector blueprint cache..."

cd "$HEALER_DIR"
rm -rf test-results reports

TARGET_URL="http://localhost:$V1_PORT" npx playwright test --timeout=30000 --reporter=list 2>&1 | tail -8

echo -e "  ${GREEN}✓${NC} Blueprint cache built from V1 selectors"

# ─── Step 3: Run against V2 with self-healing ───
echo -e "\n${BLUE}[3/5]${NC} Running against V2 with self-healing enabled (provider: $LLM_PROVIDER)..."

rm -rf test-results

LLM_PROVIDER="$LLM_PROVIDER" TARGET_URL="http://localhost:$V2_PORT" npx playwright test --timeout=60000 --reporter=list 2>&1 | tail -15

REPORT="$HEALER_DIR/reports/healing-report.json"
if [ -f "$REPORT" ]; then
  HEALED=$(python3 -c "import json; d=json.load(open('$REPORT')); print(d['healed'])")
  TOTAL=$(python3 -c "import json; d=json.load(open('$REPORT')); print(d['totalTests'])")
  RATE=$(python3 -c "import json; d=json.load(open('$REPORT')); print(f\"{d['metrics']['healingRate']*100:.0f}%\")")
  echo -e "  ${GREEN}✓${NC} Healing report generated: ${HEALED}/${TOTAL} healed (${RATE})"
else
  echo -e "  ${RED}✗${NC} No healing report generated"
fi

# ─── Step 4: Copy report to dashboard ───
echo -e "\n${BLUE}[4/5]${NC} Syncing report to dashboard..."

if [ -f "$REPORT" ]; then
  cp "$REPORT" "$DASHBOARD_DIR/public/healing-report.json"
  echo -e "  ${GREEN}✓${NC} Report synced to dashboard"
fi

# ─── Step 5: Start dashboard ───
echo -e "\n${BLUE}[5/5]${NC} Starting metrics dashboard..."

cd "$DASHBOARD_DIR"
npx next dev --port "$DASH_PORT" &
DASH_PID=$!

sleep 5

echo -e "  ${GREEN}✓${NC} Dashboard    → http://localhost:$DASH_PORT"

# ─── Summary ───
echo -e "\n${BOLD}${GREEN}"
echo "╔══════════════════════════════════════════════════╗"
echo "║  All systems running:                            ║"
echo "║                                                  ║"
echo "║  Target V1 (Stable) → http://localhost:$V1_PORT       ║"
echo "║  Target V2 (Broken) → http://localhost:$V2_PORT       ║"
echo "║  Dashboard          → http://localhost:$DASH_PORT       ║"
echo "║                                                  ║"
echo "║  Login: admin@acme.com / admin123                ║"
echo "║                                                  ║"
echo "║  Press Ctrl+C to stop all services.              ║"
echo "╚══════════════════════════════════════════════════╝"
echo -e "${NC}"

wait
