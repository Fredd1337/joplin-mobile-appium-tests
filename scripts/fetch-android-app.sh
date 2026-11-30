#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."
mkdir -p .local/apps
app=.local/apps/joplin-v3.7.12.apk
sha=f5cf596d7ffc62b61c7c98d2f2149e3624f4fd283b09e9acb0cca210745ced79

verify() {
  printf '%s  %s\n' "$sha" "$1" | shasum -a 256 -c -
}

if [[ -f "$app" ]] && verify "$app"; then
  exit 0
fi

tmp="$(mktemp ".local/apps/joplin-XXXXXX")"
trap 'rm -f "$tmp"' EXIT
curl --fail --show-error --silent --location --retry 3 \
  "https://github.com/laurent22/joplin-android/releases/download/android-v3.7.12/joplin-v3.7.12.apk" \
  --output "$tmp"
verify "$tmp"
mv "$tmp" "$app"
