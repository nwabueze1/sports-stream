#!/bin/bash
set -e

echo "Installing system dependencies..."

if ! command -v brew &> /dev/null; then
  echo "Homebrew not found. Install it from https://brew.sh"
  exit 1
fi

if ! command -v ffmpeg &> /dev/null; then
  echo "Installing FFmpeg..."
  brew install ffmpeg
else
  echo "FFmpeg already installed: $(ffmpeg -version | head -1)"
fi

if ! command -v mediamtx &> /dev/null; then
  echo "Installing MediaMTX..."
  brew install mediamtx
else
  echo "MediaMTX already installed"
fi

echo "Installing npm dependencies..."
cd "$(dirname "$0")/.."
npm install

echo "Setup complete!"
echo ""
echo "Run 'npm run dev' to start all services."
