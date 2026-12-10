import type { Card } from './cards.ts';

type Side = 'player' | 'rival';
type Creature = { card: Card; health: number };
type Fighter = { life: number; hand: Creature[]; active: Creature | null };
export type Action = { type: 'deploy' | 'replace'; index: number } | { type: 'attack' | 'pass' };

export interface Match {
  player: Fighter;
  rival: Fighter;
  turn: Side;
  winner: Side | null;
  log: string[];
}

export function createMatch(player: Card[], rival: Card[]): Match {
  const fighter = (cards: Card[]): Fighter => ({
    life: 20,
    hand: cards.map(card => ({ card, health: card.defense })),
    active: null,
  });
  return { player: fighter(player), rival: fighter(rival), turn: 'player', winner: null, log: [] };
}

export function legalActions(match: Match): Action[] {
  if (match.winner) return [];
  const { active, hand } = match[match.turn];
  const actions: Action[] = hand.map((_, index) => ({ type: active ? 'replace' : 'deploy', index }));
  if (active) actions.unshift({ type: 'attack' });
  if (!actions.length) actions.push({ type: 'pass' });
  return actions;
}

export function play(match: Match, action: Action): boolean {
  if (!legalActions(match).some(legal => legal.type === action.type &&
    (!('index' in action) || ('index' in legal && legal.index === action.index)))) return false;

  const other = match.turn === 'player' ? 'rival' : 'player';
  const current = match[match.turn];
  const opponent = match[other];
  const actor = match.turn === 'player' ? 'You' : 'The rival';
  let message: string;

  if ('index' in action) {
    const [creature] = current.hand.splice(action.index, 1);
    const previous = current.active;
    current.active = creature;
    if (previous) current.hand.push(previous);
    message = previous
      ? `${actor} replaced ${previous.card.name} with ${creature.card.name}.`
      : `${actor} deployed ${creature.card.name}.`;
  } else if (action.type === 'attack' && current.active) {
    const { card } = current.active;
    const target = opponent.active;
    const damage = Math.max(0, card.attack - (target?.health ?? 0));
    if (target) {
      target.health -= card.attack;
      if (target.health <= 0) opponent.active = null;
    }
    opponent.life = Math.max(0, opponent.life - damage);
    message = target
      ? `${card.name} hit ${target.card.name} for ${card.attack}.${opponent.active ? '' : ' The defender fell.'}${damage ? ` ${damage} excess damage hit life.` : ''}`
      : `${card.name} dealt ${damage} damage to life.`;
  } else {
    message = `${actor} passed.`;
  }

  match.log.unshift(message);
  if (opponent.life === 0) match.winner = match.turn;
  else match.turn = other;
  return true;
}
