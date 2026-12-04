import { Container, Graphics, Text } from 'pixi.js'
import type { PhoneScreen } from '../phone/phoneGui/types'
import { W, H } from '../phone/phoneGui/constants'

export interface ModeActions {
  solo(): void
  host(): void
  join(): void
}

export function createModeMenu(title: string, actions: ModeActions): PhoneScreen {
  const view = new Container()
  view.addChild(
    new Graphics().rect(0, 0, W, H).fill(0x0a0f1e),
  )

  const heading = new Text({ text: title, style: { fill: '#ffffff', fontSize: 32, fontWeight: '700' } })
  heading.anchor.set(0.5)
  heading.position.set(W / 2, 140)
  view.addChild(heading)

  const entries: { label: string; hint: string; run: () => void }[] = [
    { label: 'Solo', hint: 'Jouer seul', run: actions.solo },
    { label: 'Héberger', hint: 'Multijoueur — WiFi local', run: actions.host },
    { label: 'Rejoindre', hint: 'Avec un code', run: actions.join },
  ]

  entries.forEach((entry, index) => {
    const y = 230 + index * 116
    const box = new Container()
    box.addChild(
      new Graphics()
        .roundRect(28, y, W - 56, 92, 22)
        .fill({ color: 0x1b2545, alpha: 0.92 })
        .roundRect(28, y, W - 56, 92, 22)
        .stroke({ width: 1, color: 0xffffff, alpha: 0.12 }),
    )

    const label = new Text({ text: entry.label, style: { fill: '#ffffff', fontSize: 25, fontWeight: '600' } })
    label.position.set(52, y + 16)
    const hint = new Text({ text: entry.hint, style: { fill: '#9fb0e8', fontSize: 15 } })
    hint.position.set(52, y + 52)

    box.addChild(label, hint)
    box.eventMode = 'static'
    box.cursor = 'pointer'
    box.on('pointertap', entry.run)
    view.addChild(box)
  })

  return { view }
}
