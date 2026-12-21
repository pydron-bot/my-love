import '@fontsource/great-vibes/latin-400.css'
import '@fontsource/cormorant-garamond/latin-500-italic.css'
import '@fontsource/jost/latin-500.css'
import './style.css'
import { aes, passcodeKey, rsa } from './keys.js'
import lock from './lock.json'

const chapter = __CHAPTER__
const form = document.querySelector('form')
const input = document.querySelector('input')
const button = document.querySelector('button')
const message = document.querySelector('[role=status]')
const bytes = (value) => Uint8Array.from(atob(value), (c) => c.charCodeAt(0))

function retry(text) {
  message.textContent = text
  button.disabled = false
  input.readOnly = false
  input.value = ''
  input.focus()
}

form.addEventListener('submit', async (event) => {
  event.preventDefault()
  if (button.disabled) return
  if (!/^\d{6}$/.test(input.value)) return retry('Enter all six digits.')
  if (!crypto.subtle) return retry('Please open this gift using HTTPS.')
  button.disabled = true
  input.readOnly = true
  message.textContent = 'Opening your letter…'
  let privateKey
  try {
    const key = await passcodeKey(input.value, bytes(lock.salt))
    privateKey = await crypto.subtle.unwrapKey(
      'pkcs8',
      bytes(lock.protectedKey),
      key,
      { name: aes.name, iv: bytes(lock.iv) },
      rsa,
      false,
      ['unwrapKey'],
    )
  } catch {
    return retry('That didn’t match. Try the date again.')
  }
  input.value = ''
  try {
    const response = await fetch('./' + chapter.name)
    if (!response.ok) throw Error('Chapter unavailable')
    const payload = new Uint8Array(await response.arrayBuffer())
    let offset = 0
    const decoder = new TextDecoder()
    const [html, letters, ...attachments] = await Promise.all(
      chapter.parts.map(async (part) => {
        const data = payload.subarray(offset, offset + part.size)
        offset += part.size
        const key = await crypto.subtle.unwrapKey('raw', bytes(part.key), privateKey, rsa.name, aes, false, [
          'decrypt',
        ])
        const plain = await crypto.subtle.decrypt({ name: aes.name, iv: bytes(part.iv) }, key, data)
        return decoder.decode(plain)
      }),
    )
    const frame = document.createElement('iframe')
    frame.title = 'For Rosemary'
    frame.gift = { ...JSON.parse(letters), media: Object.assign({}, ...attachments.map((s) => JSON.parse(s))) }
    frame.srcdoc = html
    document.body.replaceChildren(frame)
  } catch {
    retry('The letter couldn’t load. Refresh this page and try again.')
  }
})
