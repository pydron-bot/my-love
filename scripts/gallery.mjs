// Build a portable preview. The personal gallery is independent of Pages.
import { build } from 'vite'
import { mkdir, writeFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import { library } from './gallery-data.mjs'

export async function template() {
  const { output } = await build({
    configFile: false,
    root: 'apps/gallery',
    publicDir: false,
    base: './',
    build: { assetsInlineLimit: Infinity, write: false, modulePreload: false, target: 'es2022' },
  })
  let html = output.find((o) => o.fileName === 'index.html').source
  for (const asset of output) {
    if (asset.fileName === 'index.html') continue
    const script = asset.type === 'chunk'
    const tag = [...html.matchAll(/<(?:script|link) [^>]*>(?:<\/script>)?/g)].find(([s]) =>
      s.includes('./' + asset.fileName),
    )?.[0]
    if (!tag) throw Error('Unexpected asset ' + asset.fileName)
    html = html.replace(tag, () =>
      script
        ? '<script type="module">' + asset.code.replaceAll('</script', '<\\/script') + '</script>'
        : '<style>' + asset.source + '</style>',
    )
  }
  return (data) =>
    html.replace(
      '<body>',
      () =>
        '<body><script type="application/json" id="collection">' +
        JSON.stringify(data).replaceAll('<', '\\u003c') +
        '</script>',
    )
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const render = await template()
  const html = render(library().gallery(true))
  await mkdir('preview', { recursive: true })
  await writeFile('preview/Rosemary Gallery.html', html)
  console.log('Standalone gallery', Buffer.byteLength(html), 'bytes')
}
