import { randomUUID } from 'node:crypto';

export interface NoteData {
  title: string;
  body: string;
}

function noteId() {
  return randomUUID().slice(0, 8);
}

export function restartNoteData(): NoteData {
  return { title: `Mobile QA note ${noteId()}`, body: 'This note was saved on the device.' };
}

export function renameNoteData() {
  const id = noteId();
  const original = { title: `Original note ${id}`, body: 'The note content stays after editing its title.' };
  return { original, renamed: { ...original, title: `Renamed note ${id}` } };
}

export function searchNoteData() {
  const id = noteId();
  const matching = `fieldwork${id}`;
  const note = { title: `Project notes ${matching}`, body: 'A synthetic note used to check local search.' };
  return { note, matching, nonmatching: `nomatch${id}` };
}
