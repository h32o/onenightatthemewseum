export type Suit = '♠' | '♥' | '♦' | '♣';
export type Rank = 'A' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '10' | 'J' | 'Q' | 'K';

export interface Card { rank: Rank; suit: Suit }

export type Outcome = 'blackjack' | 'win' | 'push' | 'lose' | 'bust';
export interface Settlement { outcome: Outcome; payout: number }

export type Key = 'up' | 'down' | 'left' | 'right' | 'confirm' | 'back';
