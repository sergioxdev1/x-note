import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { EditorContent, useEditor, useEditorState } from '@tiptap/react'
import {
  ArrowDownToLine,
  Check,
  CheckCheck,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  FileText,
  History,
  Link as LinkIcon,
  ListTree,
  LoaderCircle,
  Maximize2,
  Menu,
  Minus,
  MoreHorizontal,
  PanelRightClose,
  Plus,
  Printer,
  Search,
  ShieldCheck,
  Star,
  Trash2,
  WifiOff,
  X,
} from 'lucide-react'
import { extensions } from '../lib/extensions'
import { noteTitle, wordCount, type Note, type PageSettings } from '../lib/model'
import { sanitizeHTML, safeURL } from '../lib/sanitize'
import { exportBackup, exportDOCX, exportHTML, exportText } from '../lib/files'
import Ribbon, { type Tab } from './Ribbon'
import Modal from './Modal'

interface Props {
  note: Note
  pending: boolean
  saveError: boolean
  online: boolean
  offlineReady: boolean
  onChange: (patch: Partial<Note>) => void
  onNew: () => void
  onImport: () => void
  onMenu: () => void
  onFocus: () => void
  focusMode: boolean
  onHistory: () => void
  onTrash: () => void
  onNotify: (message: string) => void
  onSave: () => Promise<void>
}
export default function DocumentEditor(p: Props) {
  const { onSave, onImport, onNew, focusMode, onFocus } = p
  const [tab, setTab] = useState<Tab>('Inicio')
  const [zoom, setZoom] = useState(100)
  const [outline, setOutline] = useState(false)
  const [find, setFind] = useState(false)
  const [query, setQuery] = useState('')
  const [replacement, setReplacement] = useState('')
  const [matchIndex, setMatchIndex] = useState(-1)
  const [modal, setModal] = useState<'link' | 'table' | null>(null)
  const [link, setLink] = useState('')
  const [rows, setRows] = useState(3)
  const [cols, setCols] = useState(3)
  const [busy, setBusy] = useState(false)
  const imageInput = useRef<HTMLInputElement>(null)
  const exportMenu = useRef<HTMLDetailsElement>(null)
  const editMenu = useRef<HTMLDetailsElement>(null)
  const canvas = useRef<HTMLDivElement>(null)
  const editor = useEditor({
    extensions,
    content: p.note.content,
    editable: !p.note.deletedAt,
    editorProps: {
      attributes: {
        'aria-label': 'Contenido del documento',
        role: 'textbox',
        'aria-multiline': 'true',
        spellcheck: 'true',
      },
      transformPastedHTML: sanitizeHTML,
      handleDrop: (_view, event) => {
        if (event.dataTransfer?.files.length) {
          event.preventDefault()
          p.onNotify('Inserta imágenes con Insertar → Imagen.')
          return true
        }
        return false
      },
    },
    onUpdate: ({ editor: e }) => p.onChange({ content: e.getHTML() }),
  })
  useEffect(() => {
    editor?.setEditable(!p.note.deletedAt)
  }, [editor, p.note.deletedAt])
  const data = useEditorState({
    editor,
    selector: ({ editor: e }) => {
      if (!e)
        return {
          text: '',
          headings: [] as { text: string; level: number; pos: number }[],
          matches: [] as { from: number; to: number }[],
        }
      const headings: { text: string; level: number; pos: number }[] = []
      const matches: { from: number; to: number }[] = []
      e.state.doc.descendants((node, pos) => {
        if (node.type.name === 'heading')
          headings.push({ text: node.textContent, level: node.attrs.level, pos: pos + 1 })
        if (node.isText && query) {
          const text = (node.text ?? '').toLocaleLowerCase()
          const term = query.toLocaleLowerCase()
          let offset = 0
          while ((offset = text.indexOf(term, offset)) !== -1) {
            matches.push({ from: pos + offset, to: pos + offset + query.length })
            offset += query.length
          }
        }
      })
      return { text: e.getText(), headings, matches }
    },
  })
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setFind(false)
        if (focusMode) onFocus()
      }
      if (!(event.ctrlKey || event.metaKey)) return
      if (event.key.toLowerCase() === 'f') {
        event.preventDefault()
        setFind(true)
      }
      if (event.key.toLowerCase() === 's') {
        event.preventDefault()
        void onSave()
      }
      if (event.key.toLowerCase() === 'o') {
        event.preventDefault()
        onImport()
      }
      if (event.key.toLowerCase() === 'n' && event.shiftKey) {
        event.preventDefault()
        onNew()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onSave, onImport, onNew, focusMode, onFocus])
  useEffect(() => {
    document.title = `${noteTitle(p.note.title)} — X Notes`
    const page = p.note.page
    const margin = page.margin === 'narrow' ? '12.7mm' : page.margin === 'wide' ? '31.75mm' : '25.4mm'
    const style = document.createElement('style')
    style.textContent = `@page { size: ${page.size === 'Letter' ? 'letter' : 'A4'} ${page.orientation}; margin: ${margin}; }`
    document.head.appendChild(style)
    return () => style.remove()
  }, [p.note.title, p.note.page])
  if (!editor || !data)
    return (
      <div className="editor-loading">
        <LoaderCircle className="spin" />
        Preparando tu página…
      </div>
    )

  function moveMatch(direction: number) {
    if (!data?.matches.length || !editor) return
    const next =
      (((matchIndex + direction) % data.matches.length) + data.matches.length) % data.matches.length
    setMatchIndex(next)
    editor.chain().focus().setTextSelection(data.matches[next]).scrollIntoView().run()
  }
  function replaceAll() {
    if (!data?.matches.length || !editor) return
    const tr = editor.state.tr
    for (const match of [...data.matches].reverse()) {
      if (replacement) tr.insertText(replacement, match.from, match.to)
      else tr.delete(match.from, match.to)
    }
    editor.view.dispatch(tr)
    p.onNotify(`${data.matches.length} coincidencias reemplazadas.`)
    setMatchIndex(-1)
  }
  async function doExport(type: 'docx' | 'html' | 'txt' | 'xnotes' | 'pdf') {
    exportMenu.current?.removeAttribute('open')
    setBusy(true)
    try {
      if (type === 'docx') await exportDOCX(p.note, editor!.getJSON())
      if (type === 'html') exportHTML(p.note)
      if (type === 'txt') exportText(p.note)
      if (type === 'xnotes') exportBackup([p.note])
      if (type === 'pdf') window.print()
    } catch (error) {
      p.onNotify(error instanceof Error ? error.message : 'No se pudo exportar el documento.')
    } finally {
      setBusy(false)
    }
  }
  async function insertImage(file: File) {
    if (!/^image\/(png|jpeg|webp|gif)$/.test(file.type)) {
      p.onNotify('Elige una imagen PNG, JPG, WebP o GIF.')
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      p.onNotify('La imagen supera el límite de 5 MB.')
      return
    }
    try {
      const bitmap = await createImageBitmap(file)
      const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height))
      const imageCanvas = document.createElement('canvas')
      imageCanvas.width = Math.round(bitmap.width * scale)
      imageCanvas.height = Math.round(bitmap.height * scale)
      const ctx = imageCanvas.getContext('2d')
      if (!ctx) throw new Error('No se pudo procesar la imagen.')
      ctx.drawImage(bitmap, 0, 0, imageCanvas.width, imageCanvas.height)
      bitmap.close()
      const width = Math.min(imageCanvas.width, 580)
      editor!
        .chain()
        .focus()
        .setImage({
          src: imageCanvas.toDataURL('image/png'),
          alt: file.name.replace(/\.[^.]+$/, ''),
          width,
          height: Math.round((width * imageCanvas.height) / imageCanvas.width),
        })
        .run()
      p.onNotify('Imagen insertada y disponible sin conexión.')
    } catch {
      p.onNotify('No se pudo leer la imagen. Prueba con otro archivo.')
    }
  }
  const pageWidth = p.note.page.size === 'A4' ? 794 : 816
  const pageHeight = p.note.page.size === 'A4' ? 1123 : 1056
  const landscape = p.note.page.orientation === 'landscape'
  const width = landscape ? pageHeight : pageWidth
  const height = landscape ? pageWidth : pageHeight
  const pageStyle = {
    '--page-width': `${width}px`,
    '--page-height': `${height}px`,
    '--page-margin':
      p.note.page.margin === 'narrow' ? '48px' : p.note.page.margin === 'wide' ? '120px' : '96px',
    '--zoom': zoom / 100,
  } as CSSProperties
  return (
    <main className="editor-shell" style={pageStyle}>
      <header className="editor-header">
        <button className="icon-button menu-toggle" onClick={p.onMenu} aria-label="Mostrar documentos">
          <Menu size={21} />
        </button>
        {p.focusMode ? (
          <button className="focus-exit" onClick={p.onFocus}>
            Salir de concentración
          </button>
        ) : null}
        <div className="document-heading">
          <div className="title-row">
            <input
              aria-label="Nombre del documento"
              maxLength={200}
              value={p.note.title}
              disabled={!!p.note.deletedAt}
              onChange={(v) => p.onChange({ title: v.target.value })}
              onBlur={() => {
                if (!p.note.title.trim()) p.onChange({ title: 'Documento sin título' })
              }}
            />
            <button
              className={`icon-button favorite-button ${p.note.starred ? 'starred' : ''}`}
              aria-label={p.note.starred ? 'Quitar de favoritos' : 'Añadir a favoritos'}
              onClick={() => p.onChange({ starred: !p.note.starred })}
            >
              <Star size={17} fill={p.note.starred ? 'currentColor' : 'none'} />
            </button>
          </div>
          <span className={`save-state ${p.saveError ? 'save-failed' : ''}`} role="status">
            {p.saveError ? (
              <>
                <WifiOff size={13} />
                Error al guardar
              </>
            ) : p.pending ? (
              <>
                <LoaderCircle className="spin" size={13} />
                Guardando…
              </>
            ) : (
              <>
                <CheckCheck size={14} />
                Guardado en este dispositivo
              </>
            )}
          </span>
        </div>
        <div className="header-actions">
          <span
            className={`connection-pill ${!p.online ? 'is-offline' : ''}`}
            title={
              p.offlineReady
                ? 'La aplicación está preparada para abrirse sin conexión'
                : 'Preparando el modo sin conexión'
            }
          >
            {p.online ? <ShieldCheck size={14} /> : <WifiOff size={14} />}
            <span>
              {!p.online ? 'Sin conexión' : p.offlineReady ? 'Disponible offline' : 'Almacenamiento local'}
            </span>
          </span>
          <button
            className="icon-button history-button"
            aria-label="Historial de versiones"
            onClick={p.onHistory}
          >
            <History size={19} />
          </button>
          <details className="dropdown" ref={exportMenu}>
            <summary className="export-button">
              {busy ? <LoaderCircle className="spin" size={16} /> : <ArrowDownToLine size={16} />}
              <span>Exportar</span>
              <ChevronDown size={14} />
            </summary>
            <div className="dropdown-menu export-menu">
              <span className="menu-heading">DESCARGAR DOCUMENTO</span>
              <button onClick={() => void doExport('docx')}>
                <FileText size={17} />
                <span>
                  Word<small>Documento .docx</small>
                </span>
              </button>
              <button onClick={() => void doExport('pdf')}>
                <Printer size={17} />
                <span>
                  PDF / Imprimir<small>Guardar desde el navegador</small>
                </span>
              </button>
              <button onClick={() => void doExport('html')}>Página web (.html)</button>
              <button onClick={() => void doExport('txt')}>Texto sin formato (.txt)</button>
              <button onClick={() => void doExport('xnotes')}>Copia de X Notes (.xnotes)</button>
            </div>
          </details>
          <details className="dropdown more-menu" ref={editMenu}>
            <summary className="icon-button" aria-label="Más opciones del documento">
              <MoreHorizontal size={20} />
            </summary>
            <div className="dropdown-menu">
              <button
                onClick={() => {
                  editMenu.current?.removeAttribute('open')
                  p.onHistory()
                }}
              >
                <History size={16} />
                Versiones guardadas
              </button>
              <button
                className="danger"
                onClick={() => {
                  editMenu.current?.removeAttribute('open')
                  p.onTrash()
                }}
              >
                <Trash2 size={16} />
                Mover a papelera
              </button>
            </div>
          </details>
        </div>
      </header>
      {!p.note.deletedAt ? (
        <>
          <nav className="editor-tabs" aria-label="Herramientas del documento">
            {(['Archivo', 'Inicio', 'Insertar', 'Diseño', 'Vista'] as Tab[]).map((t) => (
              <button
                key={t}
                className={tab === t ? 'active' : ''}
                onClick={() => setTab(t)}
                aria-current={tab === t ? 'page' : undefined}
              >
                {t}
              </button>
            ))}
            <span className="tabs-spacer" />
            <button
              className="outline-toggle"
              onClick={() => setOutline(!outline)}
              title="Mostrar esquema"
              aria-label="Mostrar esquema"
              aria-pressed={outline}
            >
              <ListTree size={17} />
              <span>Esquema</span>
            </button>
          </nav>
          <Ribbon
            editor={editor}
            tab={tab}
            note={p.note}
            onPage={(page: PageSettings) => p.onChange({ page })}
            onNew={p.onNew}
            onImport={p.onImport}
            onFind={() => setFind(!find)}
            onLink={() => {
              setLink(editor.getAttributes('link').href || '')
              setModal('link')
            }}
            onTable={() => setModal('table')}
            onImage={() => imageInput.current?.click()}
            onOutline={() => setOutline(!outline)}
            onFocus={p.onFocus}
            focusMode={p.focusMode}
            outline={outline}
            onZoom={setZoom}
          />
        </>
      ) : (
        <div className="trash-banner">
          <Trash2 size={16} />
          Este documento está en la papelera. Restáuralo para seguir editando.
        </div>
      )}
      {find ? (
        <div className="find-panel">
          <Search size={17} />
          <input
            autoFocus
            placeholder="Buscar en el documento"
            aria-label="Buscar en el documento"
            value={query}
            onChange={(v) => {
              setQuery(v.target.value)
              setMatchIndex(-1)
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') moveMatch(e.shiftKey ? -1 : 1)
            }}
          />
          <span className="match-count">{data.matches.length} coincidencias</span>
          <button
            className="icon-button"
            aria-label="Coincidencia anterior"
            onClick={() => moveMatch(-1)}
            disabled={!data.matches.length}
          >
            <ChevronLeft size={17} />
          </button>
          <button
            className="icon-button"
            aria-label="Siguiente coincidencia"
            onClick={() => moveMatch(1)}
            disabled={!data.matches.length}
          >
            <ChevronRight size={17} />
          </button>
          <input
            aria-label="Reemplazar por"
            placeholder="Reemplazar por…"
            value={replacement}
            onChange={(v) => setReplacement(v.target.value)}
          />
          <button
            className="text-button"
            disabled={!data.matches.length || !!p.note.deletedAt}
            onClick={replaceAll}
          >
            Reemplazar todo
          </button>
          <button className="icon-button" aria-label="Cerrar búsqueda" onClick={() => setFind(false)}>
            <X size={17} />
          </button>
        </div>
      ) : null}
      <input
        hidden
        type="file"
        ref={imageInput}
        accept="image/png,image/jpeg,image/webp,image/gif"
        onChange={(v) => {
          const file = v.target.files?.[0]
          if (file) void insertImage(file)
          v.target.value = ''
        }}
      />
      <div className="workspace-body">
        <div className="editor-canvas" ref={canvas}>
          <div className="canvas-meta">
            <span>
              <FileText size={13} />
              DOCUMENTO
            </span>
            <span>
              {p.note.page.size === 'Letter' ? 'CARTA' : 'A4'}
              <span className="meta-dot">·</span>
              {landscape ? 'HORIZONTAL' : 'VERTICAL'}
            </span>
          </div>
          <div className="page-ruler" aria-hidden="true">
            <span className="ruler-margin" />
            {Array.from({ length: 15 }, (_, i) => (
              <span key={i}>{i || ''}</span>
            ))}
            <span className="ruler-margin" />
          </div>
          <div className="paper-scale">
            <div className="paper">
              <EditorContent editor={editor} />
              <span className="paper-watermark" aria-hidden="true">
                X NOTES
              </span>
            </div>
          </div>
          <div className="canvas-bottom">
            <span>Un poco de espacio. Un mundo de posibilidades.</span>
            <span>X Notes</span>
          </div>
        </div>
        {outline ? (
          <aside className="outline-panel" aria-label="Esquema del documento">
            <div>
              <strong>En este documento</strong>
              <button className="icon-button" aria-label="Cerrar esquema" onClick={() => setOutline(false)}>
                <PanelRightClose size={17} />
              </button>
            </div>
            {data.headings.length ? (
              data.headings.map((h) => (
                <button
                  key={h.pos}
                  className={h.level > 1 ? 'outline-nested' : ''}
                  onClick={() => editor.chain().focus().setTextSelection(h.pos).scrollIntoView().run()}
                >
                  {h.text || 'Título sin texto'}
                </button>
              ))
            ) : (
              <p>Aplica los estilos Título y Subtítulo para navegar por tu documento.</p>
            )}
          </aside>
        ) : null}
      </div>
      <footer className="statusbar">
        <div>
          <span>{wordCount(data.text)} palabras</span>
          <span>{data.text.length} caracteres</span>
          <span className="status-language">Español</span>
        </div>
        <div>
          <span className="local-label">
            <Check size={13} />
            Solo en este dispositivo
          </span>
          <button
            className="icon-button"
            aria-label="Reducir zoom"
            disabled={zoom <= 50}
            onClick={() => setZoom(Math.max(50, zoom - 10))}
          >
            <Minus size={14} />
          </button>
          <input
            type="range"
            min="50"
            max="150"
            step="5"
            value={zoom}
            aria-label="Zoom del documento"
            onChange={(v) => setZoom(Number(v.target.value))}
          />
          <button
            className="icon-button"
            aria-label="Aumentar zoom"
            disabled={zoom >= 150}
            onClick={() => setZoom(Math.min(150, zoom + 10))}
          >
            <Plus size={14} />
          </button>
          <button className="zoom-reset" onClick={() => setZoom(100)}>
            {zoom} %
          </button>
          <button
            className="icon-button"
            aria-label="Ajustar al ancho"
            onClick={() => {
              if (canvas.current)
                setZoom(
                  Math.max(50, Math.min(150, Math.floor(((canvas.current.clientWidth - 48) / width) * 100))),
                )
            }}
          >
            <Maximize2 size={14} />
          </button>
        </div>
      </footer>
      {modal === 'link' ? (
        <Modal title="Insertar enlace" onClose={() => setModal(null)}>
          <form
            onSubmit={(event) => {
              event.preventDefault()
              if (link && !safeURL(link)) {
                p.onNotify('Escribe una dirección https://, http:// o mailto:.')
                return
              }
              if (link) {
                editor.chain().focus().extendMarkRange('link').setLink({ href: link }).run()
              } else {
                editor.chain().focus().extendMarkRange('link').unsetLink().run()
              }
              setModal(null)
            }}
          >
            <p className="modal-description">Selecciona el texto al que quieres añadir un enlace.</p>
            <label className="field-label">
              Dirección
              <input
                autoFocus
                type="text"
                placeholder="https://ejemplo.com"
                value={link}
                onChange={(v) => setLink(v.target.value)}
              />
            </label>
            <div className="modal-actions">
              <button
                type="button"
                className="secondary-button"
                onClick={() => {
                  editor.chain().focus().unsetLink().run()
                  setModal(null)
                }}
              >
                Quitar enlace
              </button>
              <button className="primary-button" type="submit">
                <LinkIcon size={16} />
                Guardar enlace
              </button>
            </div>
          </form>
        </Modal>
      ) : null}
      {modal === 'table' ? (
        <Modal title="Insertar tabla" onClose={() => setModal(null)}>
          <form
            onSubmit={(event) => {
              event.preventDefault()
              editor.chain().focus().insertTable({ rows, cols, withHeaderRow: true }).run()
              setTab('Insertar')
              setModal(null)
            }}
          >
            <p className="modal-description">Podrás añadir y quitar filas y columnas desde Insertar.</p>
            <div className="field-row">
              <label className="field-label">
                Filas
                <input
                  type="number"
                  min={1}
                  max={30}
                  value={rows}
                  onChange={(v) => setRows(Math.max(1, Math.min(30, Number(v.target.value))))}
                />
              </label>
              <label className="field-label">
                Columnas
                <input
                  type="number"
                  min={1}
                  max={10}
                  value={cols}
                  onChange={(v) => setCols(Math.max(1, Math.min(10, Number(v.target.value))))}
                />
              </label>
            </div>
            <div className="modal-actions">
              <button type="button" className="secondary-button" onClick={() => setModal(null)}>
                Cancelar
              </button>
              <button className="primary-button" type="submit">
                Insertar tabla
              </button>
            </div>
          </form>
        </Modal>
      ) : null}
    </main>
  )
}
