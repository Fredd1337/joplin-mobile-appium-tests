import { randomUUID } from 'node:crypto';
import { NotesScreen } from '../screens/notes.screen.js';

describe('Joplin note search', () => {
  it('finds an indexed note and removes it from nonmatching results', async () => {
    const notes = new NotesScreen();
    const id = randomUUID().slice(0, 8);
    const keyword = `fieldwork${id}`;
    const title = `Project notes ${keyword}`;
    const body = 'A synthetic note used to check local search.';
    const nonmatching = `nomatch${id}`;

    await notes.createNote(title, body);
    await notes.openSearch();
    await notes.enterSearchQuery(keyword);
    await notes.expectNoteInList(title, true);

    await notes.enterSearchQuery(nonmatching);
    await notes.expectNoteInList(title, false);

    await notes.enterSearchQuery(keyword);
    await notes.expectNoteInList(title, true);
  });
});
