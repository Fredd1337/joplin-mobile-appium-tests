import { $, browser } from '@wdio/globals';
import { noteText } from './native-text.js';

export class NotesListScreen {
  get addNew() {
    return browser.isAndroid ? $('~Add new') : $('~fab');
  }

  get newNote() {
    return browser.isAndroid
      ? $('//*[ends-with(@text, "New note") or ends-with(@content-desc, "New note")]')
      : $('-ios predicate string:type == "XCUIElementTypeButton" AND label ENDSWITH "New note"');
  }

  get searchButton() {
    return $('~Search');
  }

  note(title: string) {
    return noteText(title);
  }

  async openNewNoteEditor() {
    await this.addNew.click();
    await this.newNote.click();
  }
}
