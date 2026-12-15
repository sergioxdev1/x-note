import { useCallback, useEffect, useRef, useState } from 'react'
import {
  ArrowDownToLine,
  Check,
  CircleHelp,
  Copy,
  FilePlus2,
  FileText,
  HardDrive,
  History,
  LoaderCircle,
  LockKeyhole,
  Menu,
  Plus,
  RotateCcw,
  ShieldCheck,
  Trash2,
  Upload,
  WifiOff,
  X,
} from 'lucide-react'
import Sidebar, { type Filter } from './components/Sidebar'
import Modal from './components/Modal'
import DocumentEditor from './components/DocumentEditor'
import { useDocuments } from './hooks/useDocuments'
import { usePWA } from './hooks/usePWA'
import { createNote, formatDate, noteTitle, templates, type Revision } from './lib/model'
import { addRevision, listRevisions } from './lib/storage'
import { exportBackup, importFile } from './lib/files'

export default function App() {
  const docs = useDocuments()
  const pwa = usePWA()
  const [activeId, setActiveId] = useState<string | undefined>(() => {
    try {
      return localStorage.getItem('x-notes-active') || undefined
    } catch {
      return undefined
    }
  })
  const [filter, setFilter] = useState<Filter>('all')
  const [sidebar, setSidebar] = useState(false)
  const [focusMode, setFocusMode] = useState(false)
  const [modal, setModal] = useState<'new' | 'help' | 'install' | 'history' | 'delete' | 'backup' | null>(
    null,
  )
  const [toast, setToast] = useState('')
  const [busy, setBusy] = useState(false)
  const [revisionKey, setRevisionKey] = useState(0)
  const [revisions, setRevisions] = useState<Revision[]>([])
  const [deleteId, setDeleteId] = useState<string>()
  const [lockState, setLockState] = useState<'waiting' | 'owned' | 'blocked'>(
    navigator.locks ? 'waiting' : 'owned',
  )
  const importInput = useRef<HTMLInputElement>(null)
  const notesInFilter = docs.notes
    .filter((n) => (filter === 'trash' ? !!n.deletedAt : !n.deletedAt && (filter !== 'starred' || n.starred)))
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
  const note = notesInFilter.find((n) => n.id === activeId) ?? notesInFilter[0]
  const notify = useCallback((message: string) => setToast(message), [])
  const openImport = useCallback(() => importInput.current?.click(), [])
  const openNew = useCallback(() => setModal('new'), [])
  const toggleFocus = useCallback(() => setFocusMode((value) => !value), [])

  useEffect(() => {
    if (note && !note.deletedAt) {
      try {
        localStorage.setItem('x-notes-active', note.id)
      } catch {
        /* IndexedDB remains the document source of truth. */
      }
    }
  }, [note])

  useEffect(() => {
    if (!navigator.locks) return
    let active = true
    let release: (() => void) | undefined
    void navigator.locks
      .request('x-notes-editor', { ifAvailable: true }, async (lock) => {
        if (!active) return
        if (!lock) {
          setLockState('blocked')
          return
        }
        setLockState('owned')
        await new Promise<void>((resolve) => {
          release = resolve
        })
      })
      .catch(() => {
        if (active) setLockState('owned')
      })
    return () => {
      active = false
      release?.()
    }
  }, [])
  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(''), 6500)
    return () => clearTimeout(timer)
  }, [toast])
  const save = useCallback(async () => {
    await docs.flush()
    notify('Guardado local solicitado. Comprueba el estado junto al título.')
  }, [docs, notify])

  async function loadFile(file: File) {
    setBusy(true)
    try {
      const result = await importFile(file)
      await docs.addMany(result.notes)
      setFilter('all')
      setActiveId(result.notes.find((n) => !n.deletedAt)?.id)
      setSidebar(false)
      notify(
        result.warning ||
          `${result.notes.length} documento(s) importado(s). Los documentos actuales se conservan.`,
      )
    } catch (error) {
      notify(error instanceof Error ? error.message : 'No se pudo importar el archivo.')
    } finally {
      setBusy(false)
    }
  }
  function trash(id: string) {
    docs.update(id, { deletedAt: new Date().toISOString() })
    notify('Documento movido a la papelera. Puedes restaurarlo cuando quieras.')
  }
  function restore(id: string) {
    docs.update(id, { deletedAt: null })
    setFilter('all')
    setActiveId(id)
    notify('Documento restaurado.')
  }
  async function history() {
    if (!note) return
    try {
      setRevisions(await listRevisions(note.id))
      setModal('history')
    } catch {
      notify('No se pudo abrir el historial de versiones.')
    }
  }
  async function snapshot() {
    if (!note) return
    try {
      await docs.flush()
      await addRevision(note)
      setRevisions(await listRevisions(note.id))
      notify('Versión guardada en este dispositivo.')
    } catch {
      notify('No se pudo guardar la versión. Descarga una copia de seguridad.')
    }
  }
  async function restoreRevision(revision: Revision) {
    if (!note) return
    try {
      await addRevision(note)
      docs.update(note.id, { title: revision.title, content: revision.content, page: revision.page })
      setRevisionKey((key) => key + 1)
      setModal(null)
      notify('Versión restaurada. También guardamos la versión que estabas editando.')
    } catch {
      notify('No se pudo restaurar la versión.')
    }
  }
  async function install() {
    if (pwa.canInstall) {
      try {
        if (await pwa.install()) notify('X Notes se ha instalado en tu dispositivo.')
      } catch {
        setModal('install')
      }
    } else setModal('install')
  }
  async function refresh() {
    await docs.flush()
    if (!docs.error) await pwa.update()
  }

  if (docs.loading || lockState === 'waiting')
    return (
      <div className="app-loading">
        <span className="brand-mark">
          X<span />
        </span>
        <h1>X Notes</h1>
        <p>
          <LoaderCircle className="spin" size={16} />
          Preparando tu espacio…
        </p>
      </div>
    )
  if (lockState === 'blocked')
    return (
      <main className="fatal">
        <LockKeyhole size={32} />
        <h1>X Notes ya está abierto</h1>
        <p>
          Continúa en la otra pestaña o ciérrala y vuelve a abrir esta. Así evitamos que dos ventanas
          sobrescriban tus cambios.
        </p>
        <button className="primary-button" onClick={() => location.reload()}>
          Volver a intentar
        </button>
      </main>
    )
  return (
    <div className={`app ${focusMode ? 'focus-mode' : ''}`}>
      <Sidebar
        notes={docs.notes}
        activeId={note?.id}
        filter={filter}
        open={sidebar}
        onFilter={(value) => {
          setFilter(value)
          setSidebar(false)
        }}
        onSelect={setActiveId}
        onNew={openNew}
        onImport={openImport}
        onInstall={() => void install()}
        onBackup={() => setModal('backup')}
        onHelp={() => setModal('help')}
        onClose={() => setSidebar(false)}
        onStar={(id) => {
          const n = docs.notes.find((v) => v.id === id)
          if (n) docs.update(id, { starred: !n.starred })
        }}
        onTrash={trash}
        onRestore={restore}
        onDelete={(id) => {
          setDeleteId(id)
          setModal('delete')
        }}
      />
      <div className="main-area">
        {docs.error ? (
          <div className="error-banner" role="alert">
            <HardDrive size={17} />
            <span>{docs.error}</span>
            <button onClick={() => exportBackup(docs.notes)}>Descargar copia</button>
          </div>
        ) : null}
        {pwa.needRefresh ? (
          <div className="update-banner">
            <RotateCcw size={16} />
            <span>Hay una nueva versión de X Notes.</span>
            <button onClick={() => void refresh()} disabled={!!docs.error || docs.pending > 0}>
              Guardar y actualizar
            </button>
          </div>
        ) : null}
        {note ? (
          <DocumentEditor
            key={`${note.id}-${revisionKey}`}
            note={note}
            pending={docs.pending > 0}
            saveError={!!docs.error}
            online={pwa.online}
            offlineReady={pwa.offlineReady}
            onChange={(patch) => docs.update(note.id, patch)}
            onNew={openNew}
            onImport={openImport}
            onMenu={() => setSidebar(true)}
            onFocus={toggleFocus}
            focusMode={focusMode}
            onHistory={() => void history()}
            onTrash={() => trash(note.id)}
            onNotify={notify}
            onSave={save}
          />
        ) : (
          <main className="empty-workspace">
            <button
              className="icon-button empty-menu-toggle"
              aria-label="Mostrar documentos"
              onClick={() => setSidebar(true)}
            >
              <Menu size={22} />
            </button>
            <div className="empty-illustration">
              <FilePlus2 size={44} strokeWidth={1.2} />
            </div>
            <span className="eyebrow">UN NUEVO COMIENZO</span>
            <h1>
              {filter === 'trash'
                ? 'Nada que dejar atrás.'
                : filter === 'starred'
                  ? 'Tus ideas favoritas, aquí.'
                  : 'Hay mucho por escribir.'}
            </h1>
            <p>
              {filter === 'trash'
                ? 'Aquí encontrarás los documentos que envíes a la papelera.'
                : filter === 'starred'
                  ? 'Marca un documento con la estrella para tenerlo siempre a mano.'
                  : 'Empieza con una página en blanco. El resto vendrá después.'}
            </p>
            <button className="primary-button" onClick={openNew}>
              <Plus size={17} />
              Crear un documento
            </button>
          </main>
        )}
        {note?.deletedAt ? (
          <div className="restore-bar">
            <span>Conservado en la papelera</span>
            <button className="secondary-button" onClick={() => restore(note.id)}>
              <RotateCcw size={16} />
              Restaurar
            </button>
            <button
              className="text-button danger"
              onClick={() => {
                setDeleteId(note.id)
                setModal('delete')
              }}
            >
              Eliminar definitivamente
            </button>
          </div>
        ) : null}
      </div>
      <input
        type="file"
        hidden
        ref={importInput}
        accept=".docx,.html,.htm,.txt,.md,.xnotes,.json"
        onChange={(event) => {
          const file = event.target.files?.[0]
          if (file) void loadFile(file)
          event.target.value = ''
        }}
      />
      {busy ? (
        <div className="busy-overlay" role="status">
          <LoaderCircle className="spin" />
          Abriendo tu documento…
        </div>
      ) : null}
      {toast ? (
        <div className="toast" role="status">
          <Check size={18} />
          <span>{toast}</span>
          <button className="icon-button" aria-label="Cerrar aviso" onClick={() => setToast('')}>
            <X size={16} />
          </button>
        </div>
      ) : null}
      {modal === 'new' ? (
        <Modal title="Algo nuevo empieza aquí" onClose={() => setModal(null)} wide>
          <p className="modal-description">Una página en blanco o un pequeño empujón. Tú eliges.</p>
          <div className="template-grid">
            {templates.map((template, index) => (
              <button
                key={template.id}
                className="template-card"
                onClick={() => {
                  const newNote = createNote(
                    template.id === 'blank' ? 'Documento sin título' : template.name,
                    template.content,
                  )
                  docs.add(newNote)
                  setActiveId(newNote.id)
                  setFilter('all')
                  setModal(null)
                  setSidebar(false)
                }}
              >
                <div className={`template-preview template-preview-${index}`}>
                  <div className="mini-paper">
                    {index === 0 ? (
                      <Plus size={25} strokeWidth={1.2} />
                    ) : (
                      <>
                        <strong>{template.name}</strong>
                        <i />
                        <i />
                        <i />
                        <b />
                        <i />
                        <i />
                      </>
                    )}
                  </div>
                </div>
                <strong>{template.name}</strong>
                <span>{template.detail}</span>
              </button>
            ))}
          </div>
        </Modal>
      ) : null}
      {modal === 'history' ? (
        <Modal title="Historial de versiones" onClose={() => setModal(null)}>
          <p className="modal-description">
            Guarda puntos de referencia de tu documento. Conservamos las últimas 30 versiones manuales en este
            navegador.
          </p>
          <button className="secondary-button full-width" onClick={() => void snapshot()}>
            <Plus size={17} />
            Guardar versión actual
          </button>
          <div className="revisions-list">
            {revisions.length ? (
              revisions.map((r) => (
                <div key={r.id}>
                  <History size={18} />
                  <span>
                    <strong>{noteTitle(r.title)}</strong>
                    <small>
                      {formatDate(r.createdAt)} ·{' '}
                      {new Date(r.createdAt).toLocaleTimeString('es', {
                        hour: '2-digit',
                        minute: '2-digit',
                        second: '2-digit',
                      })}
                    </small>
                  </span>
                  <button className="text-button" onClick={() => void restoreRevision(r)}>
                    Restaurar
                  </button>
                </div>
              ))
            ) : (
              <p>
                Aún no hay versiones guardadas. Tus cambios se guardan automáticamente; las versiones se crean
                aquí cuando tú decidas.
              </p>
            )}
          </div>
        </Modal>
      ) : null}
      {modal === 'delete' ? (
        <Modal title="Eliminar definitivamente" onClose={() => setModal(null)}>
          <p className="modal-description">
            Se eliminarán “{noteTitle(docs.notes.find((n) => n.id === deleteId)?.title ?? '')}” y sus
            versiones de este navegador. Esta acción no se puede deshacer.
          </p>
          <div className="modal-actions">
            <button className="secondary-button" onClick={() => setModal(null)}>
              Cancelar
            </button>
            <button
              className="danger-button"
              onClick={async () => {
                if (!deleteId) return
                try {
                  await docs.remove(deleteId)
                  setModal(null)
                  notify('Documento eliminado definitivamente.')
                } catch {
                  notify('No se pudo eliminar el documento.')
                }
              }}
            >
              <Trash2 size={16} />
              Eliminar documento
            </button>
          </div>
        </Modal>
      ) : null}
      {modal === 'backup' ? (
        <Modal title="Tus palabras, a salvo" onClose={() => setModal(null)}>
          <div className="modal-feature-icon">
            <HardDrive size={26} />
          </div>
          <p className="modal-description">
            Descarga todos tus documentos, incluidos los de la papelera, como un archivo .xnotes. Las
            versiones manuales no se incluyen.
          </p>
          <p className="info-note">
            El almacenamiento del navegador puede borrarse al limpiar datos del sitio. Guarda una copia
            periódica para conservar tus documentos o moverlos a otro equipo.
          </p>
          <button
            className="primary-button full-width"
            onClick={() => {
              exportBackup(docs.notes)
              setModal(null)
              notify('Copia de seguridad descargada.')
            }}
          >
            <ArrowDownToLine size={17} />
            Descargar {docs.notes.length} documentos
          </button>
          <button
            className="text-button full-width"
            onClick={() => {
              setModal(null)
              openImport()
            }}
          >
            <Upload size={16} />
            Importar una copia
          </button>
        </Modal>
      ) : null}
      {modal === 'install' ? (
        <Modal title="Lleva X Notes contigo" onClose={() => setModal(null)}>
          <div className="modal-feature-icon">
            <ArrowDownToLine size={26} />
          </div>
          <p className="modal-description">
            Instala X Notes para abrirlo desde tu escritorio o pantalla de inicio.
          </p>
          <ul className="help-list">
            <li>
              <strong>Chrome o Edge</strong>
              <span>
                Abre el menú del navegador y busca “Instalar X Notes” o el icono de instalación en la barra de
                direcciones.
              </span>
            </li>
            <li>
              <strong>iPhone o iPad</strong>
              <span>En Safari, pulsa Compartir → Añadir a pantalla de inicio.</span>
            </li>
            <li>
              <strong>Safari en Mac</strong>
              <span>Usa Archivo → Añadir al Dock, si tu versión lo permite.</span>
            </li>
          </ul>
          <p className="info-note">
            Necesitas una primera carga con conexión y HTTPS (o localhost). Espera al estado “Disponible
            offline”. La instalación depende del navegador; en otros navegadores puedes usar la versión web.
          </p>
          <div className="offline-readiness">
            {pwa.offlineReady ? <ShieldCheck size={17} /> : <WifiOff size={17} />}
            <span>
              {pwa.offlineReady
                ? 'La app está preparada para trabajar sin conexión.'
                : 'El modo offline se prepara en la versión de producción.'}
            </span>
          </div>
        </Modal>
      ) : null}
      {modal === 'help' ? (
        <Modal title="Hecho para tus palabras" onClose={() => setModal(null)}>
          <p className="modal-description">
            X Notes es tu procesador de textos personal, sin cuentas y disponible sin conexión.
          </p>
          <ul className="help-list">
            <li>
              <HardDrive size={20} />
              <span>
                <strong>Guardado local</strong>Los documentos viven en este navegador y dispositivo. No se
                sincronizan automáticamente entre equipos.
              </span>
            </li>
            <li>
              <FileText size={20} />
              <span>
                <strong>Archivos abiertos</strong>Importa DOCX, HTML y TXT. Exporta Word, HTML, TXT o PDF
                desde el diálogo de impresión. DOC y ODT requieren conversión a DOCX.
              </span>
            </li>
            <li>
              <ShieldCheck size={20} />
              <span>
                <strong>Sin conexión</strong>Después de la primera carga completa, puedes abrir, editar y
                exportar sin internet. Las imágenes se guardan dentro del documento.
              </span>
            </li>
            <li>
              <Copy size={20} />
              <span>
                <strong>Copias que viajan contigo</strong>Usa las copias .xnotes para conservar tus documentos
                o pasarlos a otro equipo.
              </span>
            </li>
          </ul>
          <div className="keyboard-shortcuts">
            <span>
              Negrita<kbd>Ctrl B</kbd>
            </span>
            <span>
              Buscar<kbd>Ctrl F</kbd>
            </span>
            <span>
              Abrir archivo<kbd>Ctrl O</kbd>
            </span>
            <span>
              Deshacer<kbd>Ctrl Z</kbd>
            </span>
          </div>
          <p className="info-note">
            La edición usa un lienzo continuo; la paginación final la realiza el navegador al imprimir. Las
            funciones avanzadas y la fidelidad completa de Word o LibreOffice no están incluidas en esta
            versión.
          </p>
          <button
            className="secondary-button full-width"
            onClick={async () => {
              const persisted = await navigator.storage?.persist?.()
              notify(
                persisted
                  ? 'El navegador ha concedido almacenamiento persistente.'
                  : 'El navegador administra la permanencia de los datos. Conserva copias de seguridad.',
              )
            }}
          >
            <CircleHelp size={16} />
            Solicitar almacenamiento persistente
          </button>
          <p className="version-label">X Notes 1.0 · Tu espacio para escribir</p>
        </Modal>
      ) : null}
    </div>
  )
}
