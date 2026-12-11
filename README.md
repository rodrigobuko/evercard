# Evercard

Evercard is a browser-based creature card game in a TypeScript monorepo. The frontend uses Vite and Three.js. The NestJS backend handles accounts and sessions with Prisma and PostgreSQL.

## Run locally

Use Node.js 22.13 or newer, npm, and Docker Compose.

```sh
npm install
npm run dev
```

Open the local URL printed by Vite. The game and collection work from the frontend on their own.

To run the local account API, open a second terminal at the repository root.

```sh
cp -n apps/backend/.env.example apps/backend/.env
docker compose up -d --wait postgres
npm run db:migrate
npm run dev:api
```

The API listens at `http://127.0.0.1:3000/api`. PostgreSQL runs in Docker and persists data in the `postgres-data` volume. To browse its tables, run `npm run db:studio` and open `http://localhost:5555`. Keep Studio local because it can read and edit database records. Use `docker compose down` to stop PostgreSQL while keeping its data.

## Account API

Registration and login accept JSON with `email` and `password` and return a public user profile, a session token, and its expiration. Sessions last 24 hours. Passwords and session tokens are hashed before storage. The API is available independently of the game UI, and packs still belong to the browser profile.

| Method | Path | Request |
| --- | --- | --- |
| POST | `/api/auth/register` | Email and password |
| POST | `/api/auth/login` | Email and password |
| GET | `/api/auth/me` | Bearer token |
| POST | `/api/auth/logout` | Bearer token |

```sh
curl -sS http://127.0.0.1:3000/api/auth/register \
  -H 'Content-Type: application/json' \
  -d '{"email":"player@example.com","password":"local-demo-password"}'

curl -sS http://127.0.0.1:3000/api/auth/me \
  -H 'Authorization: Bearer REPLACE_WITH_RETURNED_TOKEN'
```

Run `npm test` to execute the workspace tests and `npm run build` to build both apps.

## First playable scope

1. Open a pack for five creatures. Its 32-bit seed determines the names, attack values, defense values, and card colors. Each card is identified by its pack seed and position.
2. Use the latest pack or choose a previous one in **Collection**. Pack seeds are saved in the current browser.
3. Enter the arena against a rival with five generated cards. Both sides start with 20 life and one active creature slot.
4. Spend one action per turn to deploy a creature, replace your active creature with one from your hand, or attack. Replaced creatures return to hand with their remaining defense. Pass is available when you have no creature to deploy or attack with.
5. Attacks reduce the defender's remaining defense. A creature falls at zero, and excess damage goes to its owner. With an empty opposing slot, the full attack hits life. The match ends when either side reaches zero life.
6. Rematch with the same pack or return to the menu and open another one.

The rival takes the first legal action in a stable order. It attacks whenever it has an active creature, otherwise deploys the first creature in its hand or passes.

## Project layout

- `apps/frontend` contains the game engine, menu, local collection, and Three.js arena.
- `apps/backend` contains the NestJS API, Prisma schema, and database migrations.
- `compose.yaml` starts the local PostgreSQL database.

## Future scope

- Add deck building across packs and expand the creature and combat systems.
- Add server-authoritative multiplayer using the existing action model.
- Explore player accounts and durable, verifiable card ownership. In this prototype, the collection belongs to the current browser profile.

## License

Evercard is available under the [MIT License](LICENSE).
