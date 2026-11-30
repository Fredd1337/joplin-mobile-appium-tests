import { browser, expect } from '@wdio/globals';
import { randomUUID } from 'node:crypto';
import { NotesScreen } from '../screens/notes.screen.js';

const joplinId = 'net.cozic.joplin';

describe('Joplin local notes', () => {
  it('keeps a saved note after the app process is restarted', async () => {
    const notes = new NotesScreen();
    const title = `Mobile QA note ${randomUUID().slice(0, 8)}`;
    const body = 'This note was saved on the device.';

    await notes.createNote(title, body);

    // Terminate the process and launch it again without clearing its data.
    await expect(await browser.terminateApp(joplinId)).toBe(true);
    await browser.activateApp(joplinId);

    await notes.openNote(title);
    await notes.expectNote(title, body);
  });
});
