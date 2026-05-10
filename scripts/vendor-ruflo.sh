#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
DEST="${ROOT}/third-party/ruflo"
mkdir -p "${ROOT}/third-party"
if [[ -d "${DEST}/.git" ]]; then
  echo "Already cloned at ${DEST}; pulling latest..."
  git -C "${DEST}" pull --ff-only
else
  rm -rf "${DEST}"
  git clone --depth 1 https://github.com/ruvnet/ruflo.git "${DEST}"
fi
echo "Ruflo source: ${DEST}"
