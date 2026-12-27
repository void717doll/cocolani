import { defineConfig } from 'vite'
import { island } from './server'

export default defineConfig({
  root: 'src',
  publicDir: '../public',
  build: { outDir: '../dist', emptyOutDir: true },
  server: {
    fs: { allow: ['.', '../node_modules'] },
  },
  plugins: [{
    name: 'island-guests',
    configureServer: island,
    configurePreviewServer: island,
  }],
})
