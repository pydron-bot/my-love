import { get } from 'node:http'
import assert from 'node:assert/strict'
import { studio, requestOrigin } from '../scripts/studio.mjs'
const tailnet = { ip: '100.80.1.1', login: 'owner@example.org' }
const localPort = 4317
const socket = { localAddress: tailnet.ip, localPort, remoteAddress: '100.80.1.2' }
const headers = { host: tailnet.ip + ':' + localPort }
const peer = { headers, socket }
const owner = async (ip) => {
  assert.equal(ip, socket.remoteAddress)
  return { UserProfile: { LoginName: tailnet.login }, Node: {} }
}
const denied = { status: 403 }
assert.equal(await requestOrigin(peer, tailnet, owner), 'http://' + headers.host)
await assert.rejects(
  requestOrigin(peer, tailnet, async () => null),
  denied,
)
await assert.rejects(
  requestOrigin(peer, tailnet, async () => {
    throw Error('Offline')
  }),
  denied,
)
await assert.rejects(
  requestOrigin(peer, tailnet, async () => ({ UserProfile: { LoginName: 'other@example.org' } })),
  denied,
)
await assert.rejects(
  requestOrigin(peer, tailnet, async (ip) => ({ ...(await owner(ip)), Node: { Tags: ['tag:server'] } })),
  denied,
)
await assert.rejects(
  requestOrigin({ ...peer, socket: { ...socket, remoteAddress: '192.168.1.1' } }, tailnet, owner),
  denied,
)
await assert.rejects(
  requestOrigin({ ...peer, headers: { ...headers, 'tailscale-user-login': tailnet.login } }, tailnet, owner),
  denied,
)
await assert.rejects(
  requestOrigin({ ...peer, headers: { host: 'other.example.org' } }, tailnet, owner),
  denied,
)
const server = await studio(0)
const base = 'http://127.0.0.1:' + server.address().port
function status(path, headers) {
  return new Promise((resolve, reject) => {
    get(base + path, { headers }, (res) => {
      res.resume()
      resolve(res.statusCode)
    }).on('error', reject)
  })
}
try {
  assert.equal(
    await status('/preview', { 'Sec-Fetch-Site': 'cross-site', 'Sec-Fetch-Mode': 'navigate' }),
    200,
  )
  assert.equal(await status('/story', { 'Sec-Fetch-Site': 'cross-site' }), 403)
  assert.equal(await status('/story', { 'X-Forwarded-For': '100.80.1.2' }), 403)
  assert.equal(await status('/outline'), 200)
  const index = await (await fetch(base + '/design')).text()
  const galleries = [...index.matchAll(/href="(design\/0[1-7]-[a-z-]+\.md)"/g)].map((m) => m[1])
  assert.equal(new Set(galleries).size, 7)
  for (const file of [...galleries, 'design/preparation.md']) {
    const url = new URL(file, base + '/design')
    const res = await fetch(url)
    assert.equal(res.status, 200)
    const page = await res.text()
    assert.match(page, /<h1>/)
    assert.ok(page.includes('href="../design.md"'))
    assert.equal(await status(url.pathname, { 'Sec-Fetch-Site': 'cross-site' }), 403)
  }
  assert.equal(await (await fetch(base + '/design.md')).text(), index)
  assert.equal(await status('/design/story.json'), 404)
  const gift = await (await fetch(base + '/export')).text()
  assert.ok(!gift.includes('design/preparation.md'))
  console.log('Studio identity, navigation, private design pages and export checks passed')
} finally {
  server.close()
}
