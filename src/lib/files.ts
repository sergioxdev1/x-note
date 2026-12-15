import type { JSONContent } from '@tiptap/react'
import { createNote, defaultPage, noteTitle, textFromHTML, type Note, type PageSettings } from './model'
import { escapeHTML, MAX_FILE_SIZE, sanitizeHTML, safeURL } from './sanitize'

export function download(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 30_000)
}
export function filename(title: string) {
  return [...noteTitle(title)]
    .map((c) => (c.charCodeAt(0) < 32 || /[<>:"/\\|?*]/.test(c) ? '-' : c))
    .join('')
    .slice(0, 120)
}
export function backupBlob(notes: Note[]) {
  return new Blob(
    [
      JSON.stringify(
        { format: 'x-notes', version: 1, exportedAt: new Date().toISOString(), documents: notes },
        null,
        2,
      ),
    ],
    { type: 'application/json' },
  )
}
export function exportBackup(notes: Note[]) {
  download(backupBlob(notes), `X Notes - copia ${new Date().toISOString().slice(0, 10)}.xnotes`)
}
export function exportHTML(note: Note) {
  const html = `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>${escapeHTML(noteTitle(note.title))}</title><style>body{max-width:760px;margin:48px auto;padding:24px;font:16px/1.6 Georgia,serif;color:#20252b}img{max-width:100%}table{border-collapse:collapse;width:100%}th,td{border:1px solid #bbb;padding:8px}blockquote{border-left:3px solid #245c49;padding-left:20px}hr{border:0;border-top:1px solid #ccc}</style></head><body>${sanitizeHTML(note.content)}</body></html>`
  download(new Blob([html], { type: 'text/html;charset=utf-8' }), `${filename(note.title)}.html`)
}
export function exportText(note: Note) {
  const dom = new DOMParser().parseFromString(note.content, 'text/html')
  dom.querySelectorAll('p,h1,h2,h3,h4,li,tr').forEach((el) => el.append('\n'))
  download(
    new Blob([dom.body.textContent ?? ''], { type: 'text/plain;charset=utf-8' }),
    `${filename(note.title)}.txt`,
  )
}

function pageSettings(value: unknown): PageSettings {
  if (typeof value !== 'object' || !value) return { ...defaultPage }
  const p = value as Record<string, unknown>
  return {
    size: p.size === 'Letter' ? 'Letter' : 'A4',
    orientation: p.orientation === 'landscape' ? 'landscape' : 'portrait',
    margin: p.margin === 'narrow' || p.margin === 'wide' ? p.margin : 'normal',
  }
}
export function parseBackup(raw: string): Note[] {
  const data: unknown = JSON.parse(raw)
  if (!data || typeof data !== 'object') throw new Error('La copia de seguridad no es válida.')
  const backup = data as Record<string, unknown>
  if (
    backup.format !== 'x-notes' ||
    backup.version !== 1 ||
    !Array.isArray(backup.documents) ||
    backup.documents.length > 1000
  )
    throw new Error('Formato de copia de seguridad no compatible.')
  return backup.documents.map((value: unknown) => {
    if (!value || typeof value !== 'object') throw new Error('Hay un documento no válido en la copia.')
    const n = value as Record<string, unknown>
    if (typeof n.title !== 'string' || typeof n.content !== 'string')
      throw new Error('Hay un documento incompleto en la copia.')
    const note = createNote(n.title.slice(0, 200), sanitizeHTML(n.content))
    // Fresh identifiers prevent an imported backup from replacing current documents.
    return {
      ...note,
      starred: n.starred === true,
      page: pageSettings(n.page),
      deletedAt:
        typeof n.deletedAt === 'string' && Number.isFinite(Date.parse(n.deletedAt)) ? n.deletedAt : null,
    }
  })
}

export async function importFile(file: File): Promise<{ notes: Note[]; warning?: string }> {
  if (file.size > MAX_FILE_SIZE) throw new Error('El archivo supera el límite de 25 MB.')
  const extension = file.name.split('.').pop()?.toLowerCase()
  const title = file.name.replace(/\.[^.]+$/, '').slice(0, 200)
  if (extension === 'xnotes' || extension === 'json') return { notes: parseBackup(await file.text()) }
  if (extension === 'docx') {
    const mammoth = await import('mammoth')
    const result = await mammoth.convertToHtml(
      { arrayBuffer: await file.arrayBuffer() },
      { externalFileAccess: false },
    )
    return {
      notes: [createNote(title, sanitizeHTML(result.value))],
      warning:
        'DOCX importado. Revisa el diseño: las fuentes, los encabezados y la maquetación avanzada pueden cambiar.',
    }
  }
  if (extension === 'html' || extension === 'htm')
    return { notes: [createNote(title, sanitizeHTML(await file.text()))] }
  if (extension === 'txt' || extension === 'md') {
    const content = (await file.text())
      .split(/\r?\n/)
      .map((line) => `<p>${escapeHTML(line)}</p>`)
      .join('')
    return {
      notes: [createNote(title, content)],
      warning: extension === 'md' ? 'Markdown abierto como texto sin formato.' : undefined,
    }
  }
  throw new Error(
    'Abre archivos DOCX, HTML, TXT o copias .xnotes. Convierte los archivos DOC y ODT a DOCX antes de abrirlos.',
  )
}

export async function exportDOCX(note: Note, json: JSONContent) {
  const d = await import('docx')
  type Inline =
    | InstanceType<typeof d.TextRun>
    | InstanceType<typeof d.ExternalHyperlink>
    | InstanceType<typeof d.ImageRun>
  const inline = (nodes: JSONContent[] = []): Inline[] =>
    nodes.flatMap((node): Inline[] => {
      if (node.type === 'hardBreak') return [new d.TextRun({ break: 1 })]
      if (node.type === 'image') {
        const src = String(node.attrs?.src ?? '')
        const match = /^data:image\/(png|jpeg|jpg|gif);base64,(.+)$/i.exec(src)
        if (!match) return [new d.TextRun({ text: `[Imagen: ${node.attrs?.alt || 'imagen'}]` })]
        const bytes = Uint8Array.from(atob(match[2]), (c) => c.charCodeAt(0))
        return [
          new d.ImageRun({
            type:
              match[1] === 'jpg'
                ? 'jpg'
                : match[1] === 'jpeg'
                  ? 'jpg'
                  : (match[1].toLowerCase() as 'png' | 'gif'),
            data: bytes,
            transformation: {
              width: Math.min(Number(node.attrs?.width) || 440, 600),
              height: Math.min(Number(node.attrs?.height) || 300, 700),
            },
          }),
        ]
      }
      if (node.type !== 'text') return inline(node.content)
      const marks = node.marks ?? []
      const style = marks.find((m) => m.type === 'textStyle')?.attrs
      const run = new d.TextRun({
        text: node.text ?? '',
        bold: marks.some((m) => m.type === 'bold'),
        italics: marks.some((m) => m.type === 'italic'),
        underline: marks.some((m) => m.type === 'underline') ? {} : undefined,
        strike: marks.some((m) => m.type === 'strike'),
        subScript: marks.some((m) => m.type === 'subscript'),
        superScript: marks.some((m) => m.type === 'superscript'),
        font: style?.fontFamily || (marks.some((m) => m.type === 'code') ? 'Consolas' : undefined),
        size: style?.fontSize ? parseFloat(style.fontSize) * 1.5 : undefined,
        color: style?.color ? cssColor(style.color) : undefined,
        highlight: marks.some((m) => m.type === 'highlight') ? 'yellow' : undefined,
      })
      const link = marks.find((m) => m.type === 'link')?.attrs?.href
      return link && safeURL(link) ? [new d.ExternalHyperlink({ children: [run], link })] : [run]
    })
  const headingLevels = [
    d.HeadingLevel.HEADING_1,
    d.HeadingLevel.HEADING_2,
    d.HeadingLevel.HEADING_3,
    d.HeadingLevel.HEADING_4,
    d.HeadingLevel.HEADING_5,
    d.HeadingLevel.HEADING_6,
  ]
  let listId = 0
  const blocks = (
    nodes: JSONContent[] = [],
    list?: { kind: 'bullet' | 'ordered'; level: number; instance: number },
  ): (InstanceType<typeof d.Paragraph> | InstanceType<typeof d.Table>)[] =>
    nodes.flatMap((node) => {
      if (node.type === 'table')
        return [
          new d.Table({
            width: { size: 100, type: d.WidthType.PERCENTAGE },
            rows: (node.content ?? []).map(
              (row) =>
                new d.TableRow({
                  tableHeader: row.content?.some((c) => c.type === 'tableHeader'),
                  children: (row.content ?? []).map(
                    (cell) =>
                      new d.TableCell({
                        children: blocks(cell.content),
                        columnSpan: cell.attrs?.colspan || 1,
                        shading: cell.type === 'tableHeader' ? { fill: 'EEF3F0' } : undefined,
                      }),
                  ),
                }),
            ),
          }),
        ]
      if (node.type === 'bulletList' || node.type === 'orderedList' || node.type === 'taskList') {
        const kind = node.type === 'orderedList' ? 'ordered' : 'bullet'
        const instance = ++listId
        return (node.content ?? []).flatMap((item) =>
          blocks(item.content, { kind, level: list ? Math.min(list.level + 1, 8) : 0, instance }),
        )
      }
      if (node.type === 'blockquote' || node.type === 'listItem' || node.type === 'taskItem')
        return blocks(node.content, list)
      if (node.type === 'horizontalRule')
        return [
          new d.Paragraph({ border: { bottom: { color: 'CBD5CF', size: 6, style: d.BorderStyle.SINGLE } } }),
        ]
      const alignment = node.attrs?.textAlign as 'left' | 'center' | 'right' | 'justify' | undefined
      return [
        new d.Paragraph({
          children: node.type === 'image' ? inline([node]) : inline(node.content),
          heading: node.type === 'heading' ? headingLevels[(node.attrs?.level || 1) - 1] : undefined,
          alignment: alignment === 'justify' ? d.AlignmentType.JUSTIFIED : alignment,
          bullet: list?.kind === 'bullet' ? { level: list.level } : undefined,
          numbering:
            list?.kind === 'ordered'
              ? { reference: 'ordered', level: list.level, instance: list.instance }
              : undefined,
          spacing: { after: 160, line: 300 },
        }),
      ]
    })
  const margin = note.page.margin === 'narrow' ? 720 : note.page.margin === 'wide' ? 1800 : 1440
  const document = new d.Document({
    creator: 'X Notes',
    title: noteTitle(note.title),
    description: textFromHTML(note.content).slice(0, 200),
    styles: { default: { document: { run: { font: 'Calibri', size: 24 } } } },
    numbering: {
      config: [
        {
          reference: 'ordered',
          levels: Array.from({ length: 9 }, (_, level) => ({
            level,
            format: d.LevelFormat.DECIMAL,
            text: `%${level + 1}.`,
            alignment: d.AlignmentType.START,
            style: { paragraph: { indent: { left: 720 * (level + 1), hanging: 260 } } },
          })),
        },
      ],
    },
    sections: [
      {
        properties: {
          page: {
            size: {
              width: note.page.size === 'A4' ? 11906 : 12240,
              height: note.page.size === 'A4' ? 16838 : 15840,
              orientation: note.page.orientation,
            },
            margin: { top: margin, bottom: margin, left: margin, right: margin },
          },
        },
        children: blocks(json.content),
      },
    ],
  })
  download(await d.Packer.toBlob(document), `${filename(note.title)}.docx`)
}

function cssColor(value: string) {
  if (/^#[\da-f]{6}$/i.test(value)) return value.slice(1)
  if (/^#[\da-f]{3}$/i.test(value))
    return value
      .slice(1)
      .split('')
      .map((c) => c + c)
      .join('')
  const rgb = value.match(/^rgb\(\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)\s*\)/)
  return rgb
    ? rgb
        .slice(1)
        .map((n) => Math.min(255, Number(n)).toString(16).padStart(2, '0'))
        .join('')
    : undefined
}
