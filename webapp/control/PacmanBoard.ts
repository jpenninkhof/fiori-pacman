import Control from "sap/ui/core/Control";
import type RenderManager from "sap/ui/core/RenderManager";
import {
    CellType, GameState,
    CELL_SIZE, COLS, ROWS, CANVAS_WIDTH, CANVAS_HEIGHT,
    MAZE_TEMPLATE
} from "../game/GameTypes";
import { GameEngine } from "../game/GameEngine";
import PacmanDot from "./PacmanDot";
import PacmanPowerPellet from "./PacmanPowerPellet";
import PacmanPlayer from "./PacmanPlayer";
import PacmanGhost from "./PacmanGhost";

// ── Module-level helper — renders the static maze as an SVG element ────────────
function renderMazeSvg(rm: RenderManager): void {
    rm.openStart("svg");
    rm.attr("xmlns",  "http://www.w3.org/2000/svg");
    rm.attr("width",  String(CANVAS_WIDTH));
    rm.attr("height", String(CANVAS_HEIGHT));
    rm.class("pacmanMazeSvg");
    rm.openEnd();

    for (let row = 0; row < ROWS; row++) {
        for (let col = 0; col < COLS; col++) {
            const cell = MAZE_TEMPLATE[row][col];
            const x = col * CELL_SIZE;
            const y = row * CELL_SIZE;

            if (cell === CellType.WALL) {
                rm.openStart("rect");
                rm.attr("x", String(x)); rm.attr("y", String(y));
                rm.attr("width", String(CELL_SIZE)); rm.attr("height", String(CELL_SIZE));
                rm.attr("fill", "#0070f2");
                rm.openEnd(); rm.close("rect");

                rm.openStart("rect");
                rm.attr("x", String(x + 2)); rm.attr("y", String(y + 2));
                rm.attr("width", String(CELL_SIZE - 4)); rm.attr("height", String(CELL_SIZE - 4));
                rm.attr("fill", "#4da3ff");
                rm.openEnd(); rm.close("rect");

            } else if (cell === CellType.GHOST_DOOR) {
                rm.openStart("rect");
                rm.attr("x", String(x)); rm.attr("y", String(y + CELL_SIZE / 2 - 2));
                rm.attr("width", String(CELL_SIZE)); rm.attr("height", "4");
                rm.attr("fill", "#d9d9d9");
                rm.openEnd(); rm.close("rect");
            }
        }
    }
    rm.close("svg");
}

/**
 * The top-level Pacman game board.
 *
 * Architecture:
 *  - Aggregates PacmanPlayer, PacmanGhost[], PacmanDot[], PacmanPowerPellet[]
 *    as proper UI5 controls — one instance per game entity.
 *  - Renders the static maze walls as an inline SVG layer (no re-render on move).
 *  - Runs a requestAnimationFrame game loop; entity positions/states are synced
 *    to their controls each frame via direct DOM updates (bypassing UI5 invalidate)
 *    so animation stays smooth at 60 fps without re-rendering the control tree.
 *
 * @namespace com.sap.pacman.Pacman.control
 */
export default class PacmanBoard extends Control {

    static readonly metadata = {
        properties: {
            score: { type: "int", defaultValue: 0 },
            lives: { type: "int", defaultValue: 3 },
            level: { type: "int", defaultValue: 1 }
        },
        aggregations: {
            /** The single Pacman player character. */
            _player: { type: "sap.ui.core.Control", multiple: false, visibility: "hidden" },
            /** The four ghost enemies (Blinky, Pinky, Inky, Clyde). */
            _ghosts: { type: "sap.ui.core.Control", multiple: true,  visibility: "hidden" },
            /** All collectible dots on the board. */
            _dots:   { type: "sap.ui.core.Control", multiple: true,  visibility: "hidden" },
            /** The four power pellets. */
            _powerPellets: { type: "sap.ui.core.Control", multiple: true, visibility: "hidden" }
        },
        events: {
            scoreChange:   { parameters: { score: { type: "int" } } },
            livesChange:   { parameters: { lives: { type: "int" } } },
            gameOver:      {},
            levelComplete: {}
        }
    };

    // ── Renderer ───────────────────────────────────────────────────────────────

    static renderer = {
        apiVersion: 2,
        render(rm: RenderManager, board: PacmanBoard): void {
            rm.openStart("div", board);
            rm.class("pacmanBoard");
            rm.attr("tabindex", "0");
            rm.style("width",  `${CANVAS_WIDTH}px`);
            rm.style("height", `${CANVAS_HEIGHT}px`);
            rm.openEnd();

            // Static maze layer
            renderMazeSvg(rm);

            // Dot controls
            const dots = board.getAggregation("_dots") as PacmanDot[] | null;
            if (dots) for (const dot of dots) rm.renderControl(dot);

            // Power-pellet controls
            const pellets = board.getAggregation("_powerPellets") as PacmanPowerPellet[] | null;
            if (pellets) for (const p of pellets) rm.renderControl(p);

            // Ghost controls
            const ghosts = board.getAggregation("_ghosts") as PacmanGhost[] | null;
            if (ghosts) for (const g of ghosts) rm.renderControl(g);

            // Player control
            const player = board.getAggregation("_player") as PacmanPlayer | null;
            if (player) rm.renderControl(player);

            // Game-state overlay (READY / PAUSED / GAME OVER / etc.)
            rm.openStart("div");
            rm.attr("id", board.getId() + "-overlay");
            rm.class("pacmanOverlay");
            rm.class("pacmanOverlay--hidden");
            rm.openEnd();
            rm.openStart("div"); rm.class("pacmanOverlay__title"); rm.openEnd(); rm.close("div");
            rm.openStart("div"); rm.class("pacmanOverlay__hint");  rm.openEnd(); rm.close("div");
            rm.close("div");

            rm.close("div");
        }
    };

    // ── Lifecycle ──────────────────────────────────────────────────────────────

    init(): void {
        // Player
        this.setAggregation("_player", new PacmanPlayer(), true);

        // Ghosts — set color via setProperty after construction
        for (const color of ["blinky", "pinky", "inky", "clyde"] as const) {
            const ghost = new PacmanGhost();
            ghost.setProperty("color", color, true);
            this.addAggregation("_ghosts", ghost, true);
        }

        // Dots and power pellets from maze template
        for (let row = 0; row < ROWS; row++) {
            for (let col = 0; col < COLS; col++) {
                const cell = MAZE_TEMPLATE[row][col];
                if (cell === CellType.DOT) {
                    const dot = new PacmanDot();
                    dot.setProperty("col", col, true);
                    dot.setProperty("row", row, true);
                    this.addAggregation("_dots", dot, true);
                } else if (cell === CellType.POWER_PELLET) {
                    const pellet = new PacmanPowerPellet();
                    pellet.setProperty("col", col, true);
                    pellet.setProperty("row", row, true);
                    this.addAggregation("_powerPellets", pellet, true);
                }
            }
        }
    }

    private _engine: GameEngine | null = null;
    private _rafId: number = 0;
    private _lastFrameTime = 0;
    private readonly _FRAME_TIME = 1000 / 60;

    private _dotMap    = new Map<string, PacmanDot>();
    private _pelletMap = new Map<string, PacmanPowerPellet>();

    onAfterRendering(): void {
        // Build col,row → control lookup maps
        this._dotMap.clear();
        this._pelletMap.clear();
        for (const dot of this._getDots()) {
            this._dotMap.set(`${dot.getCol()},${dot.getRow()}`, dot);
        }
        for (const p of this._getPellets()) {
            this._pelletMap.set(`${p.getCol()},${p.getRow()}`, p);
        }

        // (Re-)create engine and wire callbacks
        this._engine?.destroy();
        this._engine = new GameEngine();
        this._wireEngineCallbacks(this._engine);

        // Restore all dots/pellets to visible (needed after level reset)
        this._getDots().forEach(d => {
            (d.getDomRef() as HTMLElement | null)?.style.removeProperty("display");
        });
        this._getPellets().forEach(p => {
            (p.getDomRef() as HTMLElement | null)?.style.removeProperty("display");
        });

        // Focus so keyboard events are captured immediately
        (this.getDomRef() as HTMLElement | null)?.focus();

        // Start game loop
        this._lastFrameTime = performance.now();
        this._rafId = requestAnimationFrame(this._loop);
    }

    onBeforeRendering(): void {
        this._stopLoop();
        this._engine?.destroy();
        this._engine = null;
    }

    exit(): void {
        this._stopLoop();
        this._engine?.destroy();
        this._engine = null;
    }

    // ── Engine callbacks ───────────────────────────────────────────────────────

    private _wireEngineCallbacks(eng: GameEngine): void {
        eng.onScoreChange = (score) => {
            this.setProperty("score", score, true);
            this.fireEvent("scoreChange", { score });
        };
        eng.onLivesChange = (lives) => {
            this.setProperty("lives", lives, true);
            this.fireEvent("livesChange", { lives });
        };
        eng.onGameOver = () => this.fireEvent("gameOver");

        eng.onLevelComplete = () => {
            // Re-show all dots and pellets for the new level
            this._getDots().forEach(d => {
                d.setProperty("eaten", false, true);
                (d.getDomRef() as HTMLElement | null)?.style.removeProperty("display");
            });
            this._getPellets().forEach(p => {
                p.setProperty("eaten", false, true);
                (p.getDomRef() as HTMLElement | null)?.style.removeProperty("display");
            });
            this.fireEvent("levelComplete");
        };

        eng.onDotEaten = (col, row) => {
            const dot = this._dotMap.get(`${col},${row}`);
            if (dot) {
                dot.setProperty("eaten", true, true);
                (dot.getDomRef() as HTMLElement | null)?.style.setProperty("display", "none");
            }
        };

        eng.onPowerPelletEaten = (col, row) => {
            const pellet = this._pelletMap.get(`${col},${row}`);
            if (pellet) {
                pellet.setProperty("eaten", true, true);
                (pellet.getDomRef() as HTMLElement | null)?.style.setProperty("display", "none");
            }
        };
    }

    // ── Game loop ──────────────────────────────────────────────────────────────

    private _loop = (timestamp: number): void => {
        const elapsed = timestamp - this._lastFrameTime;
        if (elapsed >= this._FRAME_TIME) {
            this._lastFrameTime = timestamp - (elapsed % this._FRAME_TIME);
            if (this._engine) {
                this._engine.update();
                this._syncEntities();
                this._syncOverlay();
            }
        }
        this._rafId = requestAnimationFrame(this._loop);
    };

    private _stopLoop(): void {
        if (this._rafId) {
            cancelAnimationFrame(this._rafId);
            this._rafId = 0;
        }
    }

    // ── Per-frame DOM sync ─────────────────────────────────────────────────────

    private _syncEntities(): void {
        const eng = this._engine!;
        this._getPlayer()?.syncFromLogic(eng.player);
        this._getGhosts().forEach((ctrl, i) => ctrl.syncFromLogic(eng.ghosts[i]));
    }

    private _syncOverlay(): void {
        const overlay = document.getElementById(this.getId() + "-overlay");
        if (!overlay) return;
        const eng   = this._engine!;
        const title = overlay.querySelector(".pacmanOverlay__title") as HTMLElement;
        const hint  = overlay.querySelector(".pacmanOverlay__hint")  as HTMLElement;

        let text = "", color = "#0070f2", hintText = "";
        switch (eng.gameState) {
            case GameState.READY:
                text = "READY!"; color = "#0070f2"; hintText = "Press ENTER or SPACE to start"; break;
            case GameState.PAUSED:
                text = "PAUSED"; color = "#556b82"; hintText = "Press SPACE to resume"; break;
            case GameState.GAME_OVER:
                text = "GAME OVER"; color = "#aa0808"; hintText = "Press ENTER to restart"; break;
            case GameState.LEVEL_COMPLETE:
                text = "LEVEL COMPLETE!"; color = "#107e3e"; break;
        }

        const show = text !== "";
        overlay.classList.toggle("pacmanOverlay--hidden", !show);
        if (show) {
            title.textContent = text;
            title.style.color = color;
            hint.textContent  = hintText;
        }
    }

    // ── Typed aggregation helpers ──────────────────────────────────────────────

    private _getPlayer():  PacmanPlayer       { return this.getAggregation("_player") as PacmanPlayer; }
    private _getGhosts():  PacmanGhost[]      { return (this.getAggregation("_ghosts")       as PacmanGhost[])      ?? []; }
    private _getDots():    PacmanDot[]        { return (this.getAggregation("_dots")         as PacmanDot[])        ?? []; }
    private _getPellets(): PacmanPowerPellet[]{ return (this.getAggregation("_powerPellets") as PacmanPowerPellet[]) ?? []; }
}
