import { $, browser } from '@wdio/globals';

export function noteText(text: string) {
  // Test-generated titles and bodies contain no locator syntax.
  return browser.isAndroid
    ? $(`//*[@text="${text}" or @content-desc="${text}"]`)
    : $(`-ios predicate string:label == "${text}" OR value == "${text}"`);
}

export async function enterText(input: ReturnType<typeof $>, text: string) {
  await input.setValue(text);
  if (browser.isIOS && process.env.CI === 'true' && await input.getValue() !== text) {
    console.warn('iOS did not enter the full field value. Re-entering once.');
    await input.click();
    await input.setValue(text);
  }
}
