import { randomUUID } from 'node:crypto';
import { NotesScreen } from '../screens/notes.screen.js';

describe('Joplin note editing', () => {
  it('persists a renamed note and preserves its body', async () => {
    const notes = new NotesScreen();
    const id = randomUUID().slice(0, 8);
    const originalTitle = `Original note ${id}`;
    const updatedTitle = `Renamed note ${id}`;
    const body = 'The note content stays after editing its title.';

    await notes.createNote(originalTitle, body);
    await notes.renameNote(originalTitle, updatedTitle);

    await notes.openNote(updatedTitle);
    await notes.expectEditableNote(updatedTitle, body);
  });
});
