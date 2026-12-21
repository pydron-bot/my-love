import { writeFile } from 'node:fs/promises'
import { passcodeKey, rsa } from '../gate/keys.js'

let passcode = ''
for await (const chunk of process.stdin) passcode += chunk
passcode = passcode.trim()
if (!/^\d{6}$/.test(passcode)) throw Error('Supply six digits on standard input.')
const { publicKey, privateKey } = await crypto.subtle.generateKey(
  { ...rsa, modulusLength: 3072, publicExponent: new Uint8Array([1, 0, 1]) },
  true,
  ['wrapKey', 'unwrapKey'],
)
const salt = crypto.getRandomValues(new Uint8Array(16))
const iv = crypto.getRandomValues(new Uint8Array(12))
const protectedKey = await crypto.subtle.wrapKey('pkcs8', privateKey, await passcodeKey(passcode, salt), {
  name: 'AES-GCM',
  iv,
})
const base64 = (bytes) => Buffer.from(bytes).toString('base64')
const lock = {
  publicKey: base64(await crypto.subtle.exportKey('spki', publicKey)),
  salt: base64(salt),
  iv: base64(iv),
  protectedKey: base64(protectedKey),
}
await writeFile('archive/christmas/gate/lock.json', JSON.stringify(lock, null, 2) + '\n')
