import { useCallback, useEffect, useRef, useState } from 'react'
import type { Note } from '../lib/model'
import { loadNotes, saveNote, saveNotes, deleteNote } from '../lib/storage'

export function useDocuments() {
  const [notes, setNotes] = useState<Note[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [pending, setPending] = useState(0)
  const notesRef = useRef(notes)
  const queue = useRef(Promise.resolve())
  const pendingRef = useRef(0)
  const errorsRef = useRef(new Map<string, Note>())
  const enqueue = useCallback((job: () => Promise<void>, note?: Note) => {
    pendingRef.current++
    setPending(pendingRef.current)
    queue.current = queue.current
      .then(job)
      .then(() => {
        if (note) errorsRef.current.delete(note.id)
        if (!errorsRef.current.size) setError('')
      })
      .catch(() => {
        if (note) errorsRef.current.set(note.id, note)
        setError('No se pudo guardar. Conserva esta ventana abierta y descarga una copia de seguridad.')
      })
      .finally(() => {
        pendingRef.current--
        setPending(pendingRef.current)
      })
  }, [])
  useEffect(() => {
    let alive = true
    loadNotes()
      .then((data) => {
        if (alive) {
          notesRef.current = data
          setNotes(data)
        }
      })
      .catch(() => {
        if (alive)
          setError(
            'No se pudo abrir el almacenamiento del navegador. Revisa el espacio disponible y permite el almacenamiento de este sitio.',
          )
      })
      .finally(() => {
        if (alive) setLoading(false)
      })
    return () => {
      alive = false
    }
  }, [])
  useEffect(() => {
    const protect = (e: BeforeUnloadEvent) => {
      if (pendingRef.current || errorsRef.current.size) {
        e.preventDefault()
        e.returnValue = ''
      }
    }
    window.addEventListener('beforeunload', protect)
    return () => window.removeEventListener('beforeunload', protect)
  }, [])
  const update = useCallback(
    (id: string, patch: Partial<Note>) => {
      const note = notesRef.current.find((n) => n.id === id)
      if (!note) return
      const updated = { ...note, ...patch, updatedAt: new Date().toISOString() }
      notesRef.current = notesRef.current.map((n) => (n.id === id ? updated : n))
      setNotes(notesRef.current)
      enqueue(() => saveNote(updated), updated)
    },
    [enqueue],
  )
  const add = useCallback(
    (note: Note) => {
      notesRef.current = [...notesRef.current, note]
      setNotes(notesRef.current)
      enqueue(() => saveNote(note), note)
    },
    [enqueue],
  )
  const addMany = useCallback(async (newNotes: Note[]) => {
    // Persist imports atomically before exposing them in the interface.
    await saveNotes(newNotes)
    notesRef.current = [...notesRef.current, ...newNotes]
    setNotes(notesRef.current)
  }, [])
  const remove = useCallback(async (id: string) => {
    await queue.current
    await deleteNote(id)
    notesRef.current = notesRef.current.filter((n) => n.id !== id)
    errorsRef.current.delete(id)
    setNotes(notesRef.current)
  }, [])
  return { notes, loading, error, pending, update, add, addMany, remove, flush: () => queue.current }
}
