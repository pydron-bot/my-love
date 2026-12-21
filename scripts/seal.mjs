import { createHash } from 'node:crypto'
import { aes, rsa } from '../gate/keys.js'
import lock from '../gate/lock.json' with { type: 'json' }

export const keyId = createHash('sha256').update(lock.publicKey).digest('hex')
const publicKey = await crypto.subtle.importKey('spki', Buffer.from(lock.publicKey, 'base64'), rsa, false, [
  'wrapKey',
])
const base64 = (bytes) => Buffer.from(bytes).toString('base64')

export async function seal(text) {
  const key = await crypto.subtle.generateKey(aes, true, ['encrypt'])
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const data = await crypto.subtle.encrypt({ name: aes.name, iv }, key, new TextEncoder().encode(text))
  const wrapped = await crypto.subtle.wrapKey('raw', key, publicKey, rsa.name)
  return { keyId, iv: base64(iv), key: base64(wrapped), data: base64(data) }
}
