import { resolve } from 'node:path'
import { build } from 'vite'

// Only the static dedication and its artwork belong in the public deployment.
await build({
  configFile: false,
  root: 'apps/dedication',
  publicDir: false,
  base: '/my-love/',
  build: { outDir: resolve('dist-pages'), emptyOutDir: true },
})
