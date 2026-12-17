import { useDeferredValue, useState } from 'react'
import {
  ArrowDownToLine,
  BookOpen,
  ChevronDown,
  FileText,
  FolderOpen,
  HardDrive,
  MoreHorizontal,
  Plus,
  Search,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react'
import { formatDate, noteTitle, textFromHTML, type Note } from '../lib/model'

export type Filter = 'all' | 'starred' | 'trash'
interface Props {
  notes: Note[]
  activeId?: string
  filter: Filter
  open: boolean
  onFilter: (filter: Filter) => void
  onSelect: (id: string) => void
  onNew: () => void
  onImport: () => void
  onInstall: () => void
  onBackup: () => void
  onHelp: () => void
  onClose: () => void
  onStar: (id: string) => void
  onTrash: (id: string) => void
  onRestore: (id: string) => void
  onDelete: (id: string) => void
}
export default function Sidebar(p: Props) {
  const [search, setSearch] = useState('')
  const [menu, setMenu] = useState<string | null>(null)
  const deferredSearch = useDeferredValue(search)
  const visible = p.notes
    .filter((n) =>
      p.filter === 'trash' ? !!n.deletedAt : !n.deletedAt && (p.filter !== 'starred' || n.starred),
    )
    .filter((n) =>
      `${n.title} ${textFromHTML(n.content)}`
        .toLocaleLowerCase()
        .includes(deferredSearch.toLocaleLowerCase()),
    )
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
  return (
    <>
      {p.open ? (
        <button className="sidebar-backdrop" aria-label="Cerrar panel de documentos" onClick={p.onClose} />
      ) : null}
      <aside className={`sidebar ${p.open ? 'sidebar-open' : ''}`} aria-label="Documentos">
        <div className="brand suite-brand">
          <img className="brand-mark suite-brand__icon" src="./x-note.svg" alt="" width="50" height="50" />
          <span className="suite-brand__copy">
            <span className="suite-brand__name">X Note</span>
            <span className="brand-caption suite-brand__caption">TU ESPACIO PARA ESCRIBIR</span>
          </span>
          <button className="icon-button mobile-only" aria-label="Cerrar documentos" onClick={p.onClose}>
            <X size={19} />
          </button>
        </div>
        <button className="new-document" aria-label="Nuevo documento" onClick={p.onNew}>
          <Plus size={19} />
          <span>Nuevo documento</span>
          <span className="shortcut" aria-hidden="true">
            N
          </span>
        </button>
        <div className="sidebar-search">
          <Search size={16} />
          <input
            aria-label="Buscar documentos"
            placeholder="Buscar documentos…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <kbd>⌕</kbd>
        </div>
        <nav className="document-nav" aria-label="Biblioteca">
          <button className={p.filter === 'all' ? 'selected' : ''} onClick={() => p.onFilter('all')}>
            <FolderOpen size={18} />
            <span>Todos los documentos</span>
            <small>{p.notes.filter((n) => !n.deletedAt).length}</small>
          </button>
          <button className={p.filter === 'starred' ? 'selected' : ''} onClick={() => p.onFilter('starred')}>
            <Star size={18} />
            <span>Favoritos</span>
          </button>
          <button className={p.filter === 'trash' ? 'selected' : ''} onClick={() => p.onFilter('trash')}>
            <Trash2 size={18} />
            <span>Papelera</span>
          </button>
        </nav>
        <div className="library-heading">
          <span>
            {p.filter === 'trash' ? 'PAPELERA' : p.filter === 'starred' ? 'FAVORITOS' : 'TUS DOCUMENTOS'}
          </span>
          <ChevronDown size={14} />
        </div>
        <div className="document-list">
          {visible.map((note) => (
            <div className={`document-card ${p.activeId === note.id ? 'active' : ''}`} key={note.id}>
              <button
                className="document-select"
                onClick={() => {
                  p.onSelect(note.id)
                  p.onClose()
                }}
              >
                <span className="document-file-icon">
                  <FileText size={19} />
                </span>
                <span className="document-card-content">
                  <strong>{noteTitle(note.title)}</strong>
                  <span>{textFromHTML(note.content).slice(0, 55) || 'Una página por escribir'}</span>
                  <small>
                    {formatDate(note.updatedAt)}
                    {note.starred ? ' · Favorito' : ''}
                  </small>
                </span>
              </button>
              <button
                className="document-more icon-button"
                aria-label={`Opciones de ${noteTitle(note.title)}`}
                aria-expanded={menu === note.id}
                onClick={() => setMenu(menu === note.id ? null : note.id)}
              >
                <MoreHorizontal size={17} />
              </button>
              {menu === note.id ? (
                <div className="document-menu">
                  {!note.deletedAt ? (
                    <>
                      <button
                        onClick={() => {
                          p.onStar(note.id)
                          setMenu(null)
                        }}
                      >
                        {note.starred ? 'Quitar de favoritos' : 'Añadir a favoritos'}
                      </button>
                      <button
                        onClick={() => {
                          p.onTrash(note.id)
                          setMenu(null)
                        }}
                      >
                        Mover a la papelera
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        onClick={() => {
                          p.onRestore(note.id)
                          setMenu(null)
                        }}
                      >
                        Restaurar documento
                      </button>
                      <button
                        className="danger"
                        onClick={() => {
                          p.onDelete(note.id)
                          setMenu(null)
                        }}
                      >
                        Eliminar definitivamente
                      </button>
                    </>
                  )}
                </div>
              ) : null}
            </div>
          ))}
          {!visible.length ? (
            <p className="empty-list">
              {search
                ? 'No encontramos documentos.'
                : p.filter === 'trash'
                  ? 'La papelera está vacía.'
                  : 'Tus documentos aparecerán aquí.'}
            </p>
          ) : null}
        </div>
        <button className="sidebar-import" onClick={p.onImport}>
          <Upload size={17} />
          <span>Importar documento</span>
        </button>
        <div className="local-card">
          <HardDrive size={18} />
          <div>
            <strong>En este dispositivo</strong>
            <p>Tus palabras se quedan contigo.</p>
          </div>
          <button className="icon-button" onClick={p.onBackup} aria-label="Descargar copia de seguridad">
            <ArrowDownToLine size={17} />
          </button>
        </div>
        <div className="sidebar-bottom">
          <button onClick={p.onInstall}>
            <ArrowDownToLine size={16} />
            Instalar app
          </button>
          <button className="icon-button" aria-label="Ayuda de X Note" onClick={p.onHelp}>
            <BookOpen size={17} />
          </button>
          <span className="avatar" title="Espacio local">
            SX
          </span>
        </div>
        <footer className="pixcomp-credit suite-credit">
          <span>Powered by</span>
          <img src="./pixcomp.svg" alt="Pixcomp" width="80" height="19" />
        </footer>
      </aside>
    </>
  )
}
