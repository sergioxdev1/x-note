export type PageSettings = {
  size: 'A4' | 'Letter'
  orientation: 'portrait' | 'landscape'
  margin: 'normal' | 'narrow' | 'wide'
}
export interface Note {
  id: string
  title: string
  content: string
  createdAt: string
  updatedAt: string
  starred: boolean
  deletedAt: string | null
  page: PageSettings
}
export interface Revision {
  id: string
  noteId: string
  title: string
  content: string
  page: PageSettings
  createdAt: string
}
export const defaultPage: PageSettings = { size: 'A4', orientation: 'portrait', margin: 'normal' }
export const welcome = `<h1>Un espacio para tus ideas</h1><p>Cada gran idea empieza con unas pocas palabras. Este es tu espacio para darles forma.</p><h2>Escribe a tu manera</h2><p>Un borrador, una historia, tu próximo proyecto. En <strong>X Notes</strong>, lo importante es lo que tienes que contar. El resto lo ponemos nosotros.</p><blockquote><p>La inspiración existe, pero tiene que encontrarte trabajando.</p></blockquote><h2>Todo empieza aquí</h2><ul><li><p>Dale un nombre a tu documento en la parte superior.</p></li><li><p>Explora los estilos, las tablas y las imágenes de la cinta de herramientas.</p></li><li><p>Tus cambios se guardan en este navegador, incluso sin conexión.</p></li></ul><p>Cuando esté listo, descarga una copia o compártelo como archivo Word.</p><p><em>La página es tuya. Hazla tuya.</em></p>`
export const templates = [
  { id: 'blank', name: 'Documento en blanco', detail: 'Empieza con una página nueva', content: '<p></p>' },
  {
    id: 'meeting',
    name: 'Notas de reunión',
    detail: 'Decisiones y próximos pasos',
    content:
      '<h1>Notas de reunión</h1><p><strong>Fecha:</strong> </p><p><strong>Participantes:</strong> </p><h2>Agenda</h2><ul><li><p>Tema principal</p></li></ul><h2>Notas</h2><p></p><h2>Decisiones</h2><p></p><h2>Próximos pasos</h2><ul data-type="taskList"><li data-type="taskItem" data-checked="false"><label><input type="checkbox"><span></span></label><div><p>Acción y responsable</p></div></li></ul>',
  },
  {
    id: 'report',
    name: 'Informe de proyecto',
    detail: 'Una estructura para tus avances',
    content:
      '<h1>Informe de proyecto</h1><p><em>Nombre del proyecto · Fecha</em></p><h2>Resumen</h2><p>Describe el objetivo y los resultados principales.</p><h2>Contexto</h2><p>¿Qué problema estamos resolviendo?</p><h2>Resultados</h2><p>Presenta tus hallazgos.</p><h2>Próximos pasos</h2><ol><li><p>Define la siguiente acción.</p></li></ol>',
  },
  {
    id: 'letter',
    name: 'Carta',
    detail: 'Palabras con intención',
    content:
      '<p>Ciudad, fecha</p><p></p><p><strong>Nombre del destinatario</strong></p><p>Organización</p><p></p><p>Estimado/a:</p><p>Escribe aquí tu mensaje.</p><p></p><p>Atentamente,</p><p>Tu nombre</p>',
  },
] as const

export function createNote(title = 'Documento sin título', content = '<p></p>'): Note {
  const now = new Date().toISOString()
  return {
    id: crypto.randomUUID(),
    title,
    content,
    createdAt: now,
    updatedAt: now,
    starred: false,
    deletedAt: null,
    page: { ...defaultPage },
  }
}

export function textFromHTML(html: string): string {
  const doc = new DOMParser().parseFromString(html, 'text/html')
  doc.querySelectorAll('p,h1,h2,h3,h4,h5,h6,li,br,tr').forEach((el) => el.append(' '))
  return (doc.body.textContent ?? '').replace(/\s+/g, ' ').trim()
}
export function wordCount(text: string) {
  return text.trim() ? text.trim().split(/\s+/u).length : 0
}
export function noteTitle(title: string) {
  return title.trim() || 'Documento sin título'
}
export function formatDate(value: string) {
  return new Intl.DateTimeFormat('es', { day: 'numeric', month: 'short' }).format(new Date(value))
}
