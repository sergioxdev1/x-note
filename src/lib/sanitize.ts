import DOMPurify from 'dompurify'

export const MAX_FILE_SIZE = 25 * 1024 * 1024
export function safeURL(value: string) {
  return /^(https?:\/\/|mailto:|tel:)/i.test(value)
}

export function sanitizeHTML(html: string): string {
  const clean = DOMPurify.sanitize(html, {
    USE_PROFILES: { html: true },
    ADD_ATTR: ['data-type', 'data-checked'],
    FORBID_TAGS: ['style', 'form', 'iframe', 'video', 'audio', 'object', 'embed'],
    FORBID_ATTR: ['srcset'],
  })
  const doc = new DOMParser().parseFromString(clean, 'text/html')
  doc.querySelectorAll('img').forEach((img) => {
    if (!/^data:image\/(png|jpeg|jpg|gif|webp);base64,/i.test(img.getAttribute('src') ?? '')) img.remove()
  })
  doc.querySelectorAll('a').forEach((link) => {
    if (!safeURL(link.getAttribute('href') ?? '')) link.removeAttribute('href')
    link.setAttribute('rel', 'noopener noreferrer')
  })
  // Keep text formatting; discard CSS that could load a remote resource or cover the app.
  const allowedStyles = new Set([
    'color',
    'background-color',
    'font-family',
    'font-size',
    'text-align',
    'line-height',
  ])
  doc.querySelectorAll<HTMLElement>('[style]').forEach((el) => {
    const kept = Array.from({ length: el.style.length }, (_, index) => el.style.item(index))
      .filter((key) => allowedStyles.has(key))
      .map((key) => [key, el.style.getPropertyValue(key)])
    el.removeAttribute('style')
    for (const [key, value] of kept)
      if (!/url\s*\(|expression\s*\(|[<>]/i.test(value)) el.style.setProperty(key, value)
  })
  return doc.body.innerHTML
}

export function escapeHTML(text: string) {
  return text.replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!,
  )
}
