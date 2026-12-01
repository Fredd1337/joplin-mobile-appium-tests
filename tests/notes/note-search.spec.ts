import { NotesFlow } from '../../flows/notes.flow.js';
import { searchNoteData } from '../../test-data/notes.js';

describe('Joplin note search', () => {
  it('finds an indexed note and removes it from nonmatching results', async () => {
    const notes = new NotesFlow();
    const { note, matching, nonmatching } = searchNoteData();

    await notes.create(note);
    await notes.openSearch();
    await notes.expectSearchMatch(matching, note.title);
    await notes.expectSearchMiss(nonmatching, note.title);
    await notes.expectSearchMatch(matching, note.title);
  });
});
