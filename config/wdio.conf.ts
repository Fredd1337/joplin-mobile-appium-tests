import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { browser } from '@wdio/globals';
import { joplinId } from './joplin.js';

const { MOBILE_PLATFORM: platform, MOBILE_UDID: udid, MOBILE_APP: app } = process.env;
if ((platform !== 'android' && platform !== 'ios') || !udid || !app) {
  throw new Error('Start WebdriverIO through npm run test:android or npm run test:ios.');
}

const isAndroid = platform === 'android';
const isIosCI = !isAndroid && process.env.CI === 'true';
const prebuiltWda = process.env.IOS_WDA_APP;
const artifacts = join(process.cwd(), 'artifacts', platform);
let sessionStartedAt = 0;

export const config: WebdriverIO.Config = {
  runner: 'local',
  specs: ['../tests/**/*.spec.ts'],
  maxInstances: 1,
  hostname: '127.0.0.1',
  port: 4723,
  logLevel: 'warn',
  outputDir: artifacts,
  services: [['appium', { logPath: artifacts, args: { address: '127.0.0.1' } }]],
  framework: 'mocha',
  mochaOpts: { ui: 'bdd', timeout: process.env.MOBILE_DEBUG ? 0 : 120_000 },
  reporters: ['spec'],
  waitforTimeout: 15_000,
  connectionRetryTimeout: isIosCI ? 180_000 : 240_000,
  ...(isIosCI ? {
    connectionRetryCount: 0,
    beforeSession: () => {
      sessionStartedAt = performance.now();
      console.log('Creating iOS Appium session…');
    },
    before: () => {
      const seconds = ((performance.now() - sessionStartedAt) / 1000).toFixed(1);
      console.log(`iOS Appium session ready after ${seconds}s.`);
    },
  } : {}),
  capabilities: [{
    platformName: isAndroid ? 'Android' : 'iOS',
    'appium:automationName': isAndroid ? 'UiAutomator2' : 'XCUITest',
    'appium:udid': udid,
    'appium:app': app,
    'appium:language': 'en',
    'appium:locale': isAndroid ? 'US' : 'en_US',
    ...(isAndroid
      ? { 'appium:fullReset': true, 'appium:autoGrantPermissions': true }
      // XCUITest reinstalls Joplin with fast reset and keeps the simulator booted.
      : {
        'appium:noReset': false,
        'appium:connectHardwareKeyboard': false,
        'appium:isHeadless': isIosCI,
        ...(prebuiltWda ? {
          'appium:usePreinstalledWDA': true,
          'appium:prebuiltWDAPath': prebuiltWda,
          'appium:wdaLaunchTimeout': 90_000,
        } : {}),
        // Fast XCTest typing drops characters on slower hosted simulators.
        'appium:maxTypingFrequency': isIosCI ? 8 : 15,
        'appium:permissions': JSON.stringify({ [joplinId]: { location: 'no' } }),
      }),
  }],
  afterTest: async (_test, _context, { passed }) => {
    if (passed) return;

    const folder = join(artifacts, new Date().toISOString().replaceAll(':', '-'));
    await mkdir(folder, { recursive: true });
    try {
      await browser.saveScreenshot(join(folder, 'screen.png'));
    } catch (error) {
      console.warn('Could not capture the failure screenshot', error);
    }
    try {
      await writeFile(join(folder, 'screen.xml'), await browser.getPageSource());
    } catch (error) {
      console.warn('Could not capture the native UI hierarchy', error);
    }
  },
};
