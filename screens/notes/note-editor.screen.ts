import { $, browser } from '@wdio/globals';
import { enterText, noteText } from './native-text.js';

export class NoteEditorScreen {
  get backButton() { return $('~Back'); }
  get editButton() { return $('~Edit'); }
  get stopEditingButton() { return $('~Stop editing'); }

  get titleInput() {
    return browser.isAndroid
      ? $('//android.widget.EditText[not(ancestor::android.webkit.WebView)]')
      : $('-ios predicate string:type == "XCUIElementTypeTextField"');
  }

  get markdownInput() {
    return browser.isAndroid
      ? $('//android.webkit.WebView//android.widget.EditText')
      : $('~Markdown editor');
  }

  get keepMarkdownRendering() {
    return $('-ios predicate string:type == "XCUIElementTypeButton" AND label == "Keep it enabled"');
  }

  text(value: string) {
    return noteText(value);
  }

  async enterTitle(title: string) {
    const input = this.titleInput;
    await input.click();
    await enterText(input, title);
  }

  async enterMarkdown(body: string) {
    if (browser.isIOS && await this.keepMarkdownRendering.isDisplayed()) {
      await this.keepMarkdownRendering.click();
      await this.keepMarkdownRendering.waitForDisplayed({ reverse: true });
    }
    await this.markdownInput.click();
    await this.markdownInput.addValue(body);
  }
}
