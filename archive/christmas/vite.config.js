import { defineConfig } from 'vite'
import { fileURLToPath } from 'node:url'

export default defineConfig(({ mode }) => {
  const locked = mode === 'locked'
  const story = locked ? './src/online-story.js' : './src/local-story.js'
  return {
    base: locked ? '/my-love/' : './',
    resolve: { alias: { '#story': fileURLToPath(new URL(story, import.meta.url)) } },
    publicDir: locked ? false : 'public',
    build: locked
      ? { write: false }
      : { outDir: '../../dist', emptyOutDir: true, assetsInlineLimit: Infinity, modulePreload: false },
  }
})
