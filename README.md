# X Note

[Version en Espanol](#version-en-espanol)

<p align="center">
  <img src="docs/images/x-note.png" alt="X Note" width="264">
</p>

X Note is a word processor you can install and use offline. Its Spanish interface features a ribbon inspired by Word and LibreOffice. It’s built with React, TypeScript, and Tiptap/ProseMirror.

Try the app: [x-note.pixcomp.com](https://x-note.pixcomp.com/).

## Getting started

Recommended: an up-to-date Node.js 22 LTS release (22.14 or later) and npm.

```sh
git clone https://github.com/sergioxdev1/x-note.git
cd x-note
npm ci
npm run dev
```

To test the PWA and offline functionality, use the production build:

```sh
npm run build
npm run preview
```

Open the localhost address printed by Vite. The development version does not register the service worker.

## Features

- Named documents, search, favorites, and a recoverable trash bin.
- Automatic saving to IndexedDB, with indicators for pending changes and saving errors. The app warns before closing when writes are pending or have failed.
- Cross-tab editing protection when the browser supports Web Locks, helping prevent accidental overwrites.
- Bold, italic, underline, strikethrough, subscript, superscript, system fonts, font size, text color, and highlighting.
- Headings and subheadings, alignment, line spacing, lists, tasks, block quotes, and code.
- Tables with rows, columns, and merged/split cells. Embedded local images and links.
- Literal find and replace, a heading outline, zoom, and focus mode.
- A4 or Letter paper, configurable orientation and margins, and printing or PDF through the browser's print dialog.
- Up to 30 manually saved versions per document. Restoring a version also preserves the previous one.
- Import DOCX, HTML, TXT, Markdown as plain text, and `.xnotes` backups.
- Export DOCX, HTML, TXT, and `.xnotes`. DOCX exports preserve supported elements: headings, basic text formatting, tables, PNG/JPG/GIF images, lists, and page settings.
- Back up the entire library, including the trash bin, to `.xnotes` files. Imports create documents with new IDs and do not overwrite existing documents. Manually saved versions are not included in these backups.

## Installation and offline use

1. Publish `dist/` to a static host with **HTTPS**, or open the production preview on **localhost**. Double-clicking `index.html` does not run the app as a PWA.
2. Open the app once while connected and wait for “Disponible offline” (available offline). The service worker precaches the complete app, including DOCX modules, images, and icons.
3. In Chrome or Edge, use “Instalar app” or the browser's installation option. On iOS/iPadOS, open Safari → Share → Add to Home Screen. In Safari for Mac, use Add to Dock when available. Installation support depends on the browser and its version.
4. Open, edit, import, and export documents without an internet connection. No account, remote API, web fonts, CDN, or data server is required.

Available updates appear in a notification and are applied when you select “Guardar y actualizar” (save and update). The app does not force a reload while you are editing.

**Documents belong to this browser, profile, device, and web origin.** There is no cross-device synchronization. Changing the installation domain or port changes the storage space. Export your documents before changing web origins. Clearing site data or using a private profile may delete them. Download `.xnotes` backups regularly and use Import to move them to another device. You can request persistent storage from Help; the browser decides whether to grant it.

## Compatibility and scope

This is an initial working version, independently implemented using open-source libraries. It contains no code or assets extracted from Microsoft Word.

The editing canvas is continuous; the browser calculates the final pages when printing. Automatic WYSIWYG pagination, editable headers/footers, footnotes, comments, tracked changes, collaboration, equations, macros, and full Word/LibreOffice fidelity are not implemented yet.

Mammoth imports the semantic content of DOCX files. It does not reproduce their full layout or guarantee preservation of fonts, colors, breaks, or headers/footers. Review imported and exported documents. Task lists export as bullet lists, block quotes as paragraphs, and code blocks as text. DOCX image exports use their saved dimensions and do not preserve every visual effect. DOC and ODT files cannot be opened directly: convert them to DOCX with Word or LibreOffice first. Markdown opens as plain text.

Search is literal and case-insensitive within each ProseMirror text run. A word split across formatting marks may not match as a single search term. Use a shorter text segment in that case.

The maximum imported file size is 25 MB. Local images can be up to 5 MB and are normalized to PNG with a maximum side length of 1600 px for offline storage. A complete backup may exceed the import limit if it contains many images; export individual documents as well.

Imported HTML is sanitized with DOMPurify and an allowlist of styles. Remote images are removed to avoid network dependencies. Links support HTTP, HTTPS, mailto, and tel. Opening external links requires a connection.

## Deployment

```sh
npm ci
npm run build
```

Publish the `dist/` directory to your static host. The relative base (`./`) supports serving the app from a domain root or subpath, such as GitHub Pages. Make sure the host serves the service worker and manifest files without replacing them with HTML. Avoid caching `sw.js` indefinitely on the server.

For DreamHost, upload the **contents** of `dist/`, including the hidden `.htaccess` file, to the subdomain's web directory. The included Apache configuration sets the manifest content type and revalidates the entry point, service worker, and manifest while allowing long-term caching of assets with content hashes. No Node.js server is required on the host.

The repository is [sergioxdev1/x-note](https://github.com/sergioxdev1/x-note). The application name is **X Note**.

The previous code editor is preserved in the [`backup/codeynotes-before-x-notes`](https://github.com/sergioxdev1/x-note/tree/backup/codeynotes-before-x-notes) branch and Git history. The new app removes Monaco, Supabase, tracked `.env` files, and the previous migrations. This does not delete Supabase resources or modify existing credentials or external deployments.

## Verification

```sh
npm run lint
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

On a PC with Chrome installed, the tests use Chrome. CI uses Chromium. The GitHub workflow checks linting, storage and import behavior, the build, and browser flows. Browser tests cover offline reloads, DOCX export without a network connection, tables and images, DOCX import, backups, versions, the trash bin, cross-tab editing protection, and mobile layouts.

## Project structure

```text
src/components/    Interface and editing
src/hooks/         Persistence and PWA lifecycle
src/lib/           Models, IndexedDB, import/export, and sanitization
public/            Local installation icons
tests/             Browser tests against the production build
```

DOCX modules load on demand in the interface and are precached for offline use. The app does not use telemetry. Included libraries retain their own licenses, including React and Tiptap (MIT) and Mammoth (BSD-2-Clause).

## License and paid services

X Note's original source code is licensed under the [Mozilla Public License 2.0 (MPL-2.0)](LICENSE). The [official web app](https://x-note.pixcomp.com/) is free to use, including for businesses. If you distribute a modified version, the MPL requires you to make the source of the covered files available under the MPL. It does not require you to open unrelated files merely because they ship alongside X Note. See [licensing and distribution notes](NOTICE.md).

Pixcomp can provide **customization, implementation and rollout, training, and technical support** for a fee. These services are optional and separate from the software license. [Contact Pixcomp](https://pixcomp.com/contacto/) to discuss a project, or see [how to contribute](CONTRIBUTING.md).

## Pixcomp Open Suite

X Note, [X Demo](https://github.com/sergioxdev1/x-demo) and [X Grid](https://github.com/sergioxdev1/x-grid) are part of Pixcomp Open Suite, a project to make free, open-source apps available to everyone.
<p align="center">
  <img src="docs/images/pixcomp-open-suite.png" alt="Pixcomp Open Suite" width="360">
</p>

---

<a id="version-en-espanol"></a>

## Versión en español

[English version](#x-note)

<p align="center">
  <img src="docs/images/x-note.png" alt="X Note" width="264">
</p>

X Note es un procesador de textos que puedes instalar y usar sin conexión. Su interfaz en español incluye una cinta de herramientas inspirada en Word y LibreOffice. Está desarrollado con React, TypeScript y Tiptap/ProseMirror.

Prueba la app: [x-note.pixcomp.com](https://x-note.pixcomp.com/).

### Empezar

Recomendado: Node.js 22 LTS actualizado (22.14 o superior) y npm.

```sh
git clone https://github.com/sergioxdev1/x-note.git
cd x-note
npm ci
npm run dev
```

Para probar la PWA y el funcionamiento offline, usa la compilación de producción:

```sh
npm run build
npm run preview
```

Abre la dirección de localhost que imprime Vite. La versión de desarrollo no registra el service worker.

### Funciones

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

### Instalación y uso offline

1. Publica `dist/` en un alojamiento estático con **HTTPS**, o abre la vista de producción en **localhost**. No funciona como PWA haciendo doble clic en `index.html`.
2. Abre la app una vez con conexión y espera “Disponible offline”. El service worker precarga la aplicación completa, incluidos los módulos de DOCX, imágenes e iconos.
3. En Chrome o Edge usa “Instalar app” o la opción de instalación del navegador. En iOS/iPadOS abre Safari → Compartir → Añadir a pantalla de inicio. En Safari para Mac usa Añadir al Dock cuando esté disponible. La disponibilidad depende del navegador y su versión.
4. Puedes abrir, editar, importar y exportar documentos sin internet. No hay cuentas, API remota, fuentes web, CDN ni servidor de datos obligatorio.

Las actualizaciones disponibles se muestran con un aviso y se aplican al pulsar “Guardar y actualizar”; no se fuerza una recarga durante la edición.

**Los documentos pertenecen a este navegador, perfil, dispositivo y origen web.** No hay sincronización entre equipos. Cambiar el dominio o puerto de instalación cambia el espacio de almacenamiento. Si cambias de origen web, expórtalos primero. Borrar los datos del sitio o usar un perfil privado puede eliminarlos. Descarga copias `.xnotes` periódicas y llévalas al otro equipo mediante Importar. Puedes solicitar almacenamiento persistente desde Ayuda; el navegador decide si lo concede.

### Compatibilidad y alcance

Esta es una primera versión funcional, con una implementación propia sobre bibliotecas abiertas. No contiene código ni recursos extraídos de Microsoft Word.

El lienzo de edición es continuo; el navegador calcula las páginas finales al imprimir. No se implementa todavía paginación WYSIWYG automática, encabezados/pies editables, notas al pie, comentarios, control de cambios, colaboración, ecuaciones, macros ni fidelidad completa a Word/LibreOffice.

Mammoth importa el contenido semántico del DOCX: no reproduce toda su maquetación ni garantiza conservar fuentes, colores, saltos y encabezados/pies. Revisa los documentos importados y exportados. Las listas de tareas se exportan como viñetas, las citas como párrafos y los bloques de código como texto. La exportación DOCX de imágenes usa sus dimensiones guardadas y no conserva todos los efectos visuales. DOC y ODT no se abren directamente: conviértelos a DOCX con Word o LibreOffice. Markdown se abre como texto.

La búsqueda es literal, sin distinguir mayúsculas, dentro de cada tramo de texto de ProseMirror. Una palabra partida entre marcas de formato puede no coincidir como una sola búsqueda. Usa un tramo más corto en ese caso.

El tamaño máximo de un archivo importado es 25 MB; las imágenes locales admiten hasta 5 MB y se normalizan a PNG con un lado máximo de 1600 px para guardarse sin conexión. La copia completa puede superar el límite de importación si contiene muchas imágenes: exporta también documentos individuales.

El HTML importado se limpia con DOMPurify y una lista de estilos permitidos; las imágenes remotas se eliminan para evitar dependencias de red. Los enlaces aceptan HTTP, HTTPS, mailto y tel. Abrir enlaces externos requiere conexión.

### Publicación

```sh
npm ci
npm run build
```

Publica el directorio `dist/` en tu alojamiento estático. La base relativa (`./`) permite servirlo desde la raíz o desde una subruta, por ejemplo GitHub Pages. Asegura que el host entregue los archivos del service worker y del manifiesto y no los sustituya por HTML. Evita cachear `sw.js` indefinidamente en el servidor.

En DreamHost, sube el **contenido** de `dist/`, incluido el archivo oculto `.htaccess`, al directorio web del subdominio. La configuración de Apache incluida define el tipo de contenido del manifiesto y revalida la página de entrada, el service worker y el manifiesto, mientras permite conservar en caché los archivos con nombres basados en su contenido. El alojamiento no necesita ejecutar un servidor Node.js.

El repositorio es [sergioxdev1/x-note](https://github.com/sergioxdev1/x-note). La aplicación se llama **X Note**.

El editor de código anterior se conserva en la rama [`backup/codeynotes-before-x-notes`](https://github.com/sergioxdev1/x-note/tree/backup/codeynotes-before-x-notes) y en el historial Git. La nueva aplicación elimina Monaco, Supabase, los archivos `.env` versionados y las migraciones anteriores. Esto no borra recursos de Supabase ni modifica credenciales o despliegues externos existentes.

### Verificación

```sh
npm run lint
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

En un PC con Chrome instalado, las pruebas usan Chrome. En CI se usa Chromium. El workflow de GitHub verifica lint, almacenamiento e importación, compilación y flujos de navegador. Las pruebas de navegador cubren recarga offline, exportación DOCX sin red, tablas e imágenes, importación DOCX, copias, versiones, papelera, bloqueo entre pestañas y móvil.

### Estructura

```text
src/components/    Interfaz y edición
src/hooks/         Guardado y ciclo de vida PWA
src/lib/           Modelos, IndexedDB, importación/exportación y limpieza
public/            Iconos de instalación locales
tests/             Pruebas de navegador contra producción
```

Los módulos de DOCX se cargan bajo demanda en la interfaz y se precargan en la caché offline. La app no utiliza telemetría. Las bibliotecas incluidas mantienen sus licencias propias (React y Tiptap MIT, Mammoth BSD-2-Clause, entre otras).

### Licencia y servicios de pago

El código fuente original de X Note se publica bajo la [Mozilla Public License 2.0 (MPL-2.0)](LICENSE). La [app web oficial](https://x-note.pixcomp.com/) se puede usar sin costo, también en empresas. Si distribuyes una versión modificada, la MPL exige poner a disposición el código fuente de los archivos que cubre bajo esa misma licencia. No te obliga a abrir archivos independientes solo por distribuirlos junto con X Note. Consulta las [notas de licencia y distribución](NOTICE.md).

Pixcomp puede cobrar por **adaptación a medida, implementación y puesta en marcha, capacitación y soporte técnico**. Estos servicios son opcionales y se contratan aparte: no necesitas pagarlos para usar X Note. [Contacta a Pixcomp](https://pixcomp.com/contacto/) para platicar sobre tu proyecto o consulta la [guía para colaborar](CONTRIBUTING.md).

### Pixcomp Open Suite

X Note, [X Demo](https://github.com/sergioxdev1/x-demo) y [X Grid](https://github.com/sergioxdev1/x-grid) forma parte de **Pixcomp Open Suite**, un proyecto más amplio que busca ofrecer aplicaciones gratuitas y de código abierto a todas las personas.

<p align="center">
  <img src="docs/images/pixcomp-open-suite.png" alt="Pixcomp Open Suite" width="360">
</p>
