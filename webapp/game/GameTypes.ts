export enum Direction {
    UP = "UP",
    DOWN = "DOWN",
    LEFT = "LEFT",
    RIGHT = "RIGHT",
    NONE = "NONE"
}

export enum GhostState {
    IN_HOUSE = "IN_HOUSE",
    EXITING = "EXITING",
    NORMAL = "NORMAL",
    FRIGHTENED = "FRIGHTENED",
    EATEN = "EATEN"
}

export enum GameState {
    READY = "READY",
    PLAYING = "PLAYING",
    PAUSED = "PAUSED",
    DYING = "DYING",
    GAME_OVER = "GAME_OVER",
    LEVEL_COMPLETE = "LEVEL_COMPLETE"
}

export enum CellType {
    VOID = 0,
    WALL = 1,
    DOT = 2,
    POWER_PELLET = 3,
    EMPTY = 4,
    GHOST_DOOR = 5
}

export const CELL_SIZE = 24;
export const COLS = 19;
export const ROWS = 23;
export const CANVAS_WIDTH = COLS * CELL_SIZE;   // 456
export const CANVAS_HEIGHT = ROWS * CELL_SIZE;  // 552

// Maze layout: 23 rows × 19 cols
// 0=void, 1=wall, 2=dot, 3=power pellet, 4=empty, 5=ghost door
export const MAZE_TEMPLATE: number[][] = [
    [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],  // row 0
    [1,2,2,2,2,2,2,2,2,1,2,2,2,2,2,2,2,2,1],  // row 1
    [1,2,1,1,2,1,1,1,2,1,2,1,1,1,2,1,1,2,1],  // row 2
    [1,3,1,1,2,1,1,1,2,1,2,1,1,1,2,1,1,3,1],  // row 3 - power pellets
    [1,2,1,1,2,1,1,1,2,1,2,1,1,1,2,1,1,2,1],  // row 4
    [1,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,1],  // row 5
    [1,2,1,1,2,1,2,1,1,1,1,1,2,1,2,1,1,2,1],  // row 6
    [1,2,1,1,2,1,2,1,1,1,1,1,2,1,2,1,1,2,1],  // row 7
    [1,2,2,2,2,1,2,2,2,4,2,2,2,1,2,2,2,2,1],  // row 8  - Blinky spawn (8,9)
    [1,1,1,1,2,1,1,1,1,5,1,1,1,1,2,1,1,1,1],  // row 9  - ghost door at (9,9)
    [1,1,1,1,2,1,1,4,4,4,4,4,1,1,2,1,1,1,1],  // row 10 - ghost house
    [1,1,1,1,2,4,4,1,4,4,4,1,4,4,2,1,1,1,1],  // row 11 - ghost house interior
    [1,1,1,1,2,1,1,4,4,4,4,4,1,1,2,1,1,1,1],  // row 12 - ghost house
    [1,1,1,1,2,1,1,1,1,1,1,1,1,1,2,1,1,1,1],  // row 13
    [1,2,2,2,2,2,2,2,2,4,2,2,2,2,2,2,2,2,1],  // row 14
    [1,2,1,1,2,1,1,1,2,1,2,1,1,1,2,1,1,2,1],  // row 15
    [1,2,1,1,2,1,1,1,2,1,2,1,1,1,2,1,1,2,1],  // row 16
    [1,3,2,2,2,2,2,2,2,4,2,2,2,2,2,2,2,3,1],  // row 17 - power pellets, player spawn (17,9)
    [1,1,2,1,2,1,2,1,1,1,1,1,2,1,2,1,2,1,1],  // row 18
    [1,2,2,2,2,1,2,2,2,1,2,2,2,1,2,2,2,2,1],  // row 19
    [1,2,1,1,1,1,1,1,2,1,2,1,1,1,1,1,1,2,1],  // row 20
    [1,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,1],  // row 21
    [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],  // row 22
];

// Starting positions (row, col)
export const PLAYER_START = { row: 17, col: 9 };
export const BLINKY_START = { row: 8, col: 9 };
export const PINKY_START  = { row: 11, col: 9 };
export const INKY_START   = { row: 11, col: 8 };
export const CLYDE_START  = { row: 11, col: 10 };
export const GHOST_DOOR   = { row: 9, col: 9 };
export const GHOST_EXIT   = { row: 8, col: 9 };

export function directionToDelta(dir: Direction): [number, number] {
    switch (dir) {
        case Direction.UP:    return [0, -1];
        case Direction.DOWN:  return [0,  1];
        case Direction.LEFT:  return [-1, 0];
        case Direction.RIGHT: return [1,  0];
        default:              return [0,  0];
    }
}

export function oppositeDirection(dir: Direction): Direction {
    switch (dir) {
        case Direction.UP:    return Direction.DOWN;
        case Direction.DOWN:  return Direction.UP;
        case Direction.LEFT:  return Direction.RIGHT;
        case Direction.RIGHT: return Direction.LEFT;
        default:              return Direction.NONE;
    }
}
