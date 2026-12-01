import { $, browser } from '@wdio/globals';
import { enterText, noteText } from './native-text.js';

export class NoteSearchScreen {
  get searchInput() {
    return browser.isAndroid
      ? $('//android.widget.EditText[@hint="Search notes, notebooks..." or @text="Search notes, notebooks..."]')
      : $('~search-bar');
  }

  result(title: string) {
    return noteText(title);
  }

  async searchFor(query: string) {
    await enterText(this.searchInput, query);
  }
}
