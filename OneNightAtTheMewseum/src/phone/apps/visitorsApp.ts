import { Container, Graphics, Text } from 'pixi.js'
import { W, H, STATUS_H, HOME_H } from '../phoneGui/constants'
import type { AppDef, PhoneScreen } from '../phoneGui/types'
import { getPresence, type PresenceState } from '../../net/presence'
import { ROOM_BY_ID, type RoomId } from '../../Scenes/museumLayout'

const MARGIN = 16
const ROW_TOP = STATUS_H + 108
const ROW_H = 62
const ROW_GAP = 8
const MAX_ROWS = 6

const roomLabel = (room: string | null): string => {
  if (!room) return 'Dans le musée'
  return ROOM_BY_ID.get(room as RoomId)?.name ?? 'Dans le musée'
}

class VisitorsScreen implements PhoneScreen {
  view = new Container()
  private summary = new Text({
    text: '',
    style: { fill: '#8fa2d8', fontSize: 14, wordWrap: true, wordWrapWidth: W - MARGIN * 2 },
  })
  private list = new Container()
  private unsubscribe?: () => void

  constructor() {
    this.view.addChild(new Graphics().rect(0, 0, W, H).fill(0x0a0f1e))

    const title = new Text({ text: 'Visiteurs', style: { fill: '#ffffff', fontSize: 30, fontWeight: '700' } })
    title.position.set(MARGIN, STATUS_H + 32)

    this.summary.position.set(MARGIN, STATUS_H + 72)

    const hint = new Text({
      text: 'Tous les joueurs branchés sur ce musée apparaissent ici, avec la salle où ils se trouvent.',
      style: { fill: '#5c6b96', fontSize: 12, wordWrap: true, wordWrapWidth: W - MARGIN * 2 },
    })
    hint.position.set(MARGIN, H - HOME_H - 58)

    this.view.addChild(title, this.summary, this.list, hint)
    this.render(getPresence().state())
  }

  onEnter(): void {
    const presence = getPresence()
    this.unsubscribe = presence.subscribe((state) => this.render(state))
    this.render(presence.state())
  }

  onExit(): void {
    this.unsubscribe?.()
    this.unsubscribe = undefined
  }

  private render(state: PresenceState): void {
    for (const child of this.list.removeChildren()) child.destroy({ children: true })

    const visitors = [...state.visitors].sort((left, right) => {
      if (left.id === state.you) return -1
      if (right.id === state.you) return 1
      return left.name.localeCompare(right.name)
    })

    if (!state.connected) {
      this.summary.style.fill = '#ff8a80'
      this.summary.text = 'Serveur du musée injoignable : la liste se remplira dès qu’il répondra.'
      return
    }

    this.summary.style.fill = '#8fa2d8'
    this.summary.text =
      visitors.length > 1 ? `${visitors.length} visiteurs en ligne` : '1 visiteur en ligne'

    visitors.slice(0, MAX_ROWS).forEach((visitor, index) => {
      const y = ROW_TOP + index * (ROW_H + ROW_GAP)
      const row = new Container()
      row.position.set(MARGIN, y)
      row.addChild(
        new Graphics()
          .roundRect(0, 0, W - MARGIN * 2, ROW_H, 14)
          .fill({ color: visitor.id === state.you ? 0x1d2b52 : 0x141d38, alpha: 0.95 }),
      )

      const name = new Text({
        text: visitor.name,
        style: { fill: visitor.id === state.you ? '#ffd54f' : '#ffffff', fontSize: 17, fontWeight: '600' },
      })
      name.position.set(14, 10)

      const room = new Text({ text: roomLabel(visitor.room), style: { fill: '#8fa2d8', fontSize: 12 } })
      room.position.set(14, 34)

      row.addChild(name, room)

      if (visitor.id === state.you) {
        const tag = new Text({ text: 'TOI', style: { fill: '#0a0f1e', fontSize: 11, fontWeight: '700' } })
        const tagW = 42
        tag.position.set(W - MARGIN * 2 - tagW + 8, 20)
        row.addChild(
          new Graphics()
            .roundRect(W - MARGIN * 2 - tagW, 16, tagW, 22, 11)
            .fill({ color: 0xffd54f, alpha: 0.92 }),
          tag,
        )
      }

      this.list.addChild(row)
    })

    const extra = visitors.length - MAX_ROWS
    if (extra <= 0) return

    const more = new Text({ text: `+ ${extra} autre${extra > 1 ? 's' : ''}`, style: { fill: '#5c6b96', fontSize: 13 } })
    more.position.set(MARGIN, ROW_TOP + MAX_ROWS * (ROW_H + ROW_GAP))
    this.list.addChild(more)
  }
}

export const visitorsApp: AppDef = {
  id: 'visitors',
  title: 'Visiteurs',
  icon: '👥',
  color: 0x2b3f6b,
  create: () => new VisitorsScreen(),
}
