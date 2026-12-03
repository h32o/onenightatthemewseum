import { defineConfig } from 'vite'

export default defineConfig({
  server: {
    allowedHosts: ['onenightatthemewseum.jrcan.dev'],
  },
  preview: {
    allowedHosts: ['onenightatthemewseum.jrcan.dev'],
  },
})
