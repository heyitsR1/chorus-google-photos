#!/usr/bin/env bash
set -euo pipefail

VERSION=$(node -p "require('./package.json').version")
OUT="bulk-for-google-photos-v${VERSION}.zip"
BUILD_DIR="build/chrome-mv3-prod"

echo "Building v${VERSION}..."
pnpm build

echo "Packaging..."
cd "$BUILD_DIR"
zip -r "../../${OUT}" . -x "*.DS_Store"
cd - > /dev/null

echo "Done → ${OUT}"
