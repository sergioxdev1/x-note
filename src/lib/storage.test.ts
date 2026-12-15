import { describe, expect, it } from 'vitest'
import { addRevision, deleteNote, listRevisions, loadNotes, saveNote, saveNotes } from './storage'
import { createNote } from './model'

describe('local persistence', () => {
  it('seeds a welcome document once and persists edited content', async () => {
    const first = await loadNotes()
    expect(first).toHaveLength(1)
    const note = { ...first[0], title: 'Título editado', content: '<p>Contenido guardado</p>' }
    await saveNote(note)
    const second = await loadNotes()
    expect(second).toHaveLength(1)
    expect(second[0].content).toBe('<p>Contenido guardado</p>')
  })
  it('saves multiple documents atomically and keeps trash recoverable', async () => {
    const a = createNote('A'),
      b = createNote('B')
    a.deletedAt = new Date().toISOString()
    await saveNotes([a, b])
    const loaded = await loadNotes()
    expect(loaded.find((n) => n.id === a.id)?.deletedAt).toBeTruthy()
    expect(loaded.find((n) => n.id === b.id)).toBeDefined()
    await saveNote({ ...a, deletedAt: null })
    expect((await loadNotes()).find((n) => n.id === a.id)?.deletedAt).toBeNull()
  })
  it('preserves snapshots and removes them with a permanently deleted document', async () => {
    const note = createNote('Versión', '<p>Original</p>')
    await saveNote(note)
    await addRevision(note)
    await saveNote({ ...note, content: '<p>Editado</p>' })
    expect((await listRevisions(note.id))[0].content).toBe('<p>Original</p>')
    await deleteNote(note.id)
    expect(await listRevisions(note.id)).toEqual([])
    expect((await loadNotes()).find((n) => n.id === note.id)).toBeUndefined()
  })
})
