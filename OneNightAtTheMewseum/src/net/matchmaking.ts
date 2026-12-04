import type { Link } from './link'

export type MatchRole = 'host' | 'guest'

export interface MatchHandlers {
  onWaiting(): void
  onMatched(role: MatchRole, link: Link): void
  onMessage(message: unknown): void
  onPeerLeft(): void
  onError(reason: string): void
}

export interface MatchRequest {
  cancel(): void
}

export function findMatch(game: string, handlers: MatchHandlers): MatchRequest {
  const protocol = location.protocol === 'https:' ? 'wss' : 'ws'
  let socket: WebSocket

  try {
    socket = new WebSocket(`${protocol}://${location.host}/ws`)
  } catch {
    handlers.onError('Matchmaking indisponible')
    return { cancel: () => {} }
  }

  let matched = false
  let closed = false
  let left = false

  const peerLeft = () => {
    if (left) return
    left = true
    handlers.onPeerLeft()
  }

  const link: Link = {
    send: (message) => {
      if (socket.readyState === WebSocket.OPEN) {
        socket.send(JSON.stringify({ t: 'peer', data: message }))
      }
    },
    close: () => {
      closed = true
      socket.close()
    },
    get open() {
      return socket.readyState === WebSocket.OPEN
    },
  }

  socket.onopen = () => socket.send(JSON.stringify({ t: 'join', game }))

  socket.onmessage = (event) => {
    let message: { t?: string; role?: string; data?: unknown }
    try {
      message = JSON.parse(String(event.data))
    } catch {
      return
    }

    if (message.t === 'waiting') handlers.onWaiting()
    else if (message.t === 'matched') {
      matched = true
      handlers.onMatched(message.role === 'guest' ? 'guest' : 'host', link)
    } else if (message.t === 'peer') handlers.onMessage(message.data)
    else if (message.t === 'peer-left') handlers.onPeerLeft()
  }

  socket.onclose = () => {
    if (!matched && !closed) handlers.onError('Serveur de matchmaking injoignable')
  }

  socket.onerror = () => {
    if (!matched && !closed) handlers.onError('Serveur de matchmaking injoignable')
  }

  return {
    cancel: () => {
      closed = true
      socket.close()
    },
  }
}
