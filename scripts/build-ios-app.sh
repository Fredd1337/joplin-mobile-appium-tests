#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."
root="$PWD"
if [[ -x "$root/.local/node/bin/node" ]]; then
  export PATH="$root/.local/node/bin:$PATH"
fi
if [[ -z "${DEVELOPER_DIR:-}" && -x /Applications/Xcode.app/Contents/Developer/usr/bin/xcodebuild ]]; then
  export DEVELOPER_DIR=/Applications/Xcode.app/Contents/Developer
fi

xcrun xcodebuild -version
command -v pod >/dev/null || { echo 'Install CocoaPods before building Joplin.' >&2; exit 1; }

cache="$HOME/.cache/joplin-mobile-appium-tests"
source_dir="$cache/joplin"
revision=dcfdc8f5c72fccfa515c917c1dd3ccbbe1fc5039
mkdir -p "$cache" "$root/.local/apps" "$root/artifacts/ios"
if [[ ! -d "$source_dir" ]]; then
  git clone --depth 1 --branch android-v3.7.12 https://github.com/laurent22/joplin.git "$source_dir"
fi
if [[ "$(git -C "$source_dir" rev-parse HEAD)" != "$revision" ]]; then
  echo "Expected Joplin source revision $revision in $source_dir." >&2
  exit 1
fi

cd "$source_dir"
COREPACK_ENABLE_DOWNLOAD_PROMPT=0 SKIP_ONENOTE_CONVERTER_BUILD=1 corepack yarn install --immutable

cd packages/app-mobile/ios
pod install --deployment
build_log="$root/artifacts/ios/xcodebuild.log"
if ! xcrun xcodebuild -workspace Joplin.xcworkspace -scheme Joplin \
  -configuration Release -destination 'generic/platform=iOS Simulator' \
  -derivedDataPath "$cache/derived-data" CODE_SIGNING_ALLOWED=NO ARCHS="$(uname -m)" build > "$build_log" 2>&1; then
  tail -80 "$build_log" >&2
  echo "Xcode build log: $build_log" >&2
  exit 1
fi

ditto "$cache/derived-data/Build/Products/Release-iphonesimulator/Joplin.app" "$root/.local/apps/Joplin.app"
echo "Simulator application: $root/.local/apps/Joplin.app"
