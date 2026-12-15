import { useEditorState, type Editor } from '@tiptap/react'
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  Bold,
  CheckSquare,
  Code,
  Columns2,
  Eraser,
  FilePlus2,
  Highlighter,
  ImagePlus,
  Italic,
  Link,
  List,
  ListOrdered,
  Minus,
  PanelLeftClose,
  PanelRight,
  Printer,
  Quote,
  Redo2,
  Search,
  Strikethrough,
  Subscript,
  Superscript,
  Table2,
  Underline,
  Undo2,
  Upload,
  WrapText,
  type LucideIcon,
} from 'lucide-react'
import type { Note, PageSettings } from '../lib/model'

export type Tab = 'Archivo' | 'Inicio' | 'Insertar' | 'Diseño' | 'Vista'
interface ButtonProps {
  icon: LucideIcon
  label: string
  onClick: () => void
  active?: boolean
  disabled?: boolean
  large?: boolean
}
export function ToolButton({ icon: Icon, label, onClick, active, disabled, large }: ButtonProps) {
  return (
    <button
      type="button"
      className={`${large ? 'tool-large' : 'tool-button'} ${active ? 'is-active' : ''}`}
      title={label}
      aria-label={label}
      aria-pressed={active === undefined ? undefined : active}
      disabled={disabled}
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
    >
      <Icon size={large ? 23 : 17} />
      {large ? <span>{label}</span> : null}
    </button>
  )
}
export default function Ribbon({
  editor: e,
  tab,
  note,
  onPage,
  onNew,
  onImport,
  onFind,
  onLink,
  onTable,
  onImage,
  onOutline,
  onFocus,
  focusMode,
  outline,
  onZoom,
}: {
  editor: Editor
  tab: Tab
  note: Note
  onPage: (page: PageSettings) => void
  onNew: () => void
  onImport: () => void
  onFind: () => void
  onLink: () => void
  onTable: () => void
  onImage: () => void
  onOutline: () => void
  onFocus: () => void
  focusMode: boolean
  outline: boolean
  onZoom: (value: number) => void
}) {
  const state = useEditorState({
    editor: e,
    selector: ({ editor }) => ({
      bold: editor.isActive('bold'),
      italic: editor.isActive('italic'),
      underline: editor.isActive('underline'),
      strike: editor.isActive('strike'),
      highlight: editor.isActive('highlight'),
      bullet: editor.isActive('bulletList'),
      ordered: editor.isActive('orderedList'),
      task: editor.isActive('taskList'),
      left: editor.isActive({ textAlign: 'left' }),
      center: editor.isActive({ textAlign: 'center' }),
      right: editor.isActive({ textAlign: 'right' }),
      justify: editor.isActive({ textAlign: 'justify' }),
      heading: editor.getAttributes('heading').level || 0,
      font: editor.getAttributes('textStyle').fontFamily || 'Arial',
      size: editor.getAttributes('textStyle').fontSize || '16px',
      color: editor.getAttributes('textStyle').color || '#242a30',
      undo: editor.can().undo(),
      redo: editor.can().redo(),
      table: editor.isActive('table'),
    }),
  })
  if (tab === 'Archivo')
    return (
      <div className="ribbon">
        <div className="tool-group">
          <div className="tool-row">
            <ToolButton icon={FilePlus2} label="Nuevo" large onClick={onNew} />
            <ToolButton icon={Upload} label="Abrir archivo" large onClick={onImport} />
            <ToolButton icon={Printer} label="Imprimir / PDF" large onClick={() => window.print()} />
          </div>
          <span className="group-label">Documento</span>
        </div>
        <div className="ribbon-hint">
          <strong>Tu documento, siempre contigo.</strong>
          <span>Los cambios se guardan automáticamente en este navegador.</span>
          <span>Descarga una copia desde Exportar para llevarlo a otro dispositivo.</span>
        </div>
      </div>
    )
  if (tab === 'Diseño')
    return (
      <div className="ribbon">
        <div className="tool-group">
          <div className="tool-row labeled-selects">
            <label>
              Tamaño
              <select
                aria-label="Tamaño de página"
                value={note.page.size}
                onChange={(v) => onPage({ ...note.page, size: v.target.value as PageSettings['size'] })}
              >
                <option>A4</option>
                <option>Letter</option>
              </select>
            </label>
            <label>
              Orientación
              <select
                aria-label="Orientación"
                value={note.page.orientation}
                onChange={(v) =>
                  onPage({ ...note.page, orientation: v.target.value as PageSettings['orientation'] })
                }
              >
                <option value="portrait">Vertical</option>
                <option value="landscape">Horizontal</option>
              </select>
            </label>
            <label>
              Márgenes
              <select
                aria-label="Márgenes"
                value={note.page.margin}
                onChange={(v) => onPage({ ...note.page, margin: v.target.value as PageSettings['margin'] })}
              >
                <option value="normal">Normales · 2,54 cm</option>
                <option value="narrow">Estrechos · 1,27 cm</option>
                <option value="wide">Amplios · 3,17 cm</option>
              </select>
            </label>
          </div>
          <span className="group-label">Configuración de página</span>
        </div>
        <div className="ribbon-hint">
          <strong>Una página a tu medida.</strong>
          <span>El tamaño y los márgenes también se aplican a Word y a la impresión.</span>
        </div>
      </div>
    )
  if (tab === 'Vista')
    return (
      <div className="ribbon">
        <div className="tool-group">
          <div className="tool-row">
            <ToolButton icon={PanelRight} label="Esquema" large active={outline} onClick={onOutline} />
            <ToolButton
              icon={PanelLeftClose}
              label="Concentración"
              large
              active={focusMode}
              onClick={onFocus}
            />
            <ToolButton icon={Search} label="Buscar" large onClick={onFind} />
          </div>
          <span className="group-label">Espacio de trabajo</span>
        </div>
        <div className="tool-group">
          <div className="tool-row">
            <button className="text-button" onClick={() => onZoom(75)}>
              75 %
            </button>
            <button className="text-button" onClick={() => onZoom(100)}>
              100 %
            </button>
            <button className="text-button" onClick={() => onZoom(125)}>
              125 %
            </button>
          </div>
          <span className="group-label">Zoom</span>
        </div>
      </div>
    )
  if (tab === 'Insertar')
    return (
      <div className="ribbon">
        <div className="tool-group">
          <div className="tool-row">
            <ToolButton icon={Table2} label="Tabla" large onClick={onTable} />
            <ToolButton icon={ImagePlus} label="Imagen" large onClick={onImage} />
            <ToolButton icon={Link} label="Enlace" large onClick={onLink} />
          </div>
          <span className="group-label">Insertar</span>
        </div>
        <div className="tool-group">
          <div className="tool-row">
            <ToolButton
              icon={Quote}
              label="Cita"
              large
              active={e.isActive('blockquote')}
              onClick={() => {
                e.chain().focus().toggleBlockquote().run()
              }}
            />
            <ToolButton
              icon={Minus}
              label="Separador"
              large
              onClick={() => {
                e.chain().focus().setHorizontalRule().run()
              }}
            />
            <ToolButton
              icon={CheckSquare}
              label="Tareas"
              large
              active={state.task}
              onClick={() => {
                e.chain().focus().toggleTaskList().run()
              }}
            />
            <ToolButton
              icon={Code}
              label="Código"
              large
              onClick={() => {
                e.chain().focus().toggleCodeBlock().run()
              }}
            />
          </div>
          <span className="group-label">Bloques</span>
        </div>
        {state.table ? (
          <div className="tool-group">
            <div className="tool-row table-actions">
              <button onClick={() => e.chain().focus().addRowAfter().run()}>Añadir fila</button>
              <button onClick={() => e.chain().focus().addColumnAfter().run()}>Añadir columna</button>
              <button onClick={() => e.chain().focus().deleteRow().run()}>Quitar fila</button>
              <button onClick={() => e.chain().focus().deleteColumn().run()}>Quitar columna</button>
              <button onClick={() => e.chain().focus().mergeOrSplit().run()}>Unir / dividir</button>
              <button className="danger" onClick={() => e.chain().focus().deleteTable().run()}>
                Eliminar tabla
              </button>
            </div>
            <span className="group-label">Editar tabla</span>
          </div>
        ) : null}
      </div>
    )
  return (
    <div className="ribbon">
      <div className="tool-group history-group">
        <div className="tool-row">
          <ToolButton
            icon={Undo2}
            label="Deshacer (Ctrl+Z)"
            disabled={!state.undo}
            onClick={() => {
              e.chain().focus().undo().run()
            }}
          />
          <ToolButton
            icon={Redo2}
            label="Rehacer (Ctrl+Y)"
            disabled={!state.redo}
            onClick={() => {
              e.chain().focus().redo().run()
            }}
          />
        </div>
        <span className="group-label">Historial</span>
      </div>
      <div className="tool-group font-group">
        <div className="tool-row">
          <select
            className="font-select"
            aria-label="Fuente"
            value={state.font}
            onChange={(v) => e.chain().focus().setFontFamily(v.target.value).run()}
          >
            {['Arial', 'Calibri', 'Georgia', 'Times New Roman', 'Verdana', 'Courier New'].map((font) => (
              <option key={font}>{font}</option>
            ))}
          </select>
          <select
            className="size-select"
            aria-label="Tamaño de fuente"
            value={state.size}
            onChange={(v) => e.chain().focus().setFontSize(v.target.value).run()}
          >
            {[10, 12, 14, 16, 18, 20, 24, 28, 32, 40, 48, 64].map((size) => (
              <option key={size} value={`${size}px`}>
                {Math.round(size * 0.75)}
              </option>
            ))}
          </select>
        </div>
        <div className="tool-row">
          <ToolButton
            icon={Bold}
            label="Negrita (Ctrl+B)"
            active={state.bold}
            onClick={() => {
              e.chain().focus().toggleBold().run()
            }}
          />
          <ToolButton
            icon={Italic}
            label="Cursiva (Ctrl+I)"
            active={state.italic}
            onClick={() => {
              e.chain().focus().toggleItalic().run()
            }}
          />
          <ToolButton
            icon={Underline}
            label="Subrayado (Ctrl+U)"
            active={state.underline}
            onClick={() => {
              e.chain().focus().toggleUnderline().run()
            }}
          />
          <ToolButton
            icon={Strikethrough}
            label="Tachado"
            active={state.strike}
            onClick={() => {
              e.chain().focus().toggleStrike().run()
            }}
          />
          <span className="tool-divider" />
          <ToolButton
            icon={Highlighter}
            label="Resaltar"
            active={state.highlight}
            onClick={() => {
              e.chain().focus().toggleHighlight({ color: '#fff1a8' }).run()
            }}
          />
          <label className="color-picker" title="Color de texto">
            <span>A</span>
            <input
              type="color"
              aria-label="Color de texto"
              value={/^#[\da-f]{6}$/i.test(state.color) ? state.color : '#242a30'}
              onChange={(v) => e.chain().focus().setColor(v.target.value).run()}
            />
          </label>
          <ToolButton
            icon={Eraser}
            label="Borrar formato"
            onClick={() => {
              e.chain().focus().unsetAllMarks().clearNodes().run()
            }}
          />
        </div>
        <span className="group-label">Fuente</span>
      </div>
      <div className="tool-group">
        <div className="tool-row">
          <ToolButton
            icon={List}
            label="Lista con viñetas"
            active={state.bullet}
            onClick={() => {
              e.chain().focus().toggleBulletList().run()
            }}
          />
          <ToolButton
            icon={ListOrdered}
            label="Lista numerada"
            active={state.ordered}
            onClick={() => {
              e.chain().focus().toggleOrderedList().run()
            }}
          />
          <ToolButton
            icon={CheckSquare}
            label="Lista de tareas"
            active={state.task}
            onClick={() => {
              e.chain().focus().toggleTaskList().run()
            }}
          />
          <select
            aria-label="Interlineado"
            className="line-height-select"
            defaultValue="1.65"
            onChange={(v) => e.chain().focus().setLineHeight(v.target.value).run()}
          >
            <option value="1">1,0</option>
            <option value="1.15">1,15</option>
            <option value="1.5">1,5</option>
            <option value="1.65">1,65</option>
            <option value="2">2,0</option>
          </select>
          <WrapText size={15} />
        </div>
        <div className="tool-row">
          {(
            [
              { icon: AlignLeft, key: 'left', name: 'Alinear a la izquierda' },
              { icon: AlignCenter, key: 'center', name: 'Centrar' },
              { icon: AlignRight, key: 'right', name: 'Alinear a la derecha' },
              { icon: AlignJustify, key: 'justify', name: 'Justificar' },
            ] as const
          ).map((a) => (
            <ToolButton
              key={a.key}
              icon={a.icon}
              label={a.name}
              active={state[a.key]}
              onClick={() => {
                e.chain().focus().setTextAlign(a.key).run()
              }}
            />
          ))}
          <ToolButton
            icon={Subscript}
            label="Subíndice"
            onClick={() => {
              e.chain().focus().toggleSubscript().run()
            }}
          />
          <ToolButton
            icon={Superscript}
            label="Superíndice"
            onClick={() => {
              e.chain().focus().toggleSuperscript().run()
            }}
          />
        </div>
        <span className="group-label">Párrafo</span>
      </div>
      <div className="tool-group styles-group">
        <div className="style-options">
          {[
            { level: 0, label: 'Normal', preview: 'Aa' },
            { level: 1, label: 'Título', preview: 'Aa' },
            { level: 2, label: 'Subtítulo', preview: 'Aa' },
          ].map((style) => (
            <button
              key={style.level}
              aria-label={`Estilo ${style.label}`}
              className={`style-option style-${style.level} ${state.heading === style.level ? 'is-active' : ''}`}
              onMouseDown={(v) => v.preventDefault()}
              onClick={() =>
                style.level
                  ? e
                      .chain()
                      .focus()
                      .setHeading({ level: style.level as 1 | 2 })
                      .run()
                  : e.chain().focus().setParagraph().run()
              }
            >
              <strong>{style.preview}</strong>
              <span>{style.label}</span>
            </button>
          ))}
        </div>
        <span className="group-label">Estilos</span>
      </div>
      <div className="tool-group search-group">
        <div className="tool-row">
          <ToolButton icon={Search} label="Buscar" large onClick={onFind} />
        </div>
        <span className="group-label">Edición</span>
      </div>
      <Columns2 className="ribbon-end-decoration" size={16} />
    </div>
  )
}
