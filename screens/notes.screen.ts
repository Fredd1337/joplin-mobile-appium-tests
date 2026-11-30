import { $, browser, expect } from '@wdio/globals';

function visibleText(text: string) {
  // Internal test strings only. Android and iOS expose WebView accessibility text differently.
  return browser.isAndroid
    ? $(`//*[(@text="${text}" or @content-desc="${text}")]`)
    : $(`-ios predicate string:label == "${text}" OR value == "${text}"`);
}

export class NotesScreen {
  private get addNew() {
    return browser.isAndroid ? $('~Add new') : $('~fab');
  }
  private get newNote() {
    return browser.isAndroid
      ? $('//*[ends-with(@text, "New note") or ends-with(@content-desc, "New note")]')
      : $('-ios predicate string:type == "XCUIElementTypeButton" AND label ENDSWITH "New note"');
  }
  private get back() { return $('~Back'); }
  private get stopEditing() { return $('~Stop editing'); }
  private get titleInput() {
    return browser.isAndroid
      ? $('//android.widget.EditText[not(ancestor::android.webkit.WebView)]')
      : $('-ios predicate string:type == "XCUIElementTypeTextField"');
  }

  private get searchInput() {
    return browser.isAndroid
      ? $('//android.widget.EditText[@hint="Search notes, notebooks..." or @text="Search notes, notebooks..."]')
      : $('~search-bar');
  }

  private get markdownInput() {
    return browser.isAndroid
      ? $('//android.webkit.WebView//android.widget.EditText')
      : $('~Markdown editor');
  }

  async createNote(title: string, body: string) {
    await this.addNew.click();
    await this.newNote.click();
    await this.titleInput.setValue(title);
    if (browser.isIOS) {
      const keepMarkdownRendering = $('-ios predicate string:type == "XCUIElementTypeButton" AND label == "Keep it enabled"');
      if (await keepMarkdownRendering.isDisplayed()) {
        await keepMarkdownRendering.click();
        await keepMarkdownRendering.waitForDisplayed({ reverse: true });
      }
    }
    await this.markdownInput.click();
    await this.markdownInput.addValue(body);
    await this.stopEditing.click();
    await expect(visibleText(body)).toBeDisplayed();
    await this.back.click();
    await expect(visibleText(title)).toBeDisplayed();
  }

  async renameNote(currentTitle: string, newTitle: string) {
    await this.openNote(currentTitle);
    await $('~Edit').click();
    await this.titleInput.setValue(newTitle);
    await this.stopEditing.click();
    await expect(visibleText(newTitle)).toBeDisplayed();
    await this.back.click();
    await expect(visibleText(newTitle)).toBeDisplayed();
    await expect(visibleText(currentTitle)).not.toBeDisplayed();
  }

  async openSearch() {
    await $('~Search').click();
  }

  async enterSearchQuery(text: string) {
    await this.searchInput.setValue(text);
  }

  async expectNoteInList(title: string, visible: boolean) {
    if (visible) {
      await expect(visibleText(title)).toBeDisplayed();
    } else {
      await expect(visibleText(title)).not.toBeDisplayed();
    }
  }

  async openNote(title: string) {
    await visibleText(title).click();
  }

  async expectEditableNote(title: string, body: string) {
    await expect(this.back).toBeDisplayed();
    await expect(visibleText(title)).toBeDisplayed();
    await $('~Edit').click();
    if (browser.isIOS) {
      await expect(this.markdownInput).toHaveAttribute('value', expect.stringContaining(body));
    } else {
      await expect(this.markdownInput).toHaveText(expect.stringContaining(body));
    }
  }

  async expectNote(title: string, body: string) {
    await expect(this.back).toBeDisplayed();
    await expect(visibleText(title)).toBeDisplayed();
    await expect(visibleText(body)).toBeDisplayed();
  }
}
