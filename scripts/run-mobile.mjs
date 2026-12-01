import { execFileSync, spawn, spawnSync } from 'node:child_process';
import { closeSync, existsSync, mkdirSync, openSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { setTimeout } from 'node:timers/promises';
import { env, root } from './mobile-env.mjs';

const [platform, ...wdioArgs] = process.argv.slice(2);
const artifacts = join(root, 'artifacts', platform || 'mobile');

function run(command, args, options = {}) {
  return execFileSync(command, args, { cwd: root, env, encoding: 'utf8', ...options })?.trim() ?? '';
}

function requireFile(path, hint) {
  if (!existsSync(path)) throw new Error(`${path} is missing. ${hint}`);
  return path;
}

async function startAndroid() {
  const app = requireFile(resolve(root, env.ANDROID_APP || '.local/apps/joplin-v3.7.12.apk'), 'Set ANDROID_APP to your Joplin APK or follow the README.');
  const adb = requireFile(join(env.ANDROID_HOME, 'platform-tools', 'adb'), 'Install Android SDK Platform-Tools.');
  const emulator = requireFile(join(env.ANDROID_HOME, 'emulator', 'emulator'), 'Install the Android Emulator.');
  const avd = env.ANDROID_AVD || 'Joplin_API_35';
  if (!run(emulator, ['-list-avds']).split(/\r?\n/).some((name) => name.trim() === avd)) {
    throw new Error(`AVD "${avd}" is missing. Create it using the README or set ANDROID_AVD.`);
  }

  function findRunningAvd() {
    const devices = run(adb, ['devices']).matchAll(/^(emulator-\d+)\s+device\s*$/gm);
    for (const [, serial] of devices) {
      if (run(adb, ['-s', serial, 'emu', 'avd', 'name']).split(/\r?\n/)[0] === avd) return serial;
    }
  }

  let serial = findRunningAvd();
  if (!serial) {
    console.log(`Opening Android Emulator (${avd})…`);
    const logPath = join(artifacts, 'emulator.log');
    const log = openSync(logPath, 'a');
    const flags = env.ANDROID_HEADLESS === '1' ? ['-no-window', '-no-audio', '-no-boot-anim', '-gpu', 'swiftshader'] : [];
    const process = spawn(emulator, ['-avd', avd, '-no-snapshot', '-no-metrics', ...flags], {
      cwd: root, env, detached: true, stdio: ['ignore', log, log],
    });
    closeSync(log);
    process.unref();

    const startedBy = Date.now() + 180_000;
    while (!serial && Date.now() < startedBy) {
      if (process.exitCode !== null) break;
      await setTimeout(2000);
      serial = findRunningAvd();
    }
    if (!serial) throw new Error(`The AVD did not start. See ${logPath}.`);
  }

  const readyBy = Date.now() + 180_000;
  while (Date.now() < readyBy) {
    if (run(adb, ['-s', serial, 'shell', 'getprop', 'sys.boot_completed']) === '1') {
      run(adb, ['-s', serial, 'shell', 'input', 'keyevent', '82']);
      return { udid: serial, app };
    }
    await setTimeout(2000);
  }
  throw new Error(`The emulator ${serial} did not finish booting.`);
}

function startIos() {
  const app = requireFile(resolve(root, env.IOS_APP || '.local/apps/Joplin.app'), 'Build Joplin for iOS Simulator or set IOS_APP to its .app directory. See the README.');
  const { devices } = JSON.parse(run('xcrun', ['simctl', 'list', 'devices', 'available', '--json']));
  const iphones = Object.entries(devices)
    .filter(([runtime]) => runtime.includes('.iOS-'))
    .flatMap(([runtime, entries]) => entries
      .filter(({ deviceTypeIdentifier }) => deviceTypeIdentifier?.includes('.iPhone-'))
      .map((device) => ({ ...device, runtime })));
  let device;
  if (env.IOS_UDID) {
    device = iphones.find(({ udid }) => udid === env.IOS_UDID);
    if (!device) throw new Error('IOS_UDID does not match an available iPhone simulator.');
  } else {
    device = iphones.find(({ name }) => name === 'Joplin QA');
    if (!device) {
      const template = iphones[0];
      if (!template) throw new Error('Install an iOS runtime in Xcode and create an iPhone simulator.');
      const udid = run('xcrun', ['simctl', 'create', 'Joplin QA', template.deviceTypeIdentifier, template.runtime]);
      device = { name: 'Joplin QA', udid, state: 'Shutdown' };
    }
  }

  console.log(`Preparing iOS Simulator (${device.name}, ${device.state})…`);
  if (device.state !== 'Booted') {
    run('xcrun', ['simctl', 'boot', device.udid], { timeout: 90_000 });
  }
  run('xcrun', ['simctl', 'bootstatus', device.udid], {
    timeout: 300_000,
    stdio: ['ignore', 'inherit', 'inherit'],
  });
  console.log(`iOS Simulator ready (${device.name}). Starting WebdriverIO…`);
  if (env.CI !== 'true') {
    const developerDir = env.DEVELOPER_DIR || run('xcode-select', ['-p']);
    const deviceHub = join(developerDir, '..', 'Applications', 'DeviceHub.app');
    if (existsSync(deviceHub)) {
      run('open', ['-a', deviceHub, `devices://device/open?id=${device.udid}`]);
    } else {
      run('open', ['-a', join(developerDir, 'Applications', 'Simulator.app'), '--args', '-CurrentDeviceUDID', device.udid]);
    }
  }
  return { udid: device.udid, app };
}

try {
  if (platform !== 'android' && platform !== 'ios') throw new Error('Choose android or ios.');
  const wdio = requireFile(join(root, 'node_modules', '.bin', 'wdio'), 'Run npm ci first.');
  mkdirSync(artifacts, { recursive: true });
  const { udid, app } = platform === 'android' ? await startAndroid() : startIos();
  const result = spawnSync(wdio, ['run', 'config/wdio.conf.ts', ...wdioArgs], {
    cwd: root,
    env: { ...env, MOBILE_PLATFORM: platform, MOBILE_UDID: udid, MOBILE_APP: app },
    stdio: 'inherit',
  });
  if (result.error) throw result.error;
  process.exitCode = result.status ?? 1;
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
