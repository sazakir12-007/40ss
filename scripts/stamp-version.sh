#!/usr/bin/env bash
# Stamps the version shown in About and the offline cache name. Usage: scripts/stamp-version.sh <dir> [commit]
set -euo pipefail
dir="${1:-.}"
sha="$(printf '%.7s' "${2:-$(git rev-parse HEAD)}")"
version="$(date -u +%Y.%m.%d)-${sha}"
sed -i "s/^const VERSION = .*/const VERSION = \"40ss-${sha}\";/" "$dir/sw.js"
sed -i "s/^  const APP_VERSION = .*/  const APP_VERSION = \"${version}\";/" "$dir/app.js"
echo "Stamped ${version}"
