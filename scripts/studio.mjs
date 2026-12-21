import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { isIPv4 } from 'node:net'
import { createServer } from 'node:http'
import { createReadStream, existsSync, readFileSync } from 'node:fs'
import { Marked } from 'marked'
import { library, check } from './gallery-data.mjs'
import { template } from './gallery.mjs'
import { pathToFileURL } from 'node:url'

const pages = {
  '/': ['studio/index.html', 'text/html; charset=utf-8'],
  '/design.css': ['studio/design.css', 'text/css; charset=utf-8'],
  '/outline': ['gallery/art/Birthday-Galleries.md', 'text/plain; charset=utf-8'],
  '/studio.js': ['studio/studio.js', 'text/javascript; charset=utf-8'],
  '/studio.css': ['studio/studio.css', 'text/css'],
  '/jost.woff2': ['node_modules/@fontsource/jost/files/jost-latin-400-normal.woff2', 'font/woff2'],
  '/display.woff2': [
    'node_modules/@fontsource/cormorant-garamond/files/cormorant-garamond-latin-600-italic.woff2',
    'font/woff2',
  ],
}
// Keep the same relative links in the studio and in local Markdown readers.
const markdown = new Marked({ renderer: { html: () => '', image: () => '' } })
function designFile(url) {
  if (url === '/design' || url === '/design.md') return 'gallery/art/design.md'
  if (/^\/design\/(?:0[1-7]-[a-z-]+|preparation)\.md$/.test(url)) return 'gallery/art' + url
}
function designPage(file) {
  check(existsSync(file), 'Missing design page.', 404)
  const source = readFileSync(file, 'utf8')
  const title = source.split('\n', 1)[0].replace(/^# /, '').replaceAll('&', '&amp;').replaceAll('<', '&lt;')
  return `<!doctype html>
<html lang="en"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<title>${title} · Design notebook</title>
<link rel="stylesheet" href="/design.css">
</head><body>
<header><nav aria-label="Private studio">
<a href="/design">Design notebook</a><a href="/preview">Preview</a><a href="/">Studio</a>
</nav></header>
<main>${markdown.parse(source)}</main>
</body></html>`
}

async function body(req, limit) {
  const chunks = []
  let length = 0
  for await (const chunk of req) {
    length += chunk.length
    check(length <= limit, 'This file is too large.', 413)
    chunks.push(chunk)
  }
  return Buffer.concat(chunks)
}
const run = promisify(execFile)
function tailscaleIP(ip) {
  return isIPv4(ip) && /^100\.(?:6[4-9]|[7-9]\d|1[01]\d|12[0-7])\./.test(ip)
}
async function whois(ip) {
  const { stdout } = await run('/usr/bin/tailscale', ['whois', '--json', ip], { timeout: 3000 })
  return JSON.parse(stdout)
}

// Consult the local daemon about the actual TCP peer. Never trust a browser-supplied identity.
export async function requestOrigin({ headers, socket }, tailnet, lookup = whois) {
  const { localAddress, localPort, remoteAddress } = socket
  const host = localAddress + ':' + localPort
  check(
    headers.host === host && !headers['x-forwarded-for'] && !headers['tailscale-user-login'],
    'Invalid host.',
    403,
  )
  if (localAddress === '127.0.0.1') {
    check(remoteAddress === '127.0.0.1', 'Local access only.', 403)
  } else {
    check(tailnet?.ip === localAddress && tailscaleIP(remoteAddress), 'Connect through Tailscale.', 403)
    const identity = await lookup(remoteAddress).catch(() => null)
    check(
      tailnet.login && identity?.UserProfile?.LoginName === tailnet.login && !identity.Node?.Tags?.length,
      'Use the owner’s Tailscale account.',
      403,
    )
  }
  return 'http://' + host
}

export async function studio(port = 4317, folder, tailnet) {
  const db = library(folder),
    render = await template()
  const handle = async (req, res) => {
    res.setHeader('Cache-Control', 'no-store')
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader('Cross-Origin-Resource-Policy', 'same-origin')
    res.setHeader('Referrer-Policy', 'no-referrer')
    res.setHeader('Content-Security-Policy', "frame-ancestors 'none'; base-uri 'none'; object-src 'none'")
    const send = (type, data) => {
      res.setHeader('Content-Type', type)
      res.end(data)
    }
    const json = (data) => send('application/json', JSON.stringify(data))
    try {
      const origin = await requestOrigin(req, tailnet)
      check(!req.headers.origin || req.headers.origin === origin, 'Invalid origin.', 403)
      const design = designFile(req.url)
      const landing = (design || ['/', '/preview', '/outline'].includes(req.url)) && req.method === 'GET'
      check(
        !['cross-site', 'same-site'].includes(req.headers['sec-fetch-site']) ||
          (landing && req.headers['sec-fetch-mode'] === 'navigate'),
        'Open the studio directly.',
        403,
      )
      const url = req.url
      if (req.method === 'POST') {
        check(
          req.headers.origin === origin && req.headers['x-studio'] === '1',
          'Open the studio directly.',
          403,
        )
        if (url === '/upload')
          return json({ name: db.upload(await body(req, 50 * 1024 * 1024), req.headers['content-type']) })
        if (url === '/save') return json({ revision: db.save(JSON.parse(await body(req, 2 * 1024 * 1024))) })
      }
      check(req.method === 'GET' || req.method === 'HEAD', 'Unsupported method.', 405)
      if (design) {
        res.setHeader(
          'Content-Security-Policy',
          "default-src 'none'; style-src 'self'; frame-ancestors 'none'; base-uri 'none'",
        )
        return send('text/html; charset=utf-8', designPage(design))
      }
      if (Object.hasOwn(pages, url)) {
        const [path, type] = pages[url]
        return send(type, readFileSync(path))
      }
      if (url === '/story') {
        const { story, revision } = db.load()
        return json({ story, revision, media: [...db.media.keys()] })
      }
      if (url === '/history') return json(db.history())
      if (url.startsWith('/history/')) return json(db.load(url.slice(9)).story)
      if (url === '/preview' || url === '/export') {
        if (url === '/export')
          res.setHeader('Content-Disposition', 'attachment; filename="Rosemary Gallery.html"')
        return send('text/html; charset=utf-8', render(db.gallery(url === '/export')))
      }
      if (url.startsWith('/media/')) {
        const item = db.media.get(url.slice(7))
        check(item, 'Missing media.', 404)
        const { type, size, path } = item
        res.setHeader('Content-Type', type)
        res.setHeader('Accept-Ranges', 'bytes')
        let start = 0,
          end = size - 1
        if (req.headers.range) {
          const range = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range)
          check(range, 'Invalid range.', 416)
          start = Number(range[1])
          if (range[2]) end = Math.min(end, Number(range[2]))
          check(start <= end, 'Invalid range.', 416)
          res.statusCode = 206
          res.setHeader('Content-Range', `bytes ${start}-${end}/${size}`)
        }
        res.setHeader('Content-Length', end - start + 1)
        if (req.method === 'HEAD') return res.end()
        const stream = createReadStream(path, { start, end })
        stream.on('error', () => res.destroy())
        res.on('close', () => stream.destroy())
        return stream.pipe(res)
      }
      check(false, 'Not found.', 404)
    } catch (e) {
      res.statusCode = e.status || (e instanceof SyntaxError || e instanceof TypeError ? 400 : 500)
      json({
        error: e.status ? e.message : 'Could not complete this request. Check the draft and try again.',
      })
    }
  }
  async function listen(ip, bindPort) {
    const server = createServer(handle)
    await new Promise((resolve, reject) => server.once('error', reject).listen(bindPort, ip, resolve))
    return server
  }
  if (tailnet) check(tailscaleIP(tailnet.ip) && tailnet.login, 'Missing private Tailscale address or login.')
  const server = await listen('127.0.0.1', port)
  if (tailnet) {
    try {
      const remote = await listen(tailnet.ip, server.address().port)
      server.once('close', () => remote.close())
    } catch (error) {
      server.close()
      throw error
    }
  }
  return server
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const tailnet = process.env.GALLERY_TAILNET_IP
    ? { ip: process.env.GALLERY_TAILNET_IP, login: process.env.GALLERY_TAILNET_LOGIN }
    : undefined
  const server = await studio(4317, undefined, tailnet)
  console.log('Gallery studio at http://127.0.0.1:' + server.address().port + '/')
  if (tailnet) console.log('Private gallery at http://' + tailnet.ip + ':' + server.address().port + '/')
}
