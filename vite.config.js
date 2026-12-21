import { defineConfig } from 'vite'
import { fileURLToPath } from 'node:url'

export default defineConfig(({ mode }) => {
  const pages = mode === 'pages'
  const story = pages ? './src/online-story.js' : './src/local-story.js'
  return {
    base: pages ? '/my-love/' : './',
    resolve: { alias: { '#story': fileURLToPath(new URL(story, import.meta.url)) } },
    publicDir: pages ? false : 'public',
    build: pages
      ? { outDir: 'dist-pages', write: false }
      : { assetsInlineLimit: Infinity, modulePreload: false },
  }
})
