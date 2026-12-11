const origins = ['Ash', 'Frost', 'Dusk', 'Ember', 'Storm', 'Grove', 'Moon', 'Gilded'];
const creatures = ['Drake', 'Warden', 'Moth', 'Wolf', 'Golem', 'Wyrm', 'Raven', 'Stag'];

export interface Card {
  readonly id: string;
  readonly name: string;
  readonly attack: number;
  readonly defense: number;
  readonly hue: number;
}

export function generatePack(seed: number): Card[] {
  let state = seed >>> 0;
  function roll(limit: number) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return Math.floor((state / 2 ** 32) * limit);
  }

  return Array.from({ length: 5 }, (_, index) => ({
    id: `${seed >>> 0}-${index}`,
    name: `${origins[roll(origins.length)]} ${creatures[roll(creatures.length)]}`,
    attack: 2 + roll(5),
    defense: 3 + roll(6),
    hue: roll(360),
  }));
}

export const randomSeed = () => crypto.getRandomValues(new Uint32Array(1))[0];

const storageKey = 'evercard.pack-seeds.v1';

export function loadSeeds(): number[] {
  try {
    const data: unknown = JSON.parse(localStorage.getItem(storageKey) ?? '[]');
    return Array.isArray(data)
      ? [...new Set(data.filter((seed): seed is number =>
          Number.isInteger(seed) && seed >= 0 && seed <= 0xffffffff))]
      : [];
  } catch {
    return [];
  }
}

export function saveSeeds(seeds: number[]): boolean {
  try {
    localStorage.setItem(storageKey, JSON.stringify(seeds));
    return true;
  } catch {
    return false;
  }
}
