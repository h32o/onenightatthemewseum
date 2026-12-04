import { spawn, type ChildProcess } from 'node:child_process'
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig, type Plugin } from 'vite'

const __dirname = dirname(fileURLToPath(import.meta.url))

const SERVER_PORT = 3000
const HEALTH_URL = `http://127.0.0.1:${SERVER_PORT}/health`
const ROOT_URL = `http://127.0.0.1:${SERVER_PORT}/`
const SPAWN_ATTEMPTS = 4
const POLL_STEP = 150

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

async function responds(url: string): Promise<boolean> {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(400) })
    return response.ok
  } catch {
    return false
  }
}

async function serverAlive(): Promise<boolean> {
  if (await responds(HEALTH_URL)) return true
  return responds(ROOT_URL)
}

async function waitFor(predicate: () => Promise<boolean>, timeout: number): Promise<boolean> {
  const deadline = Date.now() + timeout
  while (Date.now() < deadline) {
    if (await predicate()) return true
    await wait(POLL_STEP)
  }
  return predicate()
}

function matchmakingServer(): Plugin {
  let child: ChildProcess | null = null
  let restarting = false

  const stop = () => {
    if (!child) return
    child.kill()
    child = null
  }

  const spawnOnce = () => {
    const command = process.versions.bun ? process.execPath : 'bun'
    const spawned = spawn(command, ['server/index.ts'], {
      cwd: process.cwd(),
      env: { ...process.env, PORT: String(SERVER_PORT) },
      stdio: ['ignore', 'inherit', 'inherit'],
    })

    spawned.on('error', () => {
      console.warn('[matchmaking] bun introuvable — lance `bun run server` dans un autre terminal')
      if (child === spawned) child = null
    })
    spawned.on('exit', () => {
      if (child === spawned) child = null
    })

    child = spawned
  }

  const start = async () => {
    if (await serverAlive()) return

    for (let attempt = 0; attempt < SPAWN_ATTEMPTS; attempt += 1) {
      spawnOnce()
      if (await waitFor(serverAlive, 5000)) return
      stop()
      await wait(400)
    }

    console.warn(
      `[matchmaking] serveur injoignable sur :${SERVER_PORT} — lance \`bun run server\` dans un autre terminal`,
    )
  }

  return {
    name: 'matchmaking-server',
    apply: 'serve',
    configureServer(server) {
      void start()

      server.httpServer?.once('close', stop)
      process.once('exit', stop)

      server.watcher.on('change', (file) => {
        if (!file.includes('/server/') || restarting) return

        restarting = true
        stop()
        void (async () => {
          await waitFor(async () => !(await serverAlive()), 4000)
          await start()
        })().finally(() => {
          restarting = false
        })
      })
    },
  }
}

function offlineCache(): Plugin {
  return {
    name: 'offline-cache',
    apply: 'build',
    closeBundle() {
      const dist = resolve('dist')
      const files = listFiles(dist)
        .map((file) => `/${file.split('\\').join('/')}`)
        .filter((file) => file !== '/sw.js' && !file.endsWith('.map'))

      const version = fingerprint(
        files.map((file) => `${file}:${statSync(join(dist, file)).size}`).join('|'),
      )
      const template = readFileSync('sw.js', 'utf8')
      const precache = JSON.stringify(['/', ...files].sort())

      const output = template
        .replace('__VERSION__', () => version)
        .replace('__PRECACHE__', () => precache)

      writeFileSync(join(dist, 'sw.js'), output)
    },
  }
}

function listFiles(dir: string, base = dir): string[] {
  const entries = readdirSync(dir, { withFileTypes: true })
  const files: string[] = []

  for (const entry of entries) {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) files.push(...listFiles(path, base))
    else files.push(relative(base, path))
  }

  return files
}

function fingerprint(value: string): string {
  let hash = 2166136261

  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index)
    hash = Math.imul(hash, 16777619)
  }

  return (hash >>> 0).toString(16)
}

export default defineConfig({
  plugins: [matchmakingServer(), offlineCache()],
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
      '/ws': { target: `ws://127.0.0.1:${SERVER_PORT}`, ws: true },
    },
  },
  preview: {
    allowedHosts: ['onenightatthemewseum.jrcan.dev'],
  },
})
