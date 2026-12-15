import { openDB, type DBSchema } from 'idb'
import { createNote, welcome, type Note, type Revision } from './model'

interface NotesDB extends DBSchema {
  documents: { key: string; value: Note }
  revisions: { key: string; value: Revision; indexes: { 'by-note': string } }
  settings: { key: string; value: string }
}
let connection: ReturnType<typeof openDB<NotesDB>> | undefined
function db() {
  connection ??= openDB<NotesDB>('x-notes', 1, {
    upgrade(database) {
      database.createObjectStore('documents', { keyPath: 'id' })
      database.createObjectStore('revisions', { keyPath: 'id' }).createIndex('by-note', 'noteId')
      database.createObjectStore('settings')
    },
    blocking() {
      location.reload()
    },
  })
  return connection
}
export async function loadNotes() {
  const database = await db()
  const tx = database.transaction(['documents', 'settings'], 'readwrite')
  if (!(await tx.objectStore('settings').get('initialized'))) {
    await tx.objectStore('documents').put(createNote('Bienvenido a X Notes', welcome))
    await tx.objectStore('settings').put('true', 'initialized')
  }
  const notes = await tx.objectStore('documents').getAll()
  await tx.done
  return notes
}
export async function saveNote(note: Note) {
  await (await db()).put('documents', note)
}
export async function saveNotes(notes: Note[]) {
  const tx = (await db()).transaction('documents', 'readwrite')
  for (const note of notes) await tx.store.put(note)
  await tx.done
}
export async function deleteNote(id: string) {
  const database = await db()
  const tx = database.transaction(['documents', 'revisions'], 'readwrite')
  await tx.objectStore('documents').delete(id)
  for (const key of await tx.objectStore('revisions').index('by-note').getAllKeys(id))
    await tx.objectStore('revisions').delete(key)
  await tx.done
}
export async function listRevisions(noteId: string) {
  return (await (await db()).getAllFromIndex('revisions', 'by-note', noteId)).sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt),
  )
}
export async function addRevision(note: Note) {
  const database = await db()
  const revision: Revision = {
    id: crypto.randomUUID(),
    noteId: note.id,
    title: note.title,
    content: note.content,
    page: { ...note.page },
    createdAt: new Date().toISOString(),
  }
  const tx = database.transaction('revisions', 'readwrite')
  await tx.store.put(revision)
  const revisions = (await tx.store.index('by-note').getAll(note.id)).sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt),
  )
  for (const old of revisions.slice(30)) await tx.store.delete(old.id)
  await tx.done
  return revision
}
