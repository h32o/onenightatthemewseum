import { Container, Graphics, Text } from 'pixi.js'
import type { NavKey, PhoneScreen } from '../../phone/phoneGui/types'
import { GameScene } from './GameScene'
import { computeScore, pickLetter } from './logic'
import { CATEGORIES, GAME_HEIGHT, GAME_WIDTH } from './config'
import { petitBacHost } from './host'
import type { Answers, Validations } from './types'
import type { Link } from '../../net/link'

export type DuelRole = 'host' | 'guest'

export interface DuelValidations {
  host: Validations
  guest: Validations
}

interface LetterMessage { t: 'letter'; letter: string }
interface AnswersMessage { t: 'answers'; answers: Answers }
interface ReplayMessage { t: 'replay' }
interface ValidationsMessage { t: 'validations'; validations: DuelValidations }

type Message = LetterMessage | AnswersMessage | ReplayMessage | ValidationsMessage

const COLUMN_W = (GAME_WIDTH - 44) / 2
const ROW_H = 86
const ROW_GAP = 10
const ROWS_TOP = 162

const emptyValidations = (): Validations =>
  Object.fromEntries(CATEGORIES.map((category) => [category, false]))

const mark = (valid: boolean): string => (valid ? '✅' : '❌')

const other = (role: DuelRole): DuelRole => (role === 'host' ? 'guest' : 'host')

export class PetitBacDuel implements PhoneScreen {
  view = new Container()
  private role: DuelRole
  private link: Link
  private letter = ''
  private mine: Answers | null = null
  private theirs: Answers | null = null
  private scene: Container | null = null
  private result: DuelResultScene | null = null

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
    if (message.t === 'validations' && this.role === 'guest') {
      this.result?.setValidations(message.validations)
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
    this.result = null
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

    const host = this.role === 'host' ? this.mine : this.theirs
    const guest = this.role === 'host' ? this.theirs : this.mine

    const result = new DuelResultScene(
      this.letter,
      host,
      guest,
      this.role,
      (validations) =>
        this.link.send({ t: 'validations', validations } satisfies ValidationsMessage),
      () => this.replay(),
    )

    this.result = result
    this.show(result)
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
      if (this.scene === this.result) this.result = null
      this.view.removeChild(this.scene)
      this.scene.destroy({ children: true })
    }
    this.scene = scene
    this.view.addChild(scene)
  }
}

class DuelResultScene extends Container {
  private host: Answers
  private guest: Answers
  private role: DuelRole
  private validations: DuelValidations = { host: emptyValidations(), guest: emptyValidations() }
  private onValidate: (validations: DuelValidations) => void
  private score: Text
  private cells: { key: DuelRole; category: string; value: Text; backdrop: Graphics }[] = []

  constructor(
    letter: string,
    host: Answers,
    guest: Answers,
    role: DuelRole,
    onValidate: (validations: DuelValidations) => void,
    onReplay: () => void,
  ) {
    super()
    this.host = host
    this.guest = guest
    this.role = role
    this.onValidate = onValidate

    this.addChild(new Graphics().rect(0, 0, GAME_WIDTH, GAME_HEIGHT).fill(0x0a0f1e))

    const title = new Text({ text: `Lettre ${letter}`, style: { fontSize: 38, fill: '#ffffff' } })
    title.anchor.set(0.5)
    title.position.set(GAME_WIDTH / 2, 50)
    this.addChild(title)

    this.score = new Text({ text: '', style: { fontSize: 25, fill: '#ffd54f' } })
    this.score.anchor.set(0.5)
    this.score.position.set(GAME_WIDTH / 2, 102)
    this.addChild(this.score)

    for (const header of [
      { text: 'Toi', x: 18 + COLUMN_W / 2 },
      { text: 'Adversaire', x: 26 + COLUMN_W + COLUMN_W / 2 },
    ]) {
      const label = new Text({ text: header.text, style: { fontSize: 15, fill: '#8fa2d8' } })
      label.anchor.set(0.5)
      label.position.set(header.x, 136)
      this.addChild(label)
    }

    const youKey = role
    const themKey = other(role)
    const you = youKey === 'host' ? host : guest
    const them = themKey === 'host' ? host : guest

    CATEGORIES.forEach((category, index) => {
      const y = ROWS_TOP + index * (ROW_H + ROW_GAP)
      this.addCell(youKey, category, you[category], 18, y)
      this.addCell(themKey, category, them[category], 26 + COLUMN_W, y)
    })

    const hint = new Text({
      text: role === 'host' ? 'Touche une réponse pour la valider' : "L'hôte valide les réponses",
      style: { fontSize: 15, fill: '#8fa2d8' },
    })
    hint.anchor.set(0.5)
    hint.position.set(GAME_WIDTH / 2, GAME_HEIGHT - 92)
    this.addChild(hint)

    const replay = new Text({ text: '[ Rejouer ]', style: { fontSize: 30, fill: '#81c784' } })
    replay.anchor.set(0.5)
    replay.position.set(GAME_WIDTH / 2, GAME_HEIGHT - 46)
    replay.eventMode = 'static'
    replay.cursor = 'pointer'
    replay.on('pointertap', onReplay)
    this.addChild(replay)

    this.refresh()
  }

  setValidations(validations: DuelValidations): void {
    this.validations = { host: { ...validations.host }, guest: { ...validations.guest } }
    this.refresh()
  }

  private addCell(key: DuelRole, category: string, answer: string, x: number, y: number): void {
    const backdrop = new Graphics()
      .roundRect(0, 0, COLUMN_W, ROW_H, 12)
      .fill({ color: 0x141d38, alpha: 0.95 })

    const label = new Text({ text: category, style: { fontSize: 13, fill: '#8fa2d8' } })
    label.position.set(10, 6)

    const value = new Text({
      text: answer || '(vide)',
      style: { fontSize: 17, fill: '#ffffff', wordWrap: true, wordWrapWidth: COLUMN_W - 20 },
    })
    value.position.set(10, 25)

    const cell = new Container()
    cell.position.set(x, y)
    cell.addChild(backdrop, label, value)

    if (this.role === 'host') {
      cell.eventMode = 'static'
      cell.cursor = 'pointer'
      cell.on('pointertap', () => this.toggle(key, category))
    }

    this.cells.push({ key, category, value, backdrop })
    this.addChild(cell)
  }

  private toggle(key: DuelRole, category: string): void {
    this.validations[key][category] = !this.validations[key][category]
    this.refresh()
    this.onValidate({
      host: { ...this.validations.host },
      guest: { ...this.validations.guest },
    })
  }

  private refresh(): void {
    for (const cell of this.cells) {
      const answer = (cell.key === 'host' ? this.host : this.guest)[cell.category]
      const valid = this.validations[cell.key][cell.category] === true
      cell.value.text = `${mark(valid)} ${answer || '(vide)'}`
      cell.backdrop.alpha = valid ? 1 : 0.55
    }

    const them = other(this.role)
    this.score.text = `Toi ${computeScore(this.validations[this.role])} — ${computeScore(
      this.validations[them],
    )} Adversaire`
  }
}
