# Evercard

Evercard is a browser-based creature card game prototype written in TypeScript, with a Three.js arena and a web interface.

## Run locally

Use Node.js 22.13 or newer.

```sh
npm install
npm run dev
npm test
npm run build
```

Open the local URL printed by Vite. The production build goes to `dist/`.

## First playable scope

1. Open a pack for five creatures. Its 32-bit seed determines the names, attack values, defense values, and card colors. Each card is identified by its pack seed and position.
2. Use the latest pack or choose a previous one in **Collection**. Pack seeds are saved in the current browser.
3. Enter the arena against a rival with five generated cards. Both sides start with 20 life and one active creature slot.
4. Spend one action per turn to deploy a creature, replace your active creature with one from your hand, or attack. Replaced creatures return to hand with their remaining defense. Pass is available when you have no creature to deploy or attack with.
5. Attacks reduce the defender's remaining defense. A creature falls at zero, and excess damage goes to its owner. With an empty opposing slot, the full attack hits life. The match ends when either side reaches zero life.
6. Rematch with the same pack or return to the menu and open another one.

The rival takes the first legal action in a stable order. It attacks whenever it has an active creature, otherwise deploys the first creature in its hand or passes.

## Project layout

- `src/cards.ts` handles seeded generation and local collection persistence.
- `src/match.ts` holds the turn rules and action ordering independently of the browser.
- `src/main.ts` connects the menu, collection, and match screens.
- `src/arena.ts` renders the battlefield and active creatures using Three.js. The match controls remain available if WebGL is unavailable.

## Future scope

- Add deck building across packs and expand the creature and combat systems.
- Add server-authoritative multiplayer using the existing action model.
- Explore player accounts and durable, verifiable card ownership. In this prototype, the collection belongs to the current browser profile.
