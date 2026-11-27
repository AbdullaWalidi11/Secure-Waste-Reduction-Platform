export interface BadgeTier {
  name: string;
  minPoints: number;
  nextThreshold: number | null;
  colorClass: string;
  emoji: string;
}

const BADGE_TIERS: BadgeTier[] = [
  {
    name: 'Fidan (Seedling)',
    minPoints: 0,
    nextThreshold: 200,
    colorClass: 'bg-lime-100 text-lime-800 border-lime-300',
    emoji: '🌱',
  },
  {
    name: 'Çevre Bilinçli',
    minPoints: 200,
    nextThreshold: 500,
    colorClass: 'bg-emerald-100 text-emerald-800 border-emerald-300',
    emoji: '♻️',
  },
  {
    name: 'Yeşil Koruyucu',
    minPoints: 500,
    nextThreshold: 1000,
    colorClass: 'bg-teal-100 text-teal-800 border-teal-300',
    emoji: '🌿',
  },
  {
    name: 'Eko-Savaşçı',
    minPoints: 1000,
    nextThreshold: 2500,
    colorClass: 'bg-sky-100 text-sky-800 border-sky-300',
    emoji: '⚔️',
  },
  {
    name: 'Gezegen Savunucusu',
    minPoints: 2500,
    nextThreshold: 5000,
    colorClass: 'bg-indigo-100 text-indigo-800 border-indigo-300',
    emoji: '🌍',
  },
  {
    name: 'Sıfır Atık Şampiyonu',
    minPoints: 5000,
    nextThreshold: null,
    colorClass: 'bg-amber-100 text-amber-800 border-amber-300',
    emoji: '🏆',
  },
];

export function getBadgeForPoints(points: number): BadgeTier {
  let current = BADGE_TIERS[0];
  for (const tier of BADGE_TIERS) {
    if (points >= tier.minPoints) {
      current = tier;
    }
  }
  return current;
}