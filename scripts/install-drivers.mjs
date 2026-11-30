import { mkdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { env, root } from './mobile-env.mjs';

const drivers = { android: 'uiautomator2@8.7.3', ios: 'xcuitest@12.22.8' };
const requested = process.argv[2];
if (requested && !Object.hasOwn(drivers, requested)) {
  throw new Error('Choose android or ios');
}

mkdirSync(env.APPIUM_HOME, { recursive: true });
const command = join(root, 'node_modules', '.bin', 'appium');
function appium(...args) {
  const result = spawnSync(command, args, { cwd: root, env, encoding: 'utf8', stdio: ['inherit', 'pipe', 'inherit'] });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(`Appium failed: ${args.join(' ')}`);
  return result.stdout;
}

const installed = JSON.parse(appium('driver', 'list', '--installed', '--json'));
for (const driver of requested ? [drivers[requested]] : Object.values(drivers)) {
  const [name, version] = driver.split('@');
  if (installed[name]?.version === version) continue;
  if (installed[name]?.installed) appium('driver', 'uninstall', name);
  process.stdout.write(appium('driver', 'install', driver));
}
