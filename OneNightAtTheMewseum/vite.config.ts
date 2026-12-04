import { spawn, type ChildProcess } from 'node:child_process'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig, type Plugin } from 'vite'

const __dirname = dirname(fileURLToPath(import.meta.url))

const SERVER_PORT = 3000

function matchmakingServer(): Plugin {
  let child: ChildProcess | null = null

  const stop = () => {
    if (!child) return
    child.kill()
    child = null
  }

  const start = async () => {
    if (await alreadyRunning()) return

    const command = process.versions.bun ? process.execPath : 'bun'
    const spawned = spawn(command, ['server/index.ts'], {
      cwd: process.cwd(),
      env: { ...process.env, PORT: String(SERVER_PORT) },
      stdio: ['ignore', 'inherit', 'inherit'],
    })

    spawned.on('error', () => {
      console.warn('[matchmaking] bun introuvable — lance `bun run server` dans un autre terminal')
      child = null
    })
    spawned.on('exit', () => {
      child = null
    })

    child = spawned
  }

  return {
    name: 'matchmaking-server',
    apply: 'serve',
    configureServer(server) {
      void start()

      server.httpServer?.once('close', stop)
      process.once('exit', stop)

      server.watcher.on('change', (file) => {
        if (!file.includes('/server/')) return
        stop()
        setTimeout(() => void start(), 300)
      })
    },
  }
}

async function alreadyRunning(): Promise<boolean> {
  try {
    const response = await fetch(`http://localhost:${SERVER_PORT}/`, {
      signal: AbortSignal.timeout(600),
    })
    return response.ok
  } catch {
    return false
  }
}

export default defineConfig({
  plugins: [matchmakingServer()],
  // Sans cette liste, `vite build` ne génère que index.html : les pages
  // secondaires marchent en dev mais sont absentes du site déployé.
  build: {
    rollupOptions: {
      input: {
        index: resolve(__dirname, 'index.html'),
        decathlon: resolve(__dirname, 'decathlon.html'),
        phone: resolve(__dirname, 'phone.html'),
      },
    },
  },
  server: {
    host: true,
    allowedHosts: ['onenightatthemewseum.jrcan.dev'],
    proxy: {
      '/ws': { target: `ws://localhost:${SERVER_PORT}`, ws: true },
    },
  },
  preview: {
    allowedHosts: ['onenightatthemewseum.jrcan.dev'],
  },
})
