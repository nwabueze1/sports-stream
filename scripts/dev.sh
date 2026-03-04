#!/bin/bash
set -e

ROOT="$(cd "$(dirname "$0")/.." && pwd)"

cleanup() {
  echo "Stopping services..."
  kill $MEDIAMTX_PID $SERVER_PID $WEB_PID 2>/dev/null || true
  exit 0
}
trap cleanup SIGINT SIGTERM

echo "Starting MediaMTX..."
mediamtx "$ROOT/config/mediamtx.yml" &
MEDIAMTX_PID=$!
sleep 1

echo "Starting backend server..."
cd "$ROOT/server"
npx tsx src/index.ts &
SERVER_PID=$!

echo "Starting web dev server..."
cd "$ROOT/web"
npx vite --host &
WEB_PID=$!

echo ""
echo "Services running:"
echo "  MediaMTX RTMP:  rtmp://localhost:1935"
echo "  MediaMTX HLS:   http://localhost:8888"
echo "  MediaMTX API:   http://localhost:9997"
echo "  Backend API:    http://localhost:3003"
echo "  Web app:        http://localhost:5173"
echo ""
echo "Press Ctrl+C to stop all services."

wait
