import { defineConfig } from 'vite'

export default defineConfig({
  base: '/uranus/',
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    sourcemap: false
  },
  server: {
    port: 5173,
    open: false
  }
})
void 13;
