export interface Visitor {
  id: string
  name: string
  room: string | null
}

export interface PresenceState {
  connected: boolean
  you: string | null
  visitors: Visitor[]
}

export interface Presence {
  state(): PresenceState
  subscribe(listener: (state: PresenceState) => void): () => void
  setRoom(room: string | null): void
  close(): void
}

const NAME_KEY = 'mewseum-visitor-name'
const FIRST_RETRY = 2000
const MAX_RETRY = 15000

const readName = (): string => {
  try {
    const stored = window.localStorage.getItem(NAME_KEY)
    if (stored) return stored

    const name = `Visiteur ${Math.floor(Math.random() * 900) + 100}`
    window.localStorage.setItem(NAME_KEY, name)
    return name
  } catch {
    return 'Visiteur'
  }
}

class MuseumPresence implements Presence {
  private socket: WebSocket | null = null
  private listeners = new Set<(state: PresenceState) => void>()
  private value: PresenceState = { connected: false, you: null, visitors: [] }
  private room: string | null = null
  private attempt = 0
  private timer = 0
  private closed = false
  private name = readName()

  constructor() {
    this.connect()
  }

  state(): PresenceState {
    return this.value
  }

  subscribe(listener: (state: PresenceState) => void): () => void {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }

  setRoom(room: string | null): void {
    if (room === this.room) return

    this.room = room
    if (this.socket?.readyState === WebSocket.OPEN) {
      this.socket.send(JSON.stringify({ t: 'room', room }))
    }
  }

  close(): void {
    this.closed = true
    window.clearTimeout(this.timer)
    this.timer = 0
    this.socket?.close()
    this.socket = null
  }

  private emit(): void {
    for (const listener of this.listeners) listener(this.value)
  }

  private schedule(): void {
    if (this.closed || this.timer) return

    const delay = Math.min(MAX_RETRY, FIRST_RETRY * 2 ** this.attempt)
    this.attempt += 1
    this.timer = window.setTimeout(() => {
      this.timer = 0
      this.connect()
    }, delay)
  }

  private connect(): void {
    if (this.closed) return

    const protocol = location.protocol === 'https:' ? 'wss' : 'ws'
    let socket: WebSocket

    try {
      socket = new WebSocket(`${protocol}://${location.host}/ws`)
    } catch {
      this.schedule()
      return
    }

    this.socket = socket

    socket.onopen = () => {
      this.attempt = 0
      socket.send(JSON.stringify({ t: 'presence', name: this.name }))
      if (this.room) socket.send(JSON.stringify({ t: 'room', room: this.room }))
    }

    socket.onmessage = (event) => {
      let message: { t?: string; you?: string; visitors?: Visitor[] }
      try {
        message = JSON.parse(String(event.data))
      } catch {
        return
      }

      if (message.t !== 'visitors' || !Array.isArray(message.visitors)) return

      this.value = {
        connected: true,
        you: message.you ?? null,
        visitors: message.visitors.filter((visitor) => visitor && typeof visitor.id === 'string'),
      }
      this.emit()
    }

    socket.onclose = () => {
      this.socket = null
      if (this.value.connected) {
        this.value = { ...this.value, connected: false }
        this.emit()
      }
      this.schedule()
    }

    socket.onerror = () => socket.close()
  }
}

let shared: MuseumPresence | null = null

export function getPresence(): Presence {
  if (!shared) shared = new MuseumPresence()
  return shared
}
