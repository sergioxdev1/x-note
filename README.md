# X Notes

Un procesador de textos personal, instalable y disponible sin conexión. Interfaz en español con cinta de herramientas inspirada en los flujos de Word y LibreOffice, construida con React, TypeScript y Tiptap/ProseMirror.

## Empezar

Recomendado: Node.js 22 LTS actualizado (22.14 o superior) y npm.

```sh
npm ci
npm run dev
```

Para probar la PWA y el funcionamiento offline, usa la compilación de producción:

```sh
npm run build
npm run preview
```

Abre la dirección de localhost que imprime Vite. La versión de desarrollo no registra el service worker.

## Funciones

- Documentos con nombre, búsqueda, favoritos y papelera recuperable.
- Guardado automático en IndexedDB, con indicador de cambios pendientes y errores. La aplicación avisa al intentar cerrar si hay escrituras pendientes o fallidas.
- Bloqueo de escritura entre pestañas cuando el navegador soporta Web Locks, para evitar sobrescrituras accidentales.
- Negrita, cursiva, subrayado, tachado, subíndice, superíndice, fuentes del sistema, tamaño, color y resaltado.
- Títulos y subtítulos, alineación, interlineado, listas, tareas, citas y código.
- Tablas con filas, columnas y unión/división de celdas. Imágenes locales incorporadas en el documento y enlaces.
- Búsqueda y reemplazo literal, esquema de títulos, zoom y modo de concentración.
- Papel A4 o Carta, orientación y márgenes configurables; impresión o PDF mediante el diálogo del navegador.
- Hasta 30 versiones manuales por documento. Al restaurar una versión también se conserva la anterior.
- Importación DOCX, HTML, TXT, Markdown como texto y copias `.xnotes`.
- Exportación DOCX, HTML, TXT y `.xnotes`. Los DOCX conservan los elementos compatibles: encabezados, formato de texto básico, tablas, imágenes PNG/JPG/GIF, listas y configuración de página.
- Copias `.xnotes` de toda la biblioteca, incluida la papelera. Al importar se crean documentos con IDs nuevos; no se sobrescriben los existentes. Las versiones manuales no forman parte de estas copias.

## Instalación y uso offline

1. Publica `dist/` en un alojamiento estático con **HTTPS**, o abre la vista de producción en **localhost**. No funciona como PWA haciendo doble clic en `index.html`.
2. Abre la app una vez con conexión y espera “Disponible offline”. El service worker precarga la aplicación completa, incluidos los módulos de DOCX, imágenes e iconos.
3. En Chrome o Edge usa “Instalar app” o la opción de instalación del navegador. En iOS/iPadOS abre Safari → Compartir → Añadir a pantalla de inicio. En Safari para Mac usa Añadir al Dock cuando esté disponible. La disponibilidad depende del navegador y su versión.
4. Puedes abrir, editar, importar y exportar documentos sin internet. No hay cuentas, API remota, fuentes web, CDN ni servidor de datos obligatorio.

Las actualizaciones disponibles se muestran con un aviso y se aplican al pulsar “Guardar y actualizar”; no se fuerza una recarga durante la edición.

**Los documentos pertenecen a este navegador, perfil, dispositivo y origen web.** No hay sincronización entre equipos. Cambiar el dominio o puerto de instalación cambia el espacio de almacenamiento. Si cambias de origen web, expórtalos primero. Borrar los datos del sitio o usar un perfil privado puede eliminarlos. Descarga copias `.xnotes` periódicas y llévalas al otro equipo mediante Importar. Puedes solicitar almacenamiento persistente desde Ayuda; el navegador decide si lo concede.

## Compatibilidad y alcance

Esta es una primera versión funcional, con una implementación propia sobre bibliotecas abiertas. No contiene código ni recursos extraídos de Microsoft Word.

El lienzo de edición es continuo; el navegador calcula las páginas finales al imprimir. No se implementa todavía paginación WYSIWYG automática, encabezados/pies editables, notas al pie, comentarios, control de cambios, colaboración, ecuaciones, macros ni fidelidad completa a Word/LibreOffice.

Mammoth importa el contenido semántico del DOCX: no reproduce toda su maquetación ni garantiza conservar fuentes, colores, saltos y encabezados/pies. Revisa los documentos importados y exportados. Las listas de tareas se exportan como viñetas, las citas como párrafos y los bloques de código como texto. La exportación DOCX de imágenes usa sus dimensiones guardadas y no conserva todos los efectos visuales. DOC y ODT no se abren directamente: conviértelos a DOCX con Word o LibreOffice. Markdown se abre como texto.

La búsqueda es literal, sin distinguir mayúsculas, dentro de cada tramo de texto de ProseMirror. Una palabra partida entre marcas de formato puede no coincidir como una sola búsqueda. Usa un tramo más corto en ese caso.

El tamaño máximo de un archivo importado es 25 MB; las imágenes locales admiten hasta 5 MB y se normalizan a PNG con un lado máximo de 1600 px para guardarse sin conexión. La copia completa puede superar el límite de importación si contiene muchas imágenes: exporta también documentos individuales.

El HTML importado se limpia con DOMPurify y una lista de estilos permitidos; las imágenes remotas se eliminan para evitar dependencias de red. Los enlaces aceptan HTTP, HTTPS, mailto y tel. Abrir enlaces externos requiere conexión.

## Publicación

```sh
npm ci
npm run build
```

Publica el directorio `dist/` en tu alojamiento estático. La base relativa (`./`) permite servirlo desde la raíz o desde una subruta, por ejemplo GitHub Pages. Asegura que el host entregue los archivos del service worker y del manifiesto y no los sustituya por HTML. Evita cachear `sw.js` indefinidamente en el servidor.

La aplicación se llama **X Notes** independientemente del nombre del repositorio. Si decides renombrar `codeynotes` en GitHub, puedes usar `x-notes` como nombre de repositorio y actualizar `origin`. No hace falta cambiar el código.

El estado anterior a esta sustitución se conserva en la rama `backup/codeynotes-before-x-notes` y en el historial Git. La nueva aplicación elimina Monaco, Supabase, los archivos `.env` versionados y las migraciones anteriores. Esto no borra recursos de Supabase ni modifica credenciales o despliegues externos existentes.

## Verificación

```sh
npm run lint
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

En un PC con Chrome instalado, las pruebas usan Chrome. En CI se usa Chromium. El workflow de GitHub verifica lint, almacenamiento e importación, compilación y flujos de navegador. Las pruebas de navegador cubren recarga offline, exportación DOCX sin red, tablas e imágenes, importación DOCX, copias, versiones, papelera, bloqueo entre pestañas y móvil.

## Estructura

```text
src/components/    Interfaz y edición
src/hooks/         Guardado y ciclo de vida PWA
src/lib/           Modelos, IndexedDB, importación/exportación y limpieza
public/            Iconos de instalación locales
tests/             Pruebas de navegador contra producción
```

Los módulos de DOCX se cargan bajo demanda en la interfaz y se precargan en la caché offline. La app no utiliza telemetría. Las bibliotecas incluidas mantienen sus licencias propias (React y Tiptap MIT, Mammoth BSD-2-Clause, entre otras).
