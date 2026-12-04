import type { Card, Rank, Settlement } from './types';
import { BLACKJACK_PAYOUT, RANKS, SUITS } from './config';

export function createShoe(decks: number, rand: () => number = Math.random): Card[] {
  const cards: Card[] = [];
  for (let d = 0; d < decks; d++) {
    for (const suit of SUITS) for (const rank of RANKS) cards.push({ rank, suit });
  }
  for (let i = cards.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }
  return cards;
}

const points = (r: Rank): number => (r === 'A' ? 11 : r === 'J' || r === 'Q' || r === 'K' ? 10 : Number(r));

export function handValue(hand: Card[]): { total: number; soft: boolean } {
  let total = 0;
  let aces = 0;
  for (const c of hand) {
    total += points(c.rank);
    if (c.rank === 'A') aces++;
  }
  while (total > 21 && aces > 0) { total -= 10; aces--; }
  return { total, soft: aces > 0 };
}

export const isBlackjack = (hand: Card[]): boolean => hand.length === 2 && handValue(hand).total === 21;

/** Le croupier tire jusqu'à 17 et reste sur tous les 17. */
export const dealerShouldHit = (hand: Card[]): boolean => handValue(hand).total < 17;

/** `payout` = ce qui revient au joueur, mise comprise. */
export function settle(player: Card[], dealer: Card[], wager: number): Settlement {
  const p = handValue(player).total;
  const d = handValue(dealer).total;
  const pBJ = isBlackjack(player);
  const dBJ = isBlackjack(dealer);

  if (pBJ && dBJ) return { outcome: 'push', payout: wager };
  if (pBJ) return { outcome: 'blackjack', payout: Math.floor(wager * BLACKJACK_PAYOUT) };
  if (dBJ) return { outcome: 'lose', payout: 0 };
  if (p > 21) return { outcome: 'bust', payout: 0 };
  if (d > 21 || p > d) return { outcome: 'win', payout: wager * 2 };
  if (p === d) return { outcome: 'push', payout: wager };
  return { outcome: 'lose', payout: 0 };
}
