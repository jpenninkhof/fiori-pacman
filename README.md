# Fiori Pacman

A fully playable Pacman game built as an **SAP Fiori / UI5** application. Every game entity — player, ghosts, dots, power pellets — is implemented as a proper SAP UI5 custom control, following Fiori Horizon design standards.

![SAP UI5](https://img.shields.io/badge/SAP%20UI5-1.146.0-blue)
![TypeScript](https://img.shields.io/badge/TypeScript-ES2022-blue)
![Fiori Horizon](https://img.shields.io/badge/Theme-sap__horizon-brightgreen)

## Gameplay

- Move Pacman with **Arrow keys** or **WASD**
- Press **Space** or **Enter** to start, pause, or restart
- Eat all dots to advance to the next level
- Grab a power pellet (orange) to frighten the ghosts — eat them for bonus points
- Avoid the ghosts; you have 3 lives

## Architecture

The game is structured as a standard UI5 Component-based MVC application with a pure TypeScript game engine decoupled from all rendering.

```
webapp/
├── game/
│   ├── GameTypes.ts       # Enums, constants, maze template
│   ├── GameEngine.ts      # Pure game logic (no rendering)
│   ├── Player.ts          # Player state & movement logic
│   └── Ghost.ts           # Ghost AI (Blinky, Pinky, Inky, Clyde)
├── control/
│   ├── PacmanBoard.ts     # Root control — game loop, aggregations
│   ├── PacmanPlayer.ts    # Player UI5 control (canvas sprite)
│   ├── PacmanGhost.ts     # Ghost UI5 control (canvas sprite)
│   ├── PacmanDot.ts       # Dot UI5 control (CSS circle)
│   └── PacmanPowerPellet.ts  # Power pellet UI5 control (CSS animation)
├── controller/
│   └── Main.controller.ts # Score / lives / level HUD updates
├── view/
│   └── Main.view.xml      # Page layout with PacmanBoard
└── css/
    └── style.css          # Fiori Horizon design tokens
```

### Key design decisions

- **Entity-as-control**: Each game entity is a `sap.ui.core.Control` subclass with `static metadata` (properties, events) and a `static renderer` using RenderManager API v2. This keeps the entity tree inspectable in the UI5 diagnostics tool.
- **60 fps without re-render**: Entity positions are synced each frame via direct DOM `style.transform` updates (bypassing `invalidate()`), while the UI5 control tree handles initial rendering only.
- **Pure game engine**: `GameEngine` has zero knowledge of UI5 or the DOM. It exposes callbacks (`onDotEaten`, `onScoreChange`, etc.) that `PacmanBoard` wires up after rendering.
- **Ghost AI**: Classic Pacman targeting — Blinky chases directly, Pinky targets 4 cells ahead, Inky uses a Blinky-relative vector, Clyde scatters when close.

## Running locally

```bash
npm install
npm start          # Dev server with Fiori Launchpad preview (http://localhost:8080)
npm run start-noflp  # Without FLP wrapper
```

## Building

```bash
npm run build      # Production build → dist/
npm run build:cf   # Cloud Foundry build with preload + cachebuster
```

## Tech stack

| | |
|---|---|
| **Framework** | SAP UI5 1.146.0 |
| **Theme** | sap_horizon (Fiori Horizon) |
| **Language** | TypeScript (ES2022, strict) |
| **Tooling** | @ui5/cli, ui5-tooling-transpile |
| **Namespace** | `com.sap.pacman.Pacman` |
