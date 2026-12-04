const PORT = Number(process.env.PORT ?? 3000)
const DIST = `${import.meta.dir}/../dist`

type Client = Bun.ServerWebSocket<{ game: string | null; peer: Client | null }>

const waiting = new Map<string, Client[]>()

interface Visitor {
  id: string
  name: string
  room: string | null
}

const visitors = new Map<Client, Visitor>()
const MAX_VISITORS = 64
let nextVisitor = 1

Bun.serve({
  port: PORT,
  fetch(req, server) {
    const url = new URL(req.url)

    if (url.pathname === '/health') {
      return new Response('ok')
    }

    if (url.pathname === '/ws') {
      const upgraded = server.upgrade(req, { data: { game: null, peer: null } })
      return upgraded ? undefined : new Response('upgrade refusé', { status: 400 })
    }

    return serveStatic(url.pathname)
  },
  websocket: {
    message(ws, raw) {
      let message: { t?: string; game?: string; data?: unknown; name?: unknown; room?: unknown }
      try {
        message = JSON.parse(String(raw))
      } catch {
        return
      }

      if (message.t === 'join') queue(ws, String(message.game ?? 'default'))
      else if (message.t === 'presence') announce(ws, message.name)
      else if (message.t === 'room') moveTo(ws, message.room)
      else if (message.t === 'peer' && ws.data.peer) {
        ws.data.peer.send(JSON.stringify({ t: 'peer', data: message.data }))
      }
    },
    close(ws) {
      if (visitors.delete(ws)) broadcastVisitors()
      drop(ws)
    },
  },
})

const cleanText = (value: unknown, fallback: string): string => {
  const text = String(value ?? '').replace(/\s+/g, ' ').trim().slice(0, 24)
  return text || fallback
}

function announce(ws: Client, name: unknown): void {
  const known = visitors.get(ws)

  if (known) {
    known.name = cleanText(name, known.name)
  } else {
    if (visitors.size >= MAX_VISITORS) return
    visitors.set(ws, { id: `v${nextVisitor}`, name: cleanText(name, 'Visiteur'), room: null })
    nextVisitor += 1
  }

  broadcastVisitors()
}

function moveTo(ws: Client, room: unknown): void {
  const visitor = visitors.get(ws)
  if (!visitor) return

  const next = room ? cleanText(room, '') : ''
  if (visitor.room === (next || null)) return

  visitor.room = next || null
  broadcastVisitors()
}

function broadcastVisitors(): void {
  const list = [...visitors.values()].map((visitor) => ({
    id: visitor.id,
    name: visitor.name,
    room: visitor.room,
  }))

  for (const [ws, visitor] of visitors) {
    ws.send(JSON.stringify({ t: 'visitors', you: visitor.id, visitors: list }))
  }
}

function queue(ws: Client, game: string): void {
  if (ws.data.peer) return
  ws.data.game = game

  const list = waiting.get(game) ?? []
  const other = list.shift()

  if (!other || other.data.peer) {
    list.push(ws)
    waiting.set(game, list)
    ws.send(JSON.stringify({ t: 'waiting' }))
    return
  }

  waiting.set(game, list)
  ws.data.peer = other
  other.data.peer = ws
  ws.send(JSON.stringify({ t: 'matched', role: 'guest' }))
  other.send(JSON.stringify({ t: 'matched', role: 'host' }))
}

function drop(ws: Client): void {
  const list = ws.data.game ? waiting.get(ws.data.game) : undefined
  if (list) waiting.set(ws.data.game!, list.filter((client) => client !== ws))

  const peer = ws.data.peer
  if (peer) {
    peer.data.peer = null
    peer.send(JSON.stringify({ t: 'peer-left' }))
    ws.data.peer = null
  }
}

async function serveStatic(pathname: string): Promise<Response> {
  if (pathname.includes('..')) return new Response('requête invalide', { status: 400 })

  let decoded: string
  try {
    decoded = decodeURIComponent(pathname)
  } catch {
    return new Response('requête invalide', { status: 400 })
  }
  if (decoded.includes('..')) return new Response('requête invalide', { status: 400 })

  const path = decoded === '/' ? '/index.html' : decoded
  const file = Bun.file(`${DIST}${path}`)

  if (await file.exists()) {
    return new Response(file, {
      headers: {
        'content-type': file.type,
        'cache-control': path.startsWith('/assets/')
          ? 'public, max-age=31536000, immutable'
          : 'no-cache',
      },
    })
  }

  if (path.startsWith('/assets/') || path.endsWith('.mp3')) {
    return new Response('asset introuvable', { status: 404 })
  }

  const index = Bun.file(`${DIST}/index.html`)
  if (await index.exists()) return new Response(index, { headers: { 'content-type': 'text/html' } })

  return new Response('build manquant — lance `bun run build`', { status: 404 })
}

console.log(`Musée en ligne sur http://0.0.0.0:${PORT}`)
