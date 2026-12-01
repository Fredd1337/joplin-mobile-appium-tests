import { NotesFlow } from '../../flows/notes.flow.js';
import { renameNoteData } from '../../test-data/notes.js';

describe('Joplin note editing', () => {
  it('persists a renamed note and preserves its body', async () => {
    const notes = new NotesFlow();
    const { original, renamed } = renameNoteData();

    await notes.create(original);
    await notes.rename(original.title, renamed.title);
    await notes.expectEditableNote(renamed);
  });
});
