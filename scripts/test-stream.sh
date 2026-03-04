#!/bin/bash
# Push a test pattern stream to MediaMTX via RTMP
# Usage: ./test-stream.sh [stream-key]
#
# To use this:
# 1. Create a channel in the Dashboard (http://localhost:5173/dashboard)
# 2. Copy the stream key
# 3. Run: ./test-stream.sh <stream-key>

STREAM_KEY="${1:-}"

if [ -z "$STREAM_KEY" ]; then
  echo "Usage: ./test-stream.sh <stream-key>"
  echo ""
  echo "Get a stream key from the Dashboard: http://localhost:5173/dashboard"
  echo "  1. Login with your admin password"
  echo "  2. Create a channel"
  echo "  3. Copy the stream key"
  echo ""
  echo "Or create one via API:"
  echo '  curl -s -X POST http://localhost:3003/api/channels -H "Content-Type: application/json" -d '"'"'{"name":"Test Channel"}'"'"' | grep -o '"stream_key":"[^"]*"'
  exit 1
fi

RTMP_URL="rtmp://localhost:1935/${STREAM_KEY}"

echo "Pushing test pattern to ${RTMP_URL}"
echo "Press Ctrl+C to stop."

ffmpeg -re \
  -f lavfi -i "testsrc2=size=1920x1080:rate=30" \
  -f lavfi -i "sine=frequency=440:sample_rate=48000" \
  -c:v libx264 -preset ultrafast -tune zerolatency \
  -b:v 3000k -maxrate 3000k -bufsize 6000k \
  -pix_fmt yuv420p -g 60 \
  -c:a aac -b:a 128k \
  -f flv "$RTMP_URL"
