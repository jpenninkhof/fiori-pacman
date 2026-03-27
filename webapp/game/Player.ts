import { Direction, CELL_SIZE } from "./GameTypes";

export class Player {
    public x: number;
    public y: number;
    public direction: Direction = Direction.LEFT;
    public nextDirection: Direction = Direction.LEFT;
    public speed: number = 2;
    public alive: boolean = true;

    // Public so PacmanPlayer control can read them for rendering
    public mouthAngle: number = 0.2;
    public mouthOpening: boolean = true;
    public dyingFrame: number = 0;

    constructor(col: number, row: number) {
        this.x = col * CELL_SIZE;
        this.y = row * CELL_SIZE;
    }

    reset(col: number, row: number): void {
        this.x = col * CELL_SIZE;
        this.y = row * CELL_SIZE;
        this.direction = Direction.LEFT;
        this.nextDirection = Direction.LEFT;
        this.alive = true;
        this.dyingFrame = 0;
        this.mouthAngle = 0.2;
        this.mouthOpening = true;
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

    animateMouth(): void {
        if (this.mouthOpening) {
            this.mouthAngle += 0.07;
            if (this.mouthAngle >= 0.28) this.mouthOpening = false;
        } else {
            this.mouthAngle -= 0.07;
            if (this.mouthAngle <= 0.01) this.mouthOpening = true;
        }
    }

    /** Advances death animation. Returns true when complete. */
    animateDeath(): boolean {
        this.dyingFrame++;
        return this.dyingFrame >= 60;
    }
}
