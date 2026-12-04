import { Container, Graphics, Text } from 'pixi.js'
import type { NavKey, PhoneScreen } from '../../phone/phoneGui/types'
import { GameScene } from './GameScene'
import { pickLetter } from './logic'
import { CATEGORIES, GAME_HEIGHT, GAME_WIDTH, POINTS_VALID } from './config'
import { petitBacHost } from './host'
import type { Answers } from './types'
import type { Link } from '../../net/peer'

export type DuelRole = 'host' | 'guest'

interface LetterMessage { t: 'letter'; letter: string }
interface AnswersMessage { t: 'answers'; answers: Answers }
interface ReplayMessage { t: 'replay' }

type Message = LetterMessage | AnswersMessage | ReplayMessage

const score = (answers: Answers): number =>
  CATEGORIES.reduce((total, category) => total + (answers[category] ? POINTS_VALID : 0), 0)

const mark = (answer?: string): string => (answer ? '✅' : '❌')

export class PetitBacDuel implements PhoneScreen {
  view = new Container()
  private role: DuelRole
  private link: Link
  private letter = ''
  private mine: Answers | null = null
  private theirs: Answers | null = null
  private scene: Container | null = null

  constructor(role: DuelRole, link: Link) {
    this.role = role
    this.link = link
  }

  onEnter(overlay: HTMLElement): void {
    petitBacHost.overlay = overlay
    petitBacHost.position = 'absolute'
    petitBacHost.formTop = '28%'

    if (this.role === 'host') {
      this.startRound(pickLetter())
    } else {
      this.showWaiting("En attente de l'hôte…")
    }
  }

  receive(raw: unknown): void {
    const message = raw as Message

    if (message.t === 'letter' && this.role === 'guest') {
      this.startRound(message.letter)
      return
    }
    if (message.t === 'answers') {
      this.theirs = message.answers
      this.check()
      return
    }
    if (message.t === 'replay' && this.role === 'host') {
      this.startRound(pickLetter())
    }
  }

  onNav(key: NavKey): boolean {
    return key !== 'back'
  }

  onExit(): void {
    this.link.close()
  }

  private startRound(letter: string): void {
    this.letter = letter
    this.mine = null
    this.theirs = null
    this.show(new GameScene((_, answers) => this.submit(answers), letter))

    if (this.role === 'host') {
      this.link.send({ t: 'letter', letter } satisfies LetterMessage)
    }
  }

  private submit(answers: Answers): void {
    this.mine = answers
    this.link.send({ t: 'answers', answers } satisfies AnswersMessage)

    if (!this.theirs) {
      this.showWaiting("En attente de l'adversaire…")
      return
    }

    this.check()
  }

  private check(): void {
    if (!this.mine || !this.theirs) {
      return
    }

    const mine = this.mine
    const theirs = this.theirs
    this.show(new DuelResultScene(this.letter, mine, theirs, () => this.replay()))
  }

  private replay(): void {
    if (this.role === 'host') {
      this.startRound(pickLetter())
      return
    }
    this.link.send({ t: 'replay' } satisfies ReplayMessage)
    this.showWaiting("En attente de l'hôte…")
  }

  private showWaiting(text: string): void {
    const waiting = new Container()
    waiting.addChild(new Graphics().rect(0, 0, GAME_WIDTH, GAME_HEIGHT).fill(0x0a0f1e))
    const label = new Text({ text, style: { fontSize: 28, fill: '#ffffff' } })
    label.anchor.set(0.5)
    label.position.set(GAME_WIDTH / 2, GAME_HEIGHT / 2)
    waiting.addChild(label)
    this.show(waiting)
  }

  private show(scene: Container): void {
    if (this.scene) {
      this.view.removeChild(this.scene)
      this.scene.destroy({ children: true })
    }
    this.scene = scene
    this.view.addChild(scene)
  }
}

class DuelResultScene extends Container {
  constructor(letter: string, mine: Answers, theirs: Answers, onReplay: () => void) {
    super()
    this.addChild(new Graphics().rect(0, 0, GAME_WIDTH, GAME_HEIGHT).fill(0x0a0f1e))

    const title = new Text({ text: `Lettre ${letter}`, style: { fontSize: 40, fill: '#ffffff' } })
    title.anchor.set(0.5)
    title.position.set(GAME_WIDTH / 2, 55)
    this.addChild(title)

    const head = new Text({
      text: `Toi ${score(mine)} — ${score(theirs)} Adversaire`,
      style: { fontSize: 26, fill: '#ffd54f' },
    })
    head.anchor.set(0.5)
    head.position.set(GAME_WIDTH / 2, 115)
    this.addChild(head)

    CATEGORIES.forEach((category, index) => {
      const y = 175 + index * 100

      const left = new Text({
        text: `${mark(mine[category])} ${category}\n ${mine[category] || '(vide)'}`,
        style: { fontSize: 20, fill: '#ffffff', wordWrap: true, wordWrapWidth: GAME_WIDTH / 2 - 34 },
      })
      left.position.set(18, y)

      const right = new Text({
        text: `${mark(theirs[category])}\n ${theirs[category] || '(vide)'}`,
        style: { fontSize: 18, fill: '#9fb0e8', wordWrap: true, wordWrapWidth: GAME_WIDTH / 2 - 34 },
      })
      right.position.set(GAME_WIDTH / 2 + 8, y)

      this.addChild(left, right)
    })

    const replay = new Text({ text: '[ Rejouer ]', style: { fontSize: 30, fill: '#81c784' } })
    replay.anchor.set(0.5)
    replay.position.set(GAME_WIDTH / 2, GAME_HEIGHT - 55)
    replay.eventMode = 'static'
    replay.cursor = 'pointer'
    replay.on('pointertap', onReplay)
    this.addChild(replay)
  }
}
