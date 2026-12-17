# SyncBoard: a real-time collaborative task board

SyncBoard is a task board that several people can edit at the same time. Drag a card in one window and it moves in every other window, with live cursors, "who's online" presence, and a badge on any card someone else is dragging.

**[Live demo](https://alfinjaison.github.io/syncboard/)**: open a board, then open the same link in a second tab and drag a card.

[![CI](https://github.com/AlfinJaison/syncboard/actions/workflows/ci.yml/badge.svg)](https://github.com/AlfinJaison/syncboard/actions/workflows/ci.yml)
![Next.js](https://img.shields.io/badge/Next.js-16%20App%20Router-000)
![Yjs](https://img.shields.io/badge/sync-Yjs%20CRDT%20%2B%20WebSockets-6366f1)

![Two browser windows editing the same board: a card dragged in one moves in the other, with live cursors](docs/media/syncboard-demo.gif)

## Features

- **Real-time sync over WebSockets.** Each board is a [Yjs](https://yjs.dev) document (a CRDT). Concurrent moves, renames and deletes merge on every client without locks or a "last save wins" overwrite.
- **Live presence.** Avatars of everyone on the board, named live cursors, and a highlight on any card another person is dragging.
- **Drag and drop, including by keyboard.** Built on dnd-kit. Cards move across columns with a mouse, touch or the keyboard (Space to lift, arrows to move, Space to drop), with screen-reader announcements.
- **Two views of the same data.** A board view and a list view with status dropdowns. An edit in either view appears in both, for everyone.
- **Undo and redo** (Ctrl+Z / Ctrl+Shift+Z) that only reverts your own edits, never someone else's.
- **Offline-first.** Edits are stored in IndexedDB and sync when the connection returns.
- **Accessibility and motion.** Labelled controls, visible focus, `prefers-reduced-motion` respected (no drop animation, no cursor easing).

## How it works

```mermaid
flowchart LR
  subgraph Browser A
    A1[Board UI<br/>Client Components] --> A2[(Y.Doc)]
    A2 --- A3[IndexedDB]
  end
  subgraph Browser B
    B1[Board UI] --> B2[(Y.Doc)]
    B2 --- B3[IndexedDB]
  end
  A2 <-->|Yjs updates + awareness<br/>WebSocket| S[Sync server<br/>y-websocket]
  B2 <-->|WebSocket| S
  A2 <-.->|BroadcastChannel<br/>same-browser tabs| A4[Other tab]
```

- **Next.js App Router.** Server Components render the board list and prerender each board page from its template (`generateStaticParams`). The interactive board is a Client Component that takes over with the live document.
- **Shared model** (`src/lib/board.ts`). Tasks live in a `Y.Map` keyed by id. Order within a column is a float: a move writes the midpoint between the new neighbours, so it touches one card instead of re-indexing a column, and two people moving different cards never conflict. Template cards use fixed ids, so two clients seeding an empty board at once converge on one copy.
- **Store** (`src/lib/board-store.ts`). Owns the `Y.Doc`, the WebSocket and IndexedDB providers, awareness and the undo manager, and exposes an immutable snapshot to React through `useSyncExternalStore`.
- **Drag preview.** While a card is dragged the board keeps a local layout, so the card crosses columns smoothly; the shared document is written once, on drop.

## Run it locally

Requirements: Node.js 22.

```bash
npm install
npm run dev
```

This starts Next.js on http://localhost:3000 and the sync server on ws://localhost:1234. Open a board in two different browsers (or a normal and a private window) to see two separate people.

| Script | What it does |
|---|---|
| `npm run dev` | Next.js and the sync server together |
| `npm test` | Unit tests for the shared model, including concurrent-edit convergence |
| `npm run lint` / `npm run typecheck` | ESLint and TypeScript |
| `npm run build:static` | Static export for GitHub Pages (`out/`) |

### Sync modes

| `NEXT_PUBLIC_SYNC_URL` | Behaviour |
|---|---|
| set (e.g. `wss://sync.example.com`) | Everyone on the board syncs through the server. |
| not set | No server: tabs in the same browser sync over BroadcastChannel and edits persist in IndexedDB. The live demo runs this way. |

The sync server is the standard Yjs WebSocket server (`npm run sync`), so it can run on any Node.js host; point `NEXT_PUBLIC_SYNC_URL` at it.

## Tests and CI

`src/lib/board.test.ts` covers seeding, ordering and cross-column moves, and simulates two clients editing at the same time (different cards, the same card, delete versus rename) to check that both copies converge. GitHub Actions runs lint, type-check, tests and a production build on every push, and deploys the static demo to GitHub Pages.

## Tech

Next.js 16 (App Router, Server and Client Components), React 19, TypeScript, Tailwind CSS 4, Yjs, y-websocket, y-indexeddb, dnd-kit, Vitest, GitHub Actions.

## License

MIT
