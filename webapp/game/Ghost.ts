import {
    Direction, GhostState, CellType,
    CELL_SIZE, ROWS, COLS,
    GHOST_EXIT,
    directionToDelta, oppositeDirection
} from "./GameTypes";
import type { Player } from "./Player";

export type GhostColor = "blinky" | "pinky" | "inky" | "clyde";

const FRIGHT_DURATION = 420;
const BLINK_START     = 300;

export class Ghost {
    public x: number;
    public y: number;
    public direction: Direction;
    public state: GhostState;
    public color: GhostColor;
    public speed: number = 1.5;

    // Public so PacmanGhost control can read them for rendering
    public frightTimer: number = 0;

    private exitDelay: number;
    private exitTimer: number = 0;

    constructor(col: number, row: number, color: GhostColor, exitDelayFrames: number) {
        this.x = col * CELL_SIZE;
        this.y = row * CELL_SIZE;
        this.color = color;
        this.exitDelay = exitDelayFrames;
        this.state = color === "blinky" ? GhostState.NORMAL : GhostState.IN_HOUSE;
        this.direction = color === "blinky" ? Direction.LEFT : Direction.UP;
    }

    reset(col: number, row: number): void {
        this.x = col * CELL_SIZE;
        this.y = row * CELL_SIZE;
        this.state = this.color === "blinky" ? GhostState.NORMAL : GhostState.IN_HOUSE;
        this.direction = this.color === "blinky" ? Direction.LEFT : Direction.UP;
        this.frightTimer = 0;
        this.exitTimer = 0;
    }

    get col(): number { return Math.round(this.x / CELL_SIZE); }
    get row(): number { return Math.round(this.y / CELL_SIZE); }
    get cx(): number  { return this.x + CELL_SIZE / 2; }
    get cy(): number  { return this.y + CELL_SIZE / 2; }

    isAligned(): boolean {
        return Math.abs(this.x % CELL_SIZE) < this.speed + 0.5 &&
               Math.abs(this.y % CELL_SIZE) < this.speed + 0.5;
    }

    snapToGrid(): void {
        this.x = Math.round(this.x / CELL_SIZE) * CELL_SIZE;
        this.y = Math.round(this.y / CELL_SIZE) * CELL_SIZE;
    }

    frighten(): void {
        if (this.state === GhostState.NORMAL || this.state === GhostState.FRIGHTENED) {
            this.state = GhostState.FRIGHTENED;
            this.frightTimer = 0;
            this.direction = oppositeDirection(this.direction);
        }
    }

    eat(): void {
        this.state = GhostState.EATEN;
    }

    get isFrightened(): boolean { return this.state === GhostState.FRIGHTENED; }
    get isEaten(): boolean      { return this.state === GhostState.EATEN; }
    get isBlinking(): boolean   { return this.isFrightened && this.frightTimer > BLINK_START; }

    update(maze: number[][], player: Player, blinkyPos: { col: number; row: number }): void {
        if (this.state === GhostState.IN_HOUSE) {
            this.exitTimer++;
            if (this.exitTimer >= this.exitDelay) this.state = GhostState.EXITING;
            this.bounceInHouse();
            return;
        }
        if (this.state === GhostState.EXITING) {
            this.moveToExit();
            return;
        }
        if (this.state === GhostState.FRIGHTENED) {
            this.frightTimer++;
            if (this.frightTimer >= FRIGHT_DURATION) {
                this.state = GhostState.NORMAL;
                this.frightTimer = 0;
            }
        }
        if (this.state === GhostState.EATEN) {
            this.moveToTarget(maze, GHOST_EXIT.col, GHOST_EXIT.row, true);
            if (this.col === GHOST_EXIT.col && this.row === GHOST_EXIT.row) {
                this.state = GhostState.NORMAL;
            }
            return;
        }
        if (!this.isAligned()) {
            this.continueInDirection(maze);
            return;
        }
        this.snapToGrid();
        const target = this.chooseTarget(player, blinkyPos);
        this.chooseDirection(maze, target.col, target.row);
        this.continueInDirection(maze);
    }

    private bounceInHouse(): void {
        const [dx, dy] = directionToDelta(this.direction);
        this.x += dx * this.speed;
        this.y += dy * this.speed;
        if (this.row <= 10) this.direction = Direction.DOWN;
        if (this.row >= 12) this.direction = Direction.UP;
        this.y = Math.max(10 * CELL_SIZE, Math.min(12 * CELL_SIZE, this.y));
    }

    private moveToExit(): void {
        const targetCol = GHOST_EXIT.col;
        const exitRow   = GHOST_EXIT.row;
        if (this.col !== targetCol) {
            this.direction = this.col < targetCol ? Direction.RIGHT : Direction.LEFT;
        } else if (this.row > exitRow) {
            this.direction = Direction.UP;
        } else {
            this.state = GhostState.NORMAL;
            this.direction = Direction.LEFT;
            return;
        }
        const [dx, dy] = directionToDelta(this.direction);
        this.x += dx * this.speed;
        this.y += dy * this.speed;
        if (this.direction === Direction.LEFT || this.direction === Direction.RIGHT) {
            this.y = Math.round(this.y / CELL_SIZE) * CELL_SIZE;
        } else {
            this.x = Math.round(this.x / CELL_SIZE) * CELL_SIZE;
        }
    }

    private moveToTarget(maze: number[][], targetCol: number, targetRow: number, throughDoor: boolean): void {
        if (!this.isAligned()) { this.continueInDirection(maze); return; }
        this.snapToGrid();
        this.chooseDirection(maze, targetCol, targetRow, throughDoor);
        this.continueInDirection(maze);
    }

    private continueInDirection(maze: number[][]): void {
        const [dx, dy] = directionToDelta(this.direction);
        const nx = this.x + dx * this.speed;
        const ny = this.y + dy * this.speed;
        const nextCol = Math.floor((nx + CELL_SIZE / 2) / CELL_SIZE);
        const nextRow = Math.floor((ny + CELL_SIZE / 2) / CELL_SIZE);
        if (this.isCellWalkable(maze, nextRow, nextCol, false)) {
            this.x = nx;
            this.y = ny;
        }
    }

    private chooseDirection(maze: number[][], targetCol: number, targetRow: number, throughDoor = false): void {
        const directions = [Direction.UP, Direction.LEFT, Direction.DOWN, Direction.RIGHT];
        const opposite   = oppositeDirection(this.direction);
        let bestDir  = this.direction;
        let bestDist = Infinity;
        for (const dir of directions) {
            if (dir === opposite) continue;
            const [dx, dy] = directionToDelta(dir);
            const nc = this.col + dx;
            const nr = this.row + dy;
            if (!this.isCellWalkable(maze, nr, nc, throughDoor)) continue;
            const dist = this.isFrightened
                ? Math.random()
                : Math.hypot(nc - targetCol, nr - targetRow);
            if (dist < bestDist) { bestDist = dist; bestDir = dir; }
        }
        this.direction = bestDir;
    }

    private isCellWalkable(maze: number[][], row: number, col: number, throughDoor: boolean): boolean {
        if (row < 0 || row >= ROWS || col < 0 || col >= COLS) return false;
        const cell = maze[row][col];
        if (cell === CellType.WALL) return false;
        if (cell === CellType.VOID) return false;
        if (cell === CellType.GHOST_DOOR) {
            return throughDoor || this.state === GhostState.EXITING || this.state === GhostState.EATEN;
        }
        return true;
    }

    private chooseTarget(player: Player, blinkyPos: { col: number; row: number }): { col: number; row: number } {
        const [pdx, pdy] = directionToDelta(player.direction);
        switch (this.color) {
            case "blinky": return { col: player.col, row: player.row };
            case "pinky":  return { col: player.col + pdx * 4, row: player.row + pdy * 4 };
            case "inky": {
                const pc = player.col + pdx * 2;
                const pr = player.row + pdy * 2;
                return { col: pc + (pc - blinkyPos.col), row: pr + (pr - blinkyPos.row) };
            }
            case "clyde": {
                const dist = Math.hypot(this.col - player.col, this.row - player.row);
                return dist > 8
                    ? { col: player.col, row: player.row }
                    : { col: 1, row: ROWS - 2 };
            }
        }
    }
}
