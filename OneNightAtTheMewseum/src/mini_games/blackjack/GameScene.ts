import { Assets, Container, Graphics, Rectangle, Sprite, Text } from 'pixi.js';
import type { Texture } from 'pixi.js';
import type { Card, Key, Outcome } from './types';
import {
  BETS, BOTTOM_SAFE, CARD_W, DEALER_DELAY, DEAL_DELAY, DECKS, GAME_HEIGHT, GAME_WIDTH,
  RESHUFFLE_BELOW, START_BANKROLL, TOP_SAFE,
} from './config';
import { createShoe, dealerShouldHit, handValue, isBlackjack, settle } from './logic';
import { CardView } from './CardView';
import { Button } from './Button';

type Phase = 'bet' | 'dealing' | 'player' | 'dealer' | 'result';
interface Timer { t: number; fn: () => void }
interface ButtonDef { label: string; enabled?: boolean; run: () => void }

const TABLE_IMAGE = '/blackjack/table.jpg';   // fichier dans public/blackjack/

const DEALER_Y = 150;
const PLAYER_Y = 430;
const BUTTON_H = 46;
const BUTTON_TOP = GAME_HEIGHT - BOTTOM_SAFE - 22 - BUTTON_H;

const txt = (text: string, size: number, fill: string | number, bold = false) =>
  new Text({ text, style: { fill, fontSize: size, fontWeight: bold ? '700' : '400' } });

export class GameScene extends Container {
  private shoe: Card[] = createShoe(DECKS);
  private bankroll = START_BANKROLL;
  private bet = BETS[1];
  private wager = 0;
  private phase: Phase = 'bet';
  private holeHidden = false;

  private player: Card[] = [];
  private dealer: Card[] = [];
  private playerViews: CardView[] = [];
  private dealerViews: CardView[] = [];

  private timers: Timer[] = [];
  private buttons: Button[] = [];
  private selected = 0;
  private keyboardMode = false;

  private cardsLayer = new Container();
  private buttonsLayer = new Container();
  private bankText = txt('', 16, '#ffffff', true);
  private betText = txt('', 16, '#ffd54f', true);
  private dealerTotal = txt('', 18, '#ffffff', true);
  private playerTotal = txt('', 18, '#ffffff', true);
  private message = txt('', 26, 0xffffff, true);

  constructor() {
    super();
    // fond uni (visible le temps que l'image charge, ou si elle est introuvable)
    this.addChild(new Graphics().rect(0, 0, GAME_WIDTH, GAME_HEIGHT).fill(0x0d5c3a));
    this.loadTableImage();

    const dealerLabel = txt('CROUPIER', 11, '#9fd8bd');
    dealerLabel.anchor.set(0.5);
    dealerLabel.position.set(GAME_WIDTH / 2, 100);
    const playerLabel = txt('JOUEUR', 11, '#9fd8bd');
    playerLabel.anchor.set(0.5);
    playerLabel.position.set(GAME_WIDTH / 2, 372);

    this.dealerTotal.anchor.set(0.5);
    this.dealerTotal.position.set(GAME_WIDTH / 2, 207);
    this.playerTotal.anchor.set(0.5);
    this.playerTotal.position.set(GAME_WIDTH / 2, 487);
    this.message.anchor.set(0.5);
    this.message.position.set(GAME_WIDTH / 2, 318);

    this.bankText.position.set(16, TOP_SAFE + 10);
    this.betText.anchor.set(1, 0);
    this.betText.position.set(GAME_WIDTH - 16, TOP_SAFE + 10);

    this.addChild(
      dealerLabel, playerLabel, this.dealerTotal, this.playerTotal, this.message,
      this.cardsLayer, this.buttonsLayer, this.bankText, this.betText,
    );

    // le toucher / la souris masque la sélection clavier
    this.eventMode = 'static';
    this.hitArea = new Rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT);
    this.on('pointerdown', () => { this.keyboardMode = false; });

    this.enterBet();
  }

  /** Image de table : recadrée pour couvrir tout l'écran, placée juste au-dessus du fond uni. */
  private loadTableImage() {
    Assets.load<Texture>(TABLE_IMAGE)
      .then((tex) => {
        if (this.destroyed) return;
        const s = Math.max(GAME_WIDTH / tex.width, GAME_HEIGHT / tex.height);
        const bg = new Sprite(tex);
        bg.anchor.set(0.5);
        bg.position.set(GAME_WIDTH / 2, GAME_HEIGHT / 2);
        bg.scale.set(s);
        this.addChildAt(bg, 1);
      })
      .catch((e) => console.warn('Fond du blackjack introuvable :', TABLE_IMAGE, e));
  }

  // --- Boucle et entrées --------------------------------------------------

  update(dtMs: number) {
    for (const t of this.timers) t.t -= dtMs;
    const due = this.timers.filter((t) => t.t <= 0);
    if (due.length) {
      this.timers = this.timers.filter((t) => t.t > 0);
      for (const t of due) t.fn();
    }
    for (const c of this.cardsLayer.children) (c as CardView).update(dtMs);
    this.buttons.forEach((b, i) => b.setHighlight(this.keyboardMode && i === this.selected));
  }

  /** Retourne false pour « retour » : le téléphone ramène alors à l'accueil. */
  nav(key: Key): boolean {
    if (key === 'back') return false;
    this.keyboardMode = true;
    const n = this.buttons.length;

    if (key === 'left' && n) this.selected = Math.max(0, this.selected - 1);
    else if (key === 'right' && n) this.selected = Math.min(n - 1, this.selected + 1);
    else if (this.phase === 'bet' && key === 'up') this.changeBet(1);
    else if (this.phase === 'bet' && key === 'down') this.changeBet(-1);
    else if (key === 'confirm') this.buttons[this.selected]?.tap();
    return true;
  }

  private after(ms: number, fn: () => void) { this.timers.push({ t: ms, fn }); }

  // --- Affichage ----------------------------------------------------------

  private say(text: string, color: number = 0xffffff) {
    this.message.text = text;
    this.message.style.fill = color;
  }

  private updateHud() {
    this.bankText.text = `💰 ${this.bankroll}`;
    this.betText.text = `Mise : ${this.phase === 'bet' ? this.bet : this.wager}`;
  }

  private fmt(hand: Card[]): string {
    const v = handValue(hand);
    return v.soft && v.total < 21 ? `${v.total - 10} / ${v.total}` : String(v.total);
  }

  private refreshTotals() {
    this.playerTotal.text = this.player.length ? this.fmt(this.player) : '';
    if (!this.dealer.length) this.dealerTotal.text = '';
    else if (this.holeHidden) this.dealerTotal.text = `${handValue(this.dealer.slice(0, 1)).total} + ?`;
    else this.dealerTotal.text = this.fmt(this.dealer);
  }

  private layoutHand(views: CardView[], y: number) {
    const n = views.length;
    const step = n <= 1 ? 0 : Math.min(CARD_W * 0.7, (GAME_WIDTH - 40 - CARD_W) / (n - 1));
    const total = CARD_W + step * (n - 1);
    const startX = (GAME_WIDTH - total) / 2 + CARD_W / 2;
    views.forEach((v, i) => v.moveTo(startX + i * step, y));
  }

  private addCard(toPlayer: boolean, faceUp: boolean) {
    const card = this.shoe.pop() as Card;
    const hand = toPlayer ? this.player : this.dealer;
    const views = toPlayer ? this.playerViews : this.dealerViews;
    hand.push(card);
    const v = new CardView(card, faceUp);
    this.cardsLayer.addChild(v);
    views.push(v);
    this.layoutHand(views, toPlayer ? PLAYER_Y : DEALER_Y);
    this.refreshTotals();
  }

  private clearTable() {
    for (const c of this.cardsLayer.removeChildren()) c.destroy({ children: true });
    this.player = [];
    this.dealer = [];
    this.playerViews = [];
    this.dealerViews = [];
    this.holeHidden = false;
    this.refreshTotals();
  }

  private setButtons(defs: ButtonDef[], selected = 0) {
    for (const c of this.buttonsLayer.removeChildren()) c.destroy({ children: true });
    this.buttons = [];
    this.selected = Math.min(selected, Math.max(0, defs.length - 1));
    const gap = 10;
    const w = (GAME_WIDTH - 32 - gap * (defs.length - 1)) / defs.length;
    defs.forEach((d, i) => {
      const b = new Button(d.label, w, BUTTON_H, d.enabled !== false, () => {
        this.selected = i;
        this.after(0, d.run);   // différé : on ne détruit pas un bouton pendant son propre clic
      });
      b.position.set(16 + i * (w + gap), BUTTON_TOP);
      this.buttonsLayer.addChild(b);
      this.buttons.push(b);
    });
  }

  // --- Mise ---------------------------------------------------------------

  private maxBetIndex(): number {
    let m = 0;
    BETS.forEach((b, i) => { if (b <= this.bankroll) m = i; });
    return m;
  }

  private showBetButtons(selected: number) {
    const idx = BETS.indexOf(this.bet);
    this.setButtons([
      { label: '−', enabled: idx > 0, run: () => this.changeBet(-1) },
      { label: 'JOUER', run: () => this.startRound() },
      { label: '+', enabled: idx < this.maxBetIndex(), run: () => this.changeBet(1) },
    ], selected);
  }

  private changeBet(dir: number) {
    const idx = Math.max(0, Math.min(this.maxBetIndex(), BETS.indexOf(this.bet) + dir));
    this.bet = BETS[idx];
    this.updateHud();
    this.showBetButtons(this.selected);
  }

  private enterBet() {
    this.phase = 'bet';
    this.clearTable();

    if (this.bankroll < BETS[0]) {
      this.updateHud();
      this.say('Plus de jetons !', 0xff8a80);
      this.setButtons([{ label: 'RECOMMENCER', run: () => { this.bankroll = START_BANKROLL; this.enterBet(); } }]);
      return;
    }
    this.bet = BETS[Math.max(0, Math.min(BETS.indexOf(this.bet), this.maxBetIndex()))];
    this.updateHud();
    this.say('Place ta mise');
    this.showBetButtons(1);
  }

  // --- Déroulement d'une manche ------------------------------------------

  private startRound() {
    if (this.phase !== 'bet') return;
    if (this.shoe.length < RESHUFFLE_BELOW) this.shoe = createShoe(DECKS);
    this.bankroll -= this.bet;
    this.wager = this.bet;
    this.phase = 'dealing';
    this.holeHidden = true;
    this.say('');
    this.setButtons([]);
    this.updateHud();

    this.after(0, () => this.addCard(true, true));
    this.after(DEAL_DELAY, () => this.addCard(false, true));
    this.after(DEAL_DELAY * 2, () => this.addCard(true, true));
    this.after(DEAL_DELAY * 3, () => this.addCard(false, false));
    this.after(DEAL_DELAY * 4, () => this.afterDeal());
  }

  private afterDeal() {
    if (isBlackjack(this.player) || isBlackjack(this.dealer)) {
      this.after(DEALER_DELAY, () => this.finish());
      return;
    }
    this.phase = 'player';
    this.showPlayerButtons(0);
  }

  private showPlayerButtons(selected: number) {
    const canDouble = this.player.length === 2 && this.bankroll >= this.wager;
    this.setButtons([
      { label: 'TIRER', run: () => this.hit() },
      { label: 'RESTER', run: () => this.stand() },
      { label: 'DOUBLER', enabled: canDouble, run: () => this.doubleDown() },
    ], selected);
  }

  private hit() {
    if (this.phase !== 'player') return;
    this.addCard(true, true);
    const total = handValue(this.player).total;
    if (total > 21) {
      this.phase = 'dealer';
      this.setButtons([]);
      this.after(DEALER_DELAY, () => this.finish());
    } else if (total === 21) {
      this.stand();
    } else {
      this.showPlayerButtons(this.selected);
    }
  }

  private stand() {
    if (this.phase !== 'player') return;
    this.phase = 'dealer';
    this.setButtons([]);
    this.reveal();
    this.after(DEALER_DELAY, () => this.dealerStep());
  }

  private doubleDown() {
    if (this.phase !== 'player' || this.player.length !== 2 || this.bankroll < this.wager) return;
    this.bankroll -= this.wager;
    this.wager *= 2;
    this.updateHud();
    this.setButtons([]);
    this.addCard(true, true);
    if (handValue(this.player).total > 21) {
      this.phase = 'dealer';
      this.after(DEALER_DELAY, () => this.finish());
    } else {
      this.after(DEALER_DELAY, () => this.stand());
    }
  }

  private reveal() {
    if (!this.holeHidden) return;
    this.holeHidden = false;
    this.dealerViews[1]?.flip();
    this.refreshTotals();
  }

  private dealerStep() {
    if (dealerShouldHit(this.dealer)) {
      this.addCard(false, true);
      this.after(DEALER_DELAY, () => this.dealerStep());
    } else {
      this.after(300, () => this.finish());
    }
  }

  private finish() {
    this.phase = 'result';
    this.reveal();

    const { outcome, payout } = settle(this.player, this.dealer, this.wager);
    this.bankroll += payout;
    const net = payout - this.wager;

    const texts: Record<Outcome, [string, number]> = {
      blackjack: [`BLACKJACK ! +${net}`, 0xffd54f],
      win: [`Gagné ! +${net}`, 0x9be37a],
      push: ['Égalité', 0xffffff],
      lose: [`Perdu −${this.wager}`, 0xff8a80],
      bust: [`Bust ! −${this.wager}`, 0xff8a80],
    };
    const [text, color] = texts[outcome];
    this.say(text, color);
    this.updateHud();
    this.setButtons([{ label: 'MANCHE SUIVANTE', run: () => this.enterBet() }]);
  }
}
