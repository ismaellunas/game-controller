# Game Night

An Electron app for running dual-screen games at church game nights for Great Emmanuel Worship Church, Inc.

The app opens two windows:

- **Controller** — the host's window, used to configure and run a game.
- **Display** — a full-screen window meant for a second monitor or LED wall, showing the game to the audience.

From the Controller, the host picks a game from the dashboard, configures it, and runs it. The Display window mirrors the game state for whoever is watching.

## Requirements

- Node.js
- npm

## Getting started

```bash
npm install
npm start
```

This launches the Controller and Display windows. If a second display is connected, the Display window opens full-screen on it; otherwise it maximizes on the primary display.

## Scripts

| Script | Description |
| --- | --- |
| `npm start` | Launch the app with Electron |
| `npm test` | Run the test suite (`node --test`) |
| `npm run dist` | Build a distributable with `electron-builder` |

## Project structure

```
src/
  main/            Electron main process: window management, the games
                    registry, and persisted settings
  preload/          Context-bridge preload script shared by every window
  renderer/
    dashboard/      The game-picker dashboard shown on launch
    blank/          Idle screen shown on the Display when no game is active
  games/
    <game-id>/      One self-contained game module per game
```

## Games

Games currently included:

- **Guess the Word** (`src/games/guess-the-word`) — classic word-guessing game with a configurable round timer.
- **Multiple Choice Quiz** (`src/games/multiple-choice-quiz`) — question-and-answer game show with A/B/C choices, loaded from a CSV file (see `samples/sample-quiz.csv` for the expected format).

The list of games is driven entirely by `src/main/games-registry.js` and is expected to grow — the architecture below is designed so new games can be added without touching the main process, the dashboard, or any other game.

## Adding a new game

Each game lives in its own folder under `src/games/<game-id>/` and follows the same shape:

```
src/games/<game-id>/
  manifest.js              id, title, and description shown on the dashboard
  gameState.js             the game's state machine / core logic
  ipc.js                   registerIpc(windows) — wires up IPC handlers
  renderer/
    controller/index.html  host-facing UI, shown in the Controller window
    display/index.html     audience-facing UI, shown in the Display window
  __tests__/                tests for the game's state and logic
```

To add a game:

1. Create the folder structure above.
2. Export a `manifest` with `id`, `title`, and `description`.
3. Export `registerIpc({ getControllerWindow, getDisplayWindow })` from `ipc.js`, returning an optional handle (e.g. `{ resetToConfig }`) used when the host backs out to the dashboard.
4. Add one `entry(...)` line for it in `src/main/games-registry.js`.

Nothing else in the app needs to change — the dashboard, main process, and other games are unaffected.

## Persisted settings

Per-game settings are persisted to a JSON file in the app's user data directory via `src/main/store.js` (`load(gameId, defaults)` / `save(gameId, settings)`), so a host's configuration survives between sessions.

## Testing

Tests live alongside each game's code in `__tests__/` directories and run with Node's built-in test runner:

```bash
npm test
```
