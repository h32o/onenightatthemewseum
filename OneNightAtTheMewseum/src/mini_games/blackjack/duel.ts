import { Container, Graphics, Text } from 'pixi.js'
import type { Card, Key, Outcome } from './types'
import {
  BOTTOM_SAFE, CARD_W, DEALER_DELAY, DECKS, GAME_HEIGHT, GAME_WIDTH,
  RESHUFFLE_BELOW,
} from './config'
import { createShoe, dealerShouldHit, handValue, settle } from './logic'
import { CardView } from './CardView'
import { Button } from './Button'
import type { Link } from '../../net/link'

export type DuelRole = 'host' | 'guest'

export const DUEL_BET = 20

interface DuelResult {
  outcome: Outcome
  payout: number
}

interface DuelState {
  t: 'state'
  you: Card[]
  dealer: Card[]
  dealerHidden: boolean
  turn: DuelRole | null
  message: string
  opponentTotal: number
  result?: DuelResult
  opponentResult?: DuelResult
}

interface DuelAction {
  t: 'action'
  kind: 'hit' | 'stand'
}

type Phase = 'bet' | 'host' | 'guest' | 'dealer' | 'result'

interface Timer { t: number; fn: () => void }
interface ButtonDef { label: string; enabled?: boolean; run: () => void }

const DEALER_Y = 150
const PLAYER_Y = 430
const BUTTON_H = 46
const BUTTON_TOP = GAME_HEIGHT - BOTTOM_SAFE - 22 - BUTTON_H

const RESULT_TEXT: Record<Outcome, [string, number]> = {
  blackjack: ['BLACKJACK !', 0xffd54f],
  win: ['Gagné !', 0x9be37a],
  push: ['Égalité', 0xffffff],
  lose: ['Perdu', 0xff8a80],
  bust: ['Bust !', 0xff8a80],
}

const txt = (text: string, size: number, fill: string | number, bold = false) =>
  new Text({ text, style: { fill, fontSize: size, fontWeight: bold ? '700' : '400' } })

export class DuelScene extends Container {
  private role: DuelRole
  private link: Link

  private shoe: Card[] = createShoe(DECKS)
  private hands: Record<DuelRole, Card[]> = { host: [], guest: [] }
  private dealer: Card[] = []
  private hidden = false
  private turn: DuelRole | null = null
  private phase: Phase = 'bet'
  private results: Partial<Record<DuelRole, DuelResult>> = {}

  private timers: Timer[] = []
  private buttons: Button[] = []
  private selected = 0
  private keyboardMode = false

  private cardsLayer = new Container()
  private buttonsLayer = new Container()
  private dealerTotal = txt('', 18, '#ffffff', true)
  private playerTotal = txt('', 18, '#ffffff', true)
  private opponentText = txt('', 14, '#9fd8bd')
  private message = txt('', 24, 0xffffff, true)

  constructor(role: DuelRole, link: Link) {
    super()
    this.role = role
    this.link = link

    this.addChild(new Graphics().rect(0, 0, GAME_WIDTH, GAME_HEIGHT).fill(0x0d5c3a))

    const dealerLabel = txt('CROUPIER', 11, '#9fd8bd')
    dealerLabel.anchor.set(0.5)
    dealerLabel.position.set(GAME_WIDTH / 2, 100)
    const playerLabel = txt('JOUEUR', 11, '#9fd8bd')
    playerLabel.anchor.set(0.5)
    playerLabel.position.set(GAME_WIDTH / 2, 372)

    this.dealerTotal.anchor.set(0.5)
    this.dealerTotal.position.set(GAME_WIDTH / 2, 207)
    this.playerTotal.anchor.set(0.5)
    this.playerTotal.position.set(GAME_WIDTH / 2, 487)
    this.opponentText.anchor.set(0.5)
    this.opponentText.position.set(GAME_WIDTH / 2, 510)
    this.message.anchor.set(0.5)
    this.message.position.set(GAME_WIDTH / 2, 318)

    this.addChild(
      dealerLabel, playerLabel, this.dealerTotal, this.playerTotal,
      this.opponentText, this.message, this.cardsLayer, this.buttonsLayer,
    )

    this.eventMode = 'static'
    this.on('pointerdown', () => { this.keyboardMode = false })

    if (this.role === 'host') {
      this.say('Prêt ? Distribue !')
      this.setButtons([{ label: 'DISTRIBUER', run: () => this.startRound() }])
    } else {
      this.say("En attente de l'hôte…")
      this.setButtons([])
    }
  }

  // --- Réception réseau ---------------------------------------------------

  receive(raw: unknown): void {
    const message = raw as DuelState | DuelAction
    if (message.t === 'action') {
      this.applyAction(message.kind)
      return
    }
    if (message.t === 'state' && this.role === 'guest') {
      this.phase = message.result ? 'result' : message.turn === 'guest' ? 'guest' : 'bet'
      this.render(message)
    }
  }

  // --- Boucle et entrées --------------------------------------------------

  update(dtMs: number): void {
    for (const t of this.timers) t.t -= dtMs
    const due = this.timers.filter((t) => t.t <= 0)
    if (due.length) {
      this.timers = this.timers.filter((t) => t.t > 0)
      for (const t of due) t.fn()
    }
    for (const c of this.cardsLayer.children) (c as CardView).update(dtMs)
    this.buttons.forEach((b, i) => b.setHighlight(this.keyboardMode && i === this.selected))
  }

  nav(key: Key): boolean {
    if (key === 'back') return false
    this.keyboardMode = true
    const n = this.buttons.length
    if (key === 'left' && n) this.selected = Math.max(0, this.selected - 1)
    else if (key === 'right' && n) this.selected = Math.min(n - 1, this.selected + 1)
    else if (key === 'confirm') this.buttons[this.selected]?.tap()
    return true
  }

  // --- Hôte : déroulement -------------------------------------------------

  private startRound(): void {
    if (this.role !== 'host' || this.phase !== 'bet') return
    if (this.shoe.length < RESHUFFLE_BELOW) this.shoe = createShoe(DECKS)

    this.hands.host = [this.draw(), this.draw()]
    this.hands.guest = [this.draw(), this.draw()]
    this.dealer = [this.draw(), this.draw()]
    this.hidden = true
    this.results = {}
    this.turn = 'host'
    this.phase = 'host'
    this.say('À toi de jouer')
    this.publish()
  }

  private applyAction(kind: 'hit' | 'stand'): void {
    if (this.role !== 'host' || this.phase !== 'guest') return

    if (kind === 'hit') {
      this.hands.guest.push(this.draw())
      if (handValue(this.hands.guest).total >= 21) {
        this.endTurn('guest')
        return
      }
      this.publish()
      return
    }

    this.endTurn('guest')
  }

  private hostHit(): void {
    if (this.phase !== 'host') return
    this.hands.host.push(this.draw())
    if (handValue(this.hands.host).total >= 21) {
      this.endTurn('host')
      return
    }
    this.publish()
  }

  private hostStand(): void {
    if (this.phase !== 'host') return
    this.endTurn('host')
  }

  private endTurn(who: DuelRole): void {
    if (who === 'host') {
      this.turn = 'guest'
      this.phase = 'guest'
      this.publish()
      return
    }
    this.playDealer()
  }

  private playDealer(): void {
    this.phase = 'dealer'
    this.turn = null
    this.hidden = false
    this.publish()
    this.after(DEALER_DELAY, () => this.dealerStep())
  }

  private dealerStep(): void {
    if (dealerShouldHit(this.dealer)) {
      this.dealer.push(this.draw())
      this.publish()
      this.after(DEALER_DELAY, () => this.dealerStep())
      return
    }
    this.after(300, () => this.finish())
  }

  private finish(): void {
    this.phase = 'result'
    this.results = {
      host: settle(this.hands.host, this.dealer, DUEL_BET),
      guest: settle(this.hands.guest, this.dealer, DUEL_BET),
    }
    this.publish()
  }

  private restart(): void {
    if (this.role !== 'host' || this.phase !== 'result') return
    this.phase = 'bet'
    this.turn = null
    this.hands = { host: [], guest: [] }
    this.dealer = []
    this.hidden = false
    this.results = {}
    this.startRound()
  }

  // --- Envoi et rendu -----------------------------------------------------

  private publish(): void {
    this.render(this.stateFor(this.role))
    if (this.role === 'host') {
      this.link.send(this.stateFor('guest'))
    }
  }

  private stateFor(role: DuelRole): DuelState {
    const other: DuelRole = role === 'host' ? 'guest' : 'host'
    const result = this.results[role]
    const opponentResult = this.results[other]

    return {
      t: 'state',
      you: this.hands[role],
      dealer: this.dealer,
      dealerHidden: this.hidden,
      turn: this.turn,
      message: this.messageFor(role, result),
      opponentTotal: this.hands[other].length ? handValue(this.hands[other]).total : 0,
      result,
      opponentResult,
    }
  }

  private messageFor(role: DuelRole, result?: DuelResult): string {
    if (result) {
      const [text] = RESULT_TEXT[result.outcome]
      return `${text} (${result.payout - DUEL_BET >= 0 ? '+' : ''}${result.payout - DUEL_BET})`
    }
    if (!this.turn) return 'Le croupier joue…'
    return this.turn === role ? 'À toi de jouer' : "À l'adversaire…"
  }

  private render(state: DuelState): void {
    this.playerTotal.text = state.you.length ? this.fmt(state.you) : ''
    this.dealerTotal.text = state.dealer.length
      ? state.dealerHidden
        ? `${handValue(state.dealer.slice(0, 1)).total} + ?`
        : this.fmt(state.dealer)
      : ''
    this.opponentText.text = state.opponentTotal ? `Adversaire : ${state.opponentTotal}` : ''

    this.message.text = state.message
    this.message.style.fill = state.result ? RESULT_TEXT[state.result.outcome][1] : 0xffffff

    for (const c of this.cardsLayer.removeChildren()) c.destroy({ children: true })

    this.placeCards(state.you, PLAYER_Y)
    this.placeCards(state.dealer, DEALER_Y, state.dealerHidden)

    this.syncButtons(state)
  }

  private placeCards(cards: Card[], y: number, hideLast = false): void {
    const n = cards.length
    const step = n <= 1 ? 0 : Math.min(CARD_W * 0.7, (GAME_WIDTH - 40 - CARD_W) / (n - 1))
    const total = CARD_W + step * (n - 1)
    const startX = (GAME_WIDTH - total) / 2 + CARD_W / 2

    cards.forEach((card, i) => {
      const faceUp = !(hideLast && i === cards.length - 1)
      const view = new CardView(card, faceUp)
      this.cardsLayer.addChild(view)
      view.moveTo(startX + i * step, y)
      view.position.set(startX + i * step, y)
    })
  }

  private syncButtons(state: DuelState): void {
    if (this.role === 'host') {
      if (this.phase === 'bet') this.setButtons([{ label: 'DISTRIBUER', run: () => this.startRound() }])
      else if (this.phase === 'host') {
        this.setButtons([
          { label: 'TIRER', run: () => this.hostHit() },
          { label: 'RESTER', run: () => this.hostStand() },
        ])
      } else if (this.phase === 'result') {
        this.setButtons([{ label: 'MANCHE SUIVANTE', run: () => this.restart() }])
      } else {
        this.setButtons([])
      }
      return
    }

    if (state.turn === 'guest' && !state.result) {
      this.setButtons([
        { label: 'TIRER', run: () => this.link.send({ t: 'action', kind: 'hit' } satisfies DuelAction) },
        { label: 'RESTER', run: () => this.link.send({ t: 'action', kind: 'stand' } satisfies DuelAction) },
      ])
      return
    }

    this.setButtons([])
  }

  // --- Outils -------------------------------------------------------------

  private draw(): Card {
    return this.shoe.pop() as Card
  }

  private fmt(hand: Card[]): string {
    const v = handValue(hand)
    return v.soft && v.total < 21 ? `${v.total - 10} / ${v.total}` : String(v.total)
  }

  private say(text: string): void {
    this.message.text = text
  }

  private after(ms: number, fn: () => void): void {
    this.timers.push({ t: ms, fn })
  }

  private setButtons(defs: ButtonDef[], selected = 0): void {
    for (const c of this.buttonsLayer.removeChildren()) c.destroy({ children: true })
    this.buttons = []
    this.selected = Math.min(selected, Math.max(0, defs.length - 1))
    const gap = 10
    const w = (GAME_WIDTH - 32 - gap * (defs.length - 1)) / Math.max(1, defs.length)

    defs.forEach((def, i) => {
      const button = new Button(def.label, w, BUTTON_H, def.enabled !== false, () => {
        this.selected = i
        this.after(0, def.run)
      })
      button.position.set(16 + i * (w + gap), BUTTON_TOP)
      this.buttonsLayer.addChild(button)
      this.buttons.push(button)
    })
  }
}
