import { NotesFlow } from '../../flows/notes.flow.js';
import { restartNoteData } from '../../test-data/notes.js';

describe('Joplin local notes', () => {
  it('keeps a saved note after the app process is restarted', async () => {
    const notes = new NotesFlow();
    const note = restartNoteData();

    await notes.create(note);
    await notes.restartJoplin();
    await notes.expectSavedNote(note);
  });
});
