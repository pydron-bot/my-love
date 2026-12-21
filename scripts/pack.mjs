// A single local file can be opened without running a server.
import { readFile, writeFile, mkdir } from 'node:fs/promises'
let html = await readFile('dist/index.html', 'utf8')
for (const [tag, name] of html.matchAll(
  /<(?:script|link) [^>]*(?:src|href)="\.\/(assets\/[^"]+)"[^>]*>(?:<\/script>)?/g,
)) {
  const data = await readFile('dist/' + name, 'utf8')
  const wrapped = name.endsWith('.css')
    ? '<style>' + data + '</style>'
    : '<script type="module">' + data.replaceAll('</script', '<\\/script') + '</script>'
  html = html.replace(tag, () => wrapped)
}
await mkdir('preview', { recursive: true })
await writeFile('preview/For Rosemary.html', html)
