import { describe, expect, it } from 'vitest'
import { backupBlob, importFile, parseBackup, filename } from './files'
import { createNote, textFromHTML, wordCount } from './model'
import { sanitizeHTML } from './sanitize'

describe('portable documents', () => {
  it('imports a backup without replacing IDs or losing formatting and page settings', () => {
    const note = createNote('Proyecto', '<h1>Proyecto</h1><p><strong>Hola</strong> mundo</p>')
    note.page = { size: 'Letter', orientation: 'landscape', margin: 'narrow' }
    const [restored] = parseBackup(JSON.stringify({ format: 'x-notes', version: 1, documents: [note] }))
    expect(restored.id).not.toBe(note.id)
    expect(restored.content).toBe(note.content)
    expect(restored.page).toEqual(note.page)
    expect(backupBlob([note]).type).toBe('application/json')
  })
  it('rejects malformed backups before exposing partial results', () => {
    expect(() => parseBackup('{}')).toThrow()
    expect(() =>
      parseBackup(JSON.stringify({ format: 'x-notes', version: 1, documents: [{ title: 'Broken' }] })),
    ).toThrow()
    expect(() => parseBackup(JSON.stringify({ format: 'x-notes', version: 99, documents: [] }))).toThrow()
  })
  it('neutralizes scripts, unsafe links, remote images and remote CSS in imported documents', () => {
    const clean = sanitizeHTML(
      '<p onclick="alert(1)" style="position:fixed;background-image:url(https://tracker.test/x);color:rgb(255,0,0)">Hola<script>alert(1)</script></p><img src="https://tracker.test/x"><a href="javascript:alert(1)">x</a><iframe src="https://tracker.test"></iframe>',
    )
    expect(clean).not.toMatch(/onclick|script|https:\/\/tracker|position|iframe|url\(/)
    expect(clean).toContain('color: rgb(255, 0, 0)')
    expect(textFromHTML(clean)).toContain('Hola')
  })
  it('preserves local images and task metadata', () => {
    const html =
      '<img src="data:image/png;base64,AAAA" alt="Local"><ul data-type="taskList"><li data-type="taskItem" data-checked="true"><p>Tarea</p></li></ul>'
    const clean = sanitizeHTML(html)
    expect(clean).toContain('data:image/png;base64,AAAA')
    expect(clean).toContain('data-checked="true"')
  })
  it('opens plain text as escaped text and rejects unsupported formats', async () => {
    const result = await importFile(
      new File(['<script>hello</script>\nSegunda línea'], 'nota.txt', { type: 'text/plain' }),
    )
    expect(result.notes[0].content).toContain('&lt;script&gt;')
    await expect(importFile(new File([''], 'old.doc'))).rejects.toThrow('DOCX')
  })
  it('keeps filenames portable and counts separate paragraphs', () => {
    expect(filename('Mi / nota: 1?')).toBe('Mi - nota- 1-')
    expect(wordCount(textFromHTML('<p>Hola</p><p>mundo</p>'))).toBe(2)
    expect(wordCount('  ')).toBe(0)
  })
})
