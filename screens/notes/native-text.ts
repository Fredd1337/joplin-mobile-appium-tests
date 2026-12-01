import { $, browser } from '@wdio/globals';

export function noteText(text: string) {
  // Test-generated titles and bodies contain no locator syntax.
  return browser.isAndroid
    ? $(`//*[@text="${text}" or @content-desc="${text}"]`)
    : $(`-ios predicate string:label == "${text}" OR value == "${text}"`);
}
