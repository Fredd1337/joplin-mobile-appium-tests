import { browser, expect } from '@wdio/globals';
import { joplinId } from '../config/joplin.js';
import { NoteEditorScreen } from '../screens/notes/note-editor.screen.js';
import { NotesListScreen } from '../screens/notes/notes-list.screen.js';
import { NoteSearchScreen } from '../screens/notes/note-search.screen.js';
import type { NoteData } from '../test-data/notes.js';

export class NotesFlow {
  private readonly list = new NotesListScreen();
  private readonly editor = new NoteEditorScreen();
  private readonly search = new NoteSearchScreen();

  async create(note: NoteData) {
    await this.list.openNewNoteEditor();
    await this.enterTitle(note.title);
    await this.editor.enterMarkdown(note.body);
    await this.editor.stopEditingButton.click();
    await expect(this.editor.text(note.body)).toBeDisplayed();
    await this.editor.backButton.click();
    await expect(this.list.note(note.title)).toBeDisplayed();
  }

  async rename(currentTitle: string, newTitle: string) {
    await this.list.note(currentTitle).click();
    await this.editor.editButton.click();
    await this.enterTitle(newTitle);
    await this.editor.stopEditingButton.click();
    await expect(this.editor.text(newTitle)).toBeDisplayed();
    await this.editor.backButton.click();
    await expect(this.list.note(newTitle)).toBeDisplayed();
    await expect(this.list.note(currentTitle)).not.toBeDisplayed();
  }

  async restartJoplin() {
    await expect(await browser.terminateApp(joplinId)).toBe(true);
    await browser.activateApp(joplinId);
  }

  async expectSavedNote(note: NoteData) {
    await this.reopen(note.title);
    await expect(this.editor.text(note.body)).toBeDisplayed();
  }

  async expectEditableNote(note: NoteData) {
    await this.reopen(note.title);
    await this.editor.editButton.click();
    const attribute = browser.isIOS ? 'value' : 'text';
    await expect(this.editor.markdownInput).toHaveAttribute(attribute, expect.stringContaining(note.body));
  }

  async openSearch() {
    await this.list.searchButton.click();
  }

  async expectSearchMatch(query: string, title: string) {
    await this.search.searchFor(query);
    await expect(this.search.result(title)).toBeDisplayed();
  }

  async expectSearchMiss(query: string, title: string) {
    await this.search.searchFor(query);
    await expect(this.search.result(title)).not.toBeDisplayed();
  }

  private async enterTitle(title: string) {
    await this.editor.enterTitle(title);
    await expect(this.editor.titleInput).toHaveAttribute(browser.isIOS ? 'value' : 'text', title);
  }

  private async reopen(title: string) {
    await this.list.note(title).click();
    await expect(this.editor.backButton).toBeDisplayed();
    await expect(this.editor.text(title)).toBeDisplayed();
  }
}
