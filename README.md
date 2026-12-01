# Joplin mobile UI automation

[![Checks](https://github.com/Fredd1337/joplin-mobile-appium-tests/actions/workflows/checks.yml/badge.svg)](https://github.com/Fredd1337/joplin-mobile-appium-tests/actions/workflows/checks.yml)

Native end-to-end tests for [Joplin](https://joplinapp.org/), an open-source notes app. The suite uses TypeScript, WebdriverIO, Mocha, and Appium. It drives an installed app with UiAutomator2 on Android and XCUITest on iOS.

Each spec uses a fresh Joplin installation and creates its own synthetic note through the app UI. Use dedicated emulators and simulators because Appium resets Joplin data.

| Scenario | Verified outcome | Android | iOS |
| --- | --- | --- | --- |
| [Process restart](tests/notes/note-persistence.spec.ts) | The title and body survive terminating and relaunching Joplin. | ✓ | ✓ |
| [Edit a note](tests/notes/note-editing.spec.ts) | The new title survives reopening, the old title disappears from the list, and the body is preserved. | ✓ | ✓ |
| [Local search](tests/notes/note-search.spec.ts) | The note appears for a matching term, disappears for a nonmatching term, and returns when the term is restored. | ✓ | ✓ |

Local runs use Android 35 (ARM64) and iOS 27.2 with Xcode 27.2. [WebdriverIO](config/wdio.conf.ts) starts Appium and opens a separate session per spec.

- [Tests](tests/notes) describe the user scenarios.
- [Notes flow](flows/notes.flow.ts) coordinates actions and verifies outcomes.
- [Screen objects](screens/notes) own native selectors and interactions for the list, editor, and search.
- [Test data](test-data/notes.ts) generates unique records for independent runs.

## Run on Android

Prerequisites are an Apple Silicon Mac, Node 22.23.5 (see `.node-version`), JDK 17, and the Android command-line tools. The runner uses the default macOS SDK path and detects Homebrew's `openjdk@17`. Set `ANDROID_HOME` and `JAVA_HOME` for other installations.

Create a dedicated AVD named `Joplin_API_35` in Android Studio's Device Manager, using the Android 35 ARM64 AOSP image. The equivalent CLI commands are below. Set `sdk_tools` to the location of your installed Android command-line tools.

```sh
export ANDROID_HOME="$HOME/Library/Android/sdk"
export JAVA_HOME="$(brew --prefix openjdk@17)/libexec/openjdk.jdk/Contents/Home"
sdk_tools="$ANDROID_HOME/cmdline-tools/19.0/bin"
"$sdk_tools/sdkmanager" "platform-tools" "emulator" "platforms;android-35" \
  "build-tools;35.0.0" "system-images;android-35;default;arm64-v8a"
printf 'no\n' | "$sdk_tools/avdmanager" create avd --name Joplin_API_35 \
  --package 'system-images;android-35;default;arm64-v8a' --device pixel_7
```

```sh
npm ci
npm run setup:drivers -- android
./scripts/fetch-android-app.sh
npm run test:android
```

The APK comes from [Joplin for Android v3.7.12](https://github.com/laurent22/joplin-android/releases/tag/android-v3.7.12). The fetch script verifies its published SHA-256. The runner opens the emulator window, waits for Android to boot, then starts Appium and the test. It leaves the emulator running between runs. Use `ANDROID_AVD` to choose another dedicated AVD and `ANDROID_APP` to supply another compatible APK.

## Run on iOS

Install full Xcode, an iOS Simulator runtime, CocoaPods, and the prerequisites in Joplin’s [mobile build guide](https://joplinapp.org/help/dev/BUILD/). The build script targets **iOS Simulator** from source commit `dcfdc8f5c72fccfa515c917c1dd3ccbbe1fc5039`, the commit behind Android v3.7.12. The script keeps the upstream checkout outside this repository in a path without spaces and copies the release simulator build into `.local/apps/`. If you already have a compatible simulator build, set `IOS_APP` to its path and skip the build command.

```sh
npm ci
npm run setup:drivers -- ios
./scripts/build-ios-app.sh
npm run test:ios
```

The runner boots and opens a dedicated iPhone simulator named `Joplin QA` in Device Hub on Xcode 27 or in Simulator on earlier Xcode versions. The iOS session reinstalls Joplin and denies location access on the test simulator so the permission dialog does not interrupt note editing. Use `IOS_UDID` to select a dedicated simulator explicitly. List available devices with `xcrun simctl list devices available`.

## GitHub Actions

Open [Checks](https://github.com/Fredd1337/joplin-mobile-appium-tests/actions/workflows/checks.yml) and choose **Run workflow** to select Android, iOS, or both. TypeScript checks run with every selection. The iOS job restores a cached Joplin simulator build when available. A cache miss builds the pinned source and saves the verified app before running the tests. The cache key covers the Xcode build, runner architecture, Node version file, and build script, which pins the Joplin revision. The iOS job also builds and caches WebDriverAgent separately so test sessions can launch the prepared runner. The iOS workflow gives simulator boot and test execution separate limits and logs how long each Appium session takes to start. Both device jobs upload Appium logs and available failure screenshots and UI hierarchies.

## VS Code and diagnostics

Open this repository folder in VS Code. Run **Joplin: Run Android smoke** or **Joplin: Run iOS smoke** from **Tasks: Run Task**. For a breakpoint, use the corresponding **Debug** launch configuration and set a breakpoint in the spec.

Run `npm run check` to type-check the project. Test failures save a screenshot and native accessibility hierarchy under `artifacts/android/` or `artifacts/ios/`. The same directory contains the Appium server log. Local runtimes, app builds, and test outputs are excluded from Git.
