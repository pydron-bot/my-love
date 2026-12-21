// The build can seal a new chapter using the public key without the passcode.
export const rsa = { name: 'RSA-OAEP', hash: 'SHA-256' }
export const aes = { name: 'AES-GCM', length: 256 }

export async function passcodeKey(passcode, salt) {
  const source = await crypto.subtle.importKey('raw', new TextEncoder().encode(passcode), 'PBKDF2', false, [
    'deriveKey',
  ])
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', hash: 'SHA-256', salt, iterations: 600000 },
    source,
    aes,
    false,
    ['wrapKey', 'unwrapKey'],
  )
}
