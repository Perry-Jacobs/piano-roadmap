import { defineConfig } from 'vite'

export default defineConfig({
  base: './', // relative assets work at domain root and under the /piano-roadmap/ Pages subpath
  server: {
    port: 6163,
    strictPort: true,
  },
  preview: {
    port: 6163,
    strictPort: true,
  },
})
