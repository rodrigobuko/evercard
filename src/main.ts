import './style.css';
import { generatePack, loadSeeds, randomSeed, saveSeeds, type Card } from './cards.ts';
import { createMatch, legalActions, play, type Action, type Match } from './match.ts';

const app = document.querySelector<HTMLElement>('#app')!;
let seeds = loadSeeds();
let selectedSeed = seeds.at(-1);
let revealed = false;
let saved = true;
let activeMatch: Match | undefined;
let cpuTimer: number | undefined;
let arena: ReturnType<typeof import('./arena.ts').mountArena>;

function cardMarkup(card: Card, health = card.defense) {
  return `<span class="card-art" style="--hue:${card.hue}"><span aria-hidden="true">✧</span></span>
    <span class="card-name">${card.name}</span>
    <span class="stats"><span aria-label="Attack ${card.attack}">ATK ${card.attack}</span><span aria-label="Defense ${health}">DEF ${health}</span></span>`;
}

function shell(content: string) {
  app.innerHTML = `<header><button class="brand" data-action="home"><span aria-hidden="true">◈</span> EVERCARD</button>
    <nav><button data-action="collection">Collection <small>${seeds.length * 5}</small></button></nav></header>${content}`;
}

function showHome() {
  closeMatch();
  const pack = selectedSeed === undefined ? [] : generatePack(selectedSeed);
  shell(`<section class="hero">
    <div>
      <h1>Evercard</h1>
      <p>Open a pack of five creatures. Choose your cards and face a rival in the arena.</p>
      <div class="actions"><button class="primary" data-action="open">Open a pack <span aria-hidden="true">↗</span></button>
      <button data-action="battle" ${pack.length ? '' : 'disabled'}>Enter the arena</button></div>
      ${saved ? '' : '<p role="status">Browser storage is unavailable. Your packs last for this session.</p>'}
    </div>
    <div class="pack" aria-hidden="true"><i></i><i></i><strong>✧</strong></div>
  </section>
  ${pack.length ? `<section class="pack-results ${revealed ? 'reveal' : ''}"><div class="section-title">
    <h2>${revealed ? 'Pack revealed' : 'Selected pack'}</h2><span>Seed <code>${selectedSeed}</code></span>
    </div><div class="cards">${pack.map(card => `<article class="card">${cardMarkup(card)}</article>`).join('')}</div></section>` : ''}`);
  if (revealed) app.querySelector<HTMLElement>('.pack-results')?.scrollIntoView({ block: 'nearest' });
  revealed = false;
}

function showCollection() {
  closeMatch();
  shell(`<section class="collection"><h1>Collection</h1>
    ${seeds.length ? `<p>Choose a pack to bring its five cards into the arena.</p>
    <div class="collection-list">${[...seeds].reverse().map(seed => `<section><div class="section-title">
      <h2>Pack <code>${seed}</code></h2><button data-action="select" data-seed="${seed}">Use this pack</button></div>
      <div class="cards">${generatePack(seed).map(card => `<article class="card">${cardMarkup(card)}</article>`).join('')}</div>
    </section>`).join('')}</div>` : '<p>Open your first pack to start collecting cards.</p><button class="primary" data-action="open">Open a pack</button>'}</section>`);
}

function closeMatch() {
  window.clearTimeout(cpuTimer);
  activeMatch = undefined;
  arena?.dispose();
  arena = undefined;
}

async function startMatch(seed: number) {
  closeMatch();
  let rivalSeed = randomSeed();
  while (rivalSeed === seed) rivalSeed = randomSeed();
  const match = createMatch(generatePack(seed), generatePack(rivalSeed));
  activeMatch = match;
  shell(`<section class="battle"><div class="section-title"><h1>The Arena</h1><button data-action="home">Leave match</button></div>
    <div class="battlefield"><div class="arena" aria-hidden="true"></div><div class="fighters"></div></div>
    <div class="battle-controls"></div></section>`);
  renderMatch(match);
  try {
    const { mountArena } = await import('./arena.ts');
    if (activeMatch !== match) return;
    arena = mountArena(app.querySelector<HTMLElement>('.arena')!);
    arena?.update(match);
  } catch {
    if (activeMatch === match) app.querySelector('.arena')?.classList.add('arena-fallback');
  }
}

function renderMatch(match: Match) {
  const canAct = match.turn === 'player' && !match.winner;
  const actions = canAct ? legalActions(match) : [];
  const handAction = match.player.active ? 'Replace' : 'Deploy';
  app.querySelector('.fighters')!.innerHTML = (['rival', 'player'] as const).map(side => {
    const { active, life, hand } = match[side];
    return `<section><h2>${side === 'player' ? 'You' : 'Rival'} <strong>${life} HP</strong></h2>
      <p>${active ? `${active.card.name} · ATK ${active.card.attack} · DEF ${active.health}` : 'No active creature'}</p>
      <small>${hand.length} in hand</small></section>`;
  }).join('');
  app.querySelector('.battle-controls')!.innerHTML = `<div class="section-title">
    <h2 role="status">${match.winner ? (match.winner === 'player' ? 'Victory' : 'Defeat') : canAct ? 'Your turn' : 'Rival’s turn'}</h2>
    <div class="actions">${match.winner ? '<button class="primary" data-action="battle">Rematch</button><button data-action="home">Back to menu</button>' :
      `<button class="primary" data-action="attack" ${actions.some(action => action.type === 'attack') ? '' : 'disabled'}>Attack</button>
      ${actions.some(action => action.type === 'pass') ? '<button data-action="pass">Pass</button>' : ''}`}</div></div>
    ${match.winner ? '' : `<h3>Your hand</h3><div class="cards">${match.player.hand.map(({ card, health }, index) =>
      `<button class="card" data-action="${handAction.toLowerCase()}" data-index="${index}" ${canAct ? '' : 'disabled'}>
        ${cardMarkup(card, health)}<span class="card-action">${handAction}</span></button>`).join('') || '<p>Your hand is empty.</p>'}</div>`}
    <h3>Battle log</h3><ol class="log">${match.log.slice(0, 6).map(line => `<li>${line}</li>`).join('') || '<li>Deploy a creature to begin.</li>'}</ol>`;
  arena?.update(match);
}

function playerTurn(action: Action) {
  const match = activeMatch;
  if (!match || match.turn !== 'player' || !play(match, action)) return;
  renderMatch(match);
  if (match.winner) return;
  cpuTimer = window.setTimeout(() => {
    if (activeMatch !== match) return;
    const action = legalActions(match)[0];
    if (action) play(match, action);
    renderMatch(match);
  }, 500);
}

app.addEventListener('click', event => {
  const button = (event.target as HTMLElement).closest<HTMLButtonElement>('button[data-action]');
  if (!button || button.disabled) return;
  switch (button.dataset.action) {
    case 'home': showHome(); break;
    case 'collection': showCollection(); break;
    case 'open': {
      do selectedSeed = randomSeed(); while (seeds.includes(selectedSeed));
      seeds = [...seeds, selectedSeed];
      saved = saveSeeds(seeds);
      revealed = true;
      showHome();
      break;
    }
    case 'select':
      selectedSeed = Number(button.dataset.seed);
      showHome();
      break;
    case 'battle':
      if (selectedSeed !== undefined) void startMatch(selectedSeed);
      break;
    case 'attack': playerTurn({ type: 'attack' }); break;
    case 'pass': playerTurn({ type: 'pass' }); break;
    case 'deploy': playerTurn({ type: 'deploy', index: Number(button.dataset.index) }); break;
    case 'replace': playerTurn({ type: 'replace', index: Number(button.dataset.index) }); break;
  }
});

showHome();
