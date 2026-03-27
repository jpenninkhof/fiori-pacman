import {
    Direction, GameState, CellType,
    CELL_SIZE, ROWS, COLS,
    MAZE_TEMPLATE,
    PLAYER_START, BLINKY_START, PINKY_START, INKY_START, CLYDE_START,
    directionToDelta
} from "./GameTypes";
import { Player } from "./Player";
import { Ghost } from "./Ghost";

const SCORE_DOT          = 10;
const SCORE_POWER_PELLET = 50;
const SCORE_GHOST        = 200;
const LIVES_START        = 3;
const READY_FRAMES       = 120;
const LEVEL_PAUSE_FRAMES = 90;

const EXIT_DELAYS = { blinky: 0, pinky: 180, inky: 360, clyde: 540 };

/** Pure game-logic engine — no rendering, no canvas. */
export class GameEngine {
    public readonly player: Player;
    public readonly ghosts: Ghost[];
    public maze: number[][]    = [];
    public score: number       = 0;
    public lives: number       = LIVES_START;
    public level: number       = 1;
    public gameState: GameState = GameState.READY;
    public stateTimer: number  = 0;
    public ghostEatCombo: number = 0;
    public totalDots: number   = 0;
    public dotsEaten: number   = 0;

    // ── Callbacks ──────────────────────────────────────────────────────────────
    public onScoreChange?:      (score: number) => void;
    public onLivesChange?:      (lives: number) => void;
    public onGameOver?:         () => void;
    public onLevelComplete?:    () => void;
    /** Fired when a regular dot is collected. Use col/row to find the control. */
    public onDotEaten?:         (col: number, row: number) => void;
    /** Fired when a power pellet is collected. */
    public onPowerPelletEaten?: (col: number, row: number) => void;

    private _keyHandler!: (e: KeyboardEvent) => void;

    constructor() {
        this.player = new Player(PLAYER_START.col, PLAYER_START.row);
        this.ghosts = [
            new Ghost(BLINKY_START.col, BLINKY_START.row, "blinky", EXIT_DELAYS.blinky),
            new Ghost(PINKY_START.col,  PINKY_START.row,  "pinky",  EXIT_DELAYS.pinky),
            new Ghost(INKY_START.col,   INKY_START.row,   "inky",   EXIT_DELAYS.inky),
            new Ghost(CLYDE_START.col,  CLYDE_START.row,  "clyde",  EXIT_DELAYS.clyde),
        ];
        this._loadMaze();
        this._bindKeys();
    }

    private _loadMaze(): void {
        this.maze = MAZE_TEMPLATE.map(row => [...row]);
        this.totalDots = 0;
        this.dotsEaten = 0;
        for (const row of this.maze)
            for (const cell of row)
                if (cell === CellType.DOT || cell === CellType.POWER_PELLET) this.totalDots++;
    }

    private _bindKeys(): void {
        this._keyHandler = (e: KeyboardEvent) => {
            switch (e.key) {
                case "ArrowUp":    case "w": case "W":
                    this.player.nextDirection = Direction.UP;    e.preventDefault(); break;
                case "ArrowDown":  case "s": case "S":
                    this.player.nextDirection = Direction.DOWN;  e.preventDefault(); break;
                case "ArrowLeft":  case "a": case "A":
                    this.player.nextDirection = Direction.LEFT;  e.preventDefault(); break;
                case "ArrowRight": case "d": case "D":
                    this.player.nextDirection = Direction.RIGHT; e.preventDefault(); break;
                case " ": case "Enter":
                    this._handleStartPause(); e.preventDefault(); break;
            }
        };
        document.addEventListener("keydown", this._keyHandler);
    }

    destroy(): void {
        document.removeEventListener("keydown", this._keyHandler);
    }

    private _handleStartPause(): void {
        if (this.gameState === GameState.GAME_OVER) {
            this.score = 0;
            this.lives = LIVES_START;
            this.level = 1;
            this.onScoreChange?.(this.score);
            this.onLivesChange?.(this.lives);
            this._fullReset();
        } else if (this.gameState === GameState.PAUSED) {
            this.gameState = GameState.PLAYING;
        } else if (this.gameState === GameState.PLAYING) {
            this.gameState = GameState.PAUSED;
        }
    }

    private _fullReset(): void {
        this._loadMaze();
        this.player.reset(PLAYER_START.col, PLAYER_START.row);
        this.ghosts[0].reset(BLINKY_START.col, BLINKY_START.row);
        this.ghosts[1].reset(PINKY_START.col,  PINKY_START.row);
        this.ghosts[2].reset(INKY_START.col,   INKY_START.row);
        this.ghosts[3].reset(CLYDE_START.col,  CLYDE_START.row);
        this.gameState = GameState.READY;
        this.stateTimer = 0;
        this.ghostEatCombo = 0;
    }

    private _resetAfterDeath(): void {
        this.player.reset(PLAYER_START.col, PLAYER_START.row);
        this.ghosts[0].reset(BLINKY_START.col, BLINKY_START.row);
        this.ghosts[1].reset(PINKY_START.col,  PINKY_START.row);
        this.ghosts[2].reset(INKY_START.col,   INKY_START.row);
        this.ghosts[3].reset(CLYDE_START.col,  CLYDE_START.row);
        this.gameState = GameState.READY;
        this.stateTimer = 0;
        this.ghostEatCombo = 0;
    }

    private _resetLevel(): void {
        this._loadMaze();
        this.player.reset(PLAYER_START.col, PLAYER_START.row);
        this.ghosts[0].reset(BLINKY_START.col, BLINKY_START.row);
        this.ghosts[1].reset(PINKY_START.col,  PINKY_START.row);
        this.ghosts[2].reset(INKY_START.col,   INKY_START.row);
        this.ghosts[3].reset(CLYDE_START.col,  CLYDE_START.row);
        this.gameState = GameState.READY;
        this.stateTimer = 0;
        this.ghostEatCombo = 0;
    }

    // ── Public update (called by PacmanBoard game loop) ────────────────────────

    update(): void {
        switch (this.gameState) {
            case GameState.READY:
                this.stateTimer++;
                if (this.stateTimer >= READY_FRAMES) {
                    this.gameState = GameState.PLAYING;
                    this.stateTimer = 0;
                }
                break;

            case GameState.PLAYING:
                this._movePlayer();
                this._collectDots();
                this._moveGhosts();
                this._checkGhostCollision();
                this.player.animateMouth();
                break;

            case GameState.DYING:
                this.stateTimer++;
                if (this.player.animateDeath()) {
                    this.lives--;
                    this.onLivesChange?.(this.lives);
                    if (this.lives <= 0) {
                        this.gameState = GameState.GAME_OVER;
                        this.onGameOver?.();
                    } else {
                        this._resetAfterDeath();
                    }
                }
                break;

            case GameState.LEVEL_COMPLETE:
                this.stateTimer++;
                if (this.stateTimer >= LEVEL_PAUSE_FRAMES) {
                    this.level++;
                    this._resetLevel();
                    this.onLevelComplete?.();
                }
                break;
        }
    }

    private _movePlayer(): void {
        const p = this.player;
        const [dx, dy] = directionToDelta(p.direction);

        // ── Clamp perpendicular axis to grid centre ──────────────────────────
        // Keeps the player centred inside corridors so turns always line up.
        if (dx !== 0) p.y = Math.round(p.y / CELL_SIZE) * CELL_SIZE;
        if (dy !== 0) p.x = Math.round(p.x / CELL_SIZE) * CELL_SIZE;

        // ── Find the grid boundary AHEAD in current direction ────────────────
        // Using floor/ceil based on direction avoids rounding back to the cell
        // just left, which caused the player to oscillate and never progress.
        const TURN_THRESHOLD = CELL_SIZE / 4;
        const aheadCx = dx < 0 ? Math.floor(p.x / CELL_SIZE) * CELL_SIZE
                      : dx > 0 ? Math.ceil(p.x  / CELL_SIZE) * CELL_SIZE
                      : Math.round(p.x / CELL_SIZE) * CELL_SIZE;
        const aheadCy = dy < 0 ? Math.floor(p.y / CELL_SIZE) * CELL_SIZE
                      : dy > 0 ? Math.ceil(p.y  / CELL_SIZE) * CELL_SIZE
                      : Math.round(p.y / CELL_SIZE) * CELL_SIZE;
        const nearCol = Math.round(aheadCx / CELL_SIZE);
        const nearRow = Math.round(aheadCy / CELL_SIZE);

        // ── Try queued direction when close to the next intersection ─────────
        if (Math.abs(p.x - aheadCx) <= TURN_THRESHOLD && Math.abs(p.y - aheadCy) <= TURN_THRESHOLD) {
            const [ndx, ndy] = directionToDelta(p.nextDirection);
            if (this._isPlayerWalkable(nearRow + ndy, nearCol + ndx)) {
                p.direction = p.nextDirection;
                p.x = aheadCx;
                p.y = aheadCy;
            }
        }

        // ── Advance in current direction ─────────────────────────────────────
        const [cdx, cdy] = directionToDelta(p.direction);
        const nx = p.x + cdx * p.speed;
        const ny = p.y + cdy * p.speed;

        // Check the cell the player centre will enter
        const nextCol = Math.floor((nx + CELL_SIZE / 2) / CELL_SIZE);
        const nextRow = Math.floor((ny + CELL_SIZE / 2) / CELL_SIZE);

        if (this._isPlayerWalkable(nextRow, nextCol)) {
            p.x = nx;
            p.y = ny;
        } else {
            // Stop flush against the wall
            p.x = Math.round(p.x / CELL_SIZE) * CELL_SIZE;
            p.y = Math.round(p.y / CELL_SIZE) * CELL_SIZE;
        }
    }

    private _isPlayerWalkable(row: number, col: number): boolean {
        if (row < 0 || row >= ROWS || col < 0 || col >= COLS) return false;
        const cell = this.maze[row][col];
        return cell !== CellType.WALL && cell !== CellType.VOID && cell !== CellType.GHOST_DOOR;
    }

    private _collectDots(): void {
        const col = this.player.col;
        const row = this.player.row;
        if (row < 0 || row >= ROWS || col < 0 || col >= COLS) return;
        const cell = this.maze[row][col];
        if (cell === CellType.DOT) {
            this.maze[row][col] = CellType.EMPTY;
            this.score += SCORE_DOT;
            this.dotsEaten++;
            this.onScoreChange?.(this.score);
            this.onDotEaten?.(col, row);
        } else if (cell === CellType.POWER_PELLET) {
            this.maze[row][col] = CellType.EMPTY;
            this.score += SCORE_POWER_PELLET;
            this.dotsEaten++;
            this.ghostEatCombo = 0;
            this.onScoreChange?.(this.score);
            this.onPowerPelletEaten?.(col, row);
            this.ghosts.forEach(g => g.frighten());
        }
        if (this.dotsEaten >= this.totalDots) {
            this.gameState = GameState.LEVEL_COMPLETE;
            this.stateTimer = 0;
        }
    }

    private _moveGhosts(): void {
        const blinky = this.ghosts[0];
        for (const ghost of this.ghosts)
            ghost.update(this.maze, this.player, { col: blinky.col, row: blinky.row });
    }

    private _checkGhostCollision(): void {
        const px = this.player.cx;
        const py = this.player.cy;
        const hitRadius = CELL_SIZE * 0.45;
        for (const ghost of this.ghosts) {
            if (Math.hypot(ghost.cx - px, ghost.cy - py) > hitRadius) continue;
            if (ghost.isFrightened) {
                ghost.eat();
                this.ghostEatCombo++;
                this.score += SCORE_GHOST * Math.pow(2, this.ghostEatCombo - 1);
                this.onScoreChange?.(this.score);
            } else if (!ghost.isEaten) {
                this.player.alive = false;
                this.gameState = GameState.DYING;
                this.stateTimer = 0;
                return;
            }
        }
    }
}
