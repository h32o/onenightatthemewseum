
export interface Weather { icon: string; temp: number; label: string }

export const phoneInfo = {
  weather: { icon: '🌚', temp: 12, label: 'Nuit dégagée' } as Weather,
  now: (): Date => new Date(),
};
