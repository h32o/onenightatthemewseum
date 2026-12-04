import type { Rank, Suit } from './types';

export const GAME_WIDTH = 360;
export const GAME_HEIGHT = 640;
export const TOP_SAFE = 28;      // barre d'état du téléphone
export const BOTTOM_SAFE = 24;   // barre home du téléphone

export const START_BANKROLL = 500;
export const BETS = [10, 20, 50, 100, 200];
export const DECKS = 4;
export const RESHUFFLE_BELOW = 30;
export const BLACKJACK_PAYOUT = 2.5;   // mise rendue + 3:2

export const SUITS: Suit[] = ['♠', '♥', '♦', '♣'];
export const RANKS: Rank[] = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];

export const CARD_W = 58;
export const CARD_H = 84;
export const DEAL_DELAY = 350;     // ms entre deux cartes distribuées
export const DEALER_DELAY = 600;   // ms entre deux actions du croupier
