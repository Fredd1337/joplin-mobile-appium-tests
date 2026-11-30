import { existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { delimiter, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const root = fileURLToPath(new URL('../', import.meta.url));
export const local = join(root, '.local');
export const env = { ...process.env };
const localNodeBin = join(local, 'node', 'bin');
if (existsSync(join(localNodeBin, 'node'))) {
  env.PATH = [localNodeBin, env.PATH].join(delimiter);
}

env.APPIUM_HOME = resolve(root, env.APPIUM_HOME || join(local, 'appium'));
env.ANDROID_HOME ||= env.ANDROID_SDK_ROOT || join(homedir(), 'Library', 'Android', 'sdk');
const homebrewJava = '/opt/homebrew/opt/openjdk@17/libexec/openjdk.jdk/Contents/Home';
if (!env.JAVA_HOME && existsSync(join(homebrewJava, 'bin', 'java'))) {
  env.JAVA_HOME = homebrewJava;
}

const xcode = '/Applications/Xcode.app/Contents/Developer';
if (!env.DEVELOPER_DIR && existsSync(join(xcode, 'usr', 'bin', 'xcodebuild'))) {
  env.DEVELOPER_DIR = xcode;
}
