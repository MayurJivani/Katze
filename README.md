<div align="center">

<img src=".github/assets/katze.jpg" alt="Katze home screen: 'Three live cats. One dead one.' headline, a name field with Open a table, I have a code and How to play buttons, and four painted cat coasters" width="100%">

# Katze

**Multiplayer Skull, themed as Schrodinger's cat. Put a box down, lie about it.**

[Play it](https://katze.futile.studio) · [How it works](HOW-IT-WORKS.md) · [Futile Studio](https://futile.studio)

[![live](https://img.shields.io/badge/live-katze.futile.studio-0e1117?style=flat-square&labelColor=0b0b0b)](https://katze.futile.studio)
![React](https://img.shields.io/badge/React-19-0b0b0b?style=flat-square&logo=react)
![three.js](https://img.shields.io/badge/three.js-0.186-0b0b0b?style=flat-square&logo=threedotjs)
![Express](https://img.shields.io/badge/Express-5-0b0b0b?style=flat-square&logo=express)
![last commit](https://img.shields.io/github/last-commit/MayurJivani/Katze?style=flat-square&labelColor=0b0b0b&color=0e1117)

</div>

> **Futile Studio** · game · live since Oct 2026

## Overview

Katze is [Skull](https://en.wikipedia.org/wiki/Skull_(card_game)) with cats. Everyone gets four closed
boxes: three hold a live cat, one holds a dead one, and nobody finds out which is which until a box
is opened. Put a box down, lie about it, then bet how many boxes you can open before someone finds
the dead cat. Two fish wins the table.

Two to six players, one phone each, no account and no install. Each player gets a painted mat and a
set of coasters in their own house colours, rendered as real objects on a 3D table.

## How to play

1. Open a table, then send the link or show the QR code. A link with `?code=` (and optionally
   `?name=`) drops people straight into the room.
2. Everyone puts one box down face down, then takes turns adding more or opening the bidding.
3. A bid says: I can open that many boxes without finding the dead cat. Raise or pass. The last
   player still bidding has to do the opening.
4. You open boxes by hand, one at a time, by clicking a pile. Your own shelf goes first, then anyone
   else's.
5. All live cats and you take a fish. Two fish wins the table.
6. Find the dead cat and you lose one of your boxes for good. Out of boxes, out of the game. The
   last player still holding cats also wins.

There is a "How to play" walkthrough on the home screen too. The host can remove a player, which
collects the table and redeals the round.

## Stack

- React 19 + Vite, three.js for the table, Motion, `qrcode` for the invite
- Express 5 + `ws` for the relay
- npm workspaces: `apps/web` and `apps/server`
- No database: rooms live in memory and die with the process

## Architecture

The relay is the referee. Clients send intent and render what comes back. The rules live in
`apps/server/src/services/game.js` as a pure state machine with no network or clock in it, and the
state each socket receives is redacted for that player, so a face-down box is not in the payload at
all.

A phone that sleeps mid-hand rejoins its own seat with a `playerId` kept in `localStorage`. A
disconnected seat is held for five minutes, then folded so one closed tab cannot freeze the table.

All the meshes and art are made in code at runtime, nothing is imported.
[HOW-IT-WORKS.md](HOW-IT-WORKS.md) covers the rules engine, the redaction, reconnects and the table.

## Running it locally

Needs Node 22.12 or newer.

```bash
npm install && npm run dev
```

The web app comes up on `http://localhost:5178` and the relay on `:4331`. Both listen on 0.0.0.0, so
phones on the same network can join using the address the dev script prints.

```bash
npm test
```

Runs the rules engine tests (bidding gates, the bid ceiling, the own-shelf-first reveal order,
elimination, the reveal that stays on the table between rounds, that no player is ever told what is
inside another player's box, and that a seat id seen on the table cannot take that seat), a socket
test against the real relay, and the table layout tests.

For a production build, `npm run build` then `npm start`: the relay serves the built site and the
WebSocket on one port.

## Configuration

| Variable | Used by | Purpose |
| --- | --- | --- |
| `RELAY_PORT` | server | Port the relay listens on. Defaults to `4331`. |
| `RELAY_URL` | Vite dev server | Where the dev server proxies the relay. Defaults to `http://localhost:4331`. |

## Deploy

A push to `main` builds the Docker image (`.github/workflows/image.yml`) and Coolify runs it from
`deploy/compose.yaml`. On a rebuilt box, `./deploy/deploy.sh` installs the Caddy site block
(`deploy/katze.caddy`) and only reloads Caddy when it actually changed. `docker-compose.yml` builds
and runs the same container locally on `127.0.0.1:4331`.

## Licence

No licence file yet, all rights reserved.

---

<p align="center">
  <a href="https://futile.studio"><img src="https://raw.githubusercontent.com/MayurJivani/MayurJivani/main/assets/futile-studio.png" alt="futile.studio" width="180"></a>
  <br>
  <sub>Built by <a href="https://github.com/MayurJivani">Mayur Jivani</a>. Everything is futile. Do it anyway.</sub>
</p>
