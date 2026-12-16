import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const assets = new URL('../public/', import.meta.url)
const mark = await readFile(new URL('x-note.svg', assets))

// Keep the outer points of the X inside the maskable icon's 80% safe circle.
for (const [name, size, margin] of [
  ['192', 192, 0],
  ['512', 512, 0],
  ['apple', 180, 12],
  ['maskable', 512, 86],
]) {
  const icon = sharp(mark, { density: 144 }).resize(size - 2 * margin)
  if (margin) {
    const background = '#f5f6ff'
    icon.flatten({ background }).extend({ top: margin, bottom: margin, left: margin, right: margin, background })
  }
  await icon.png().toFile(fileURLToPath(new URL(`x-note-${name}.png`, assets)))
}
