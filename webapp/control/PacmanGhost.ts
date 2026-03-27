import Control from "sap/ui/core/Control";
import type RenderManager from "sap/ui/core/RenderManager";
import { Direction, GhostState, CELL_SIZE, directionToDelta } from "../game/GameTypes";
import type { Ghost, GhostColor } from "../game/Ghost";

const BODY_COLORS: Record<GhostColor, string> = {
    blinky: "#FF0000",
    pinky:  "#FFB8FF",
    inky:   "#00FFFF",
    clyde:  "#FFB852"
};

/**
 * A ghost enemy character.
 * One instance per ghost (Blinky, Pinky, Inky, Clyde).
 * Renders a canvas sprite; position updated each frame via CSS transform.
 *
 * @namespace com.sap.pacman.Pacman.control
 */
export default class PacmanGhost extends Control {

    static readonly metadata = {
        properties: {
            /** Ghost identity — determines base body color and AI behaviour. */
            color: { type: "string", defaultValue: "blinky" },
            col:   { type: "int",    defaultValue: 0 },
            row:   { type: "int",    defaultValue: 0 },
            /** Current ghost state for tooling inspection. */
            state: { type: "string", defaultValue: GhostState.NORMAL }
        }
    };

    static renderer = {
        apiVersion: 2,
        render(rm: RenderManager, control: PacmanGhost): void {
            rm.openStart("div", control);
            rm.class("pacmanGhostControl");
            rm.openEnd();

            rm.openStart("canvas");
            rm.attr("width",  String(CELL_SIZE));
            rm.attr("height", String(CELL_SIZE));
            rm.openEnd();
            rm.close("canvas");

            rm.close("div");
        }
    };

    private _ctx: CanvasRenderingContext2D | null = null;

    onAfterRendering(): void {
        const canvas = this.getDomRef()?.querySelector("canvas") as HTMLCanvasElement | null;
        this._ctx = canvas?.getContext("2d") ?? null;
    }

    /**
     * Called every frame by PacmanBoard — moves the DOM element and redraws the sprite.
     */
    syncFromLogic(ghost: Ghost): void {
        const dom = this.getDomRef() as HTMLElement | null;
        if (dom) {
            dom.style.transform = `translate(${ghost.x}px, ${ghost.y}px)`;
        }
        this._redraw(ghost);
    }

    private _redraw(ghost: Ghost): void {
        const ctx = this._ctx;
        if (!ctx) return;

        ctx.clearRect(0, 0, CELL_SIZE, CELL_SIZE);
        const cx = CELL_SIZE / 2;
        const cy = CELL_SIZE / 2;
        const r  = CELL_SIZE / 2 - 2;

        if (ghost.state === GhostState.EATEN) {
            this._drawEyes(ctx, cx, cy, r, ghost.direction);
            return;
        }

        let bodyColor: string;
        if (ghost.isFrightened) {
            if (ghost.isBlinking) {
                bodyColor = (Math.floor(ghost.frightTimer / 8) % 2 === 0) ? "#FFFFFF" : "#0000FF";
            } else {
                bodyColor = "#0000FF";
            }
        } else {
            bodyColor = BODY_COLORS[ghost.color];
        }

        // Body: upper semicircle
        ctx.beginPath();
        ctx.arc(cx, cy - r * 0.1, r, Math.PI, 0);

        // Zigzag skirt (3 bumps)
        const baseY = cy + r * 0.9;
        const zagW  = (r * 2) / 3;
        ctx.lineTo(cx + r, baseY);
        for (let i = 0; i < 3; i++) {
            ctx.lineTo(cx + r - (i + 0.5) * zagW, baseY - r * 0.35);
            ctx.lineTo(cx + r - (i + 1) * zagW,   baseY);
        }
        ctx.closePath();
        ctx.fillStyle = bodyColor;
        ctx.fill();

        if (ghost.isFrightened) {
            this._drawScaredFace(ctx, cx, cy, r);
        } else {
            this._drawEyes(ctx, cx, cy - r * 0.1, r, ghost.direction);
        }
    }

    private _drawEyes(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, dir: Direction): void {
        const eyeOX = r * 0.35;
        const eyeR  = r * 0.22;
        const pupR  = eyeR * 0.55;
        const [dx, dy] = directionToDelta(dir);

        for (const ox of [-eyeOX, eyeOX]) {
            ctx.beginPath();
            ctx.arc(cx + ox, cy, eyeR, 0, Math.PI * 2);
            ctx.fillStyle = "#FFFFFF";
            ctx.fill();

            ctx.beginPath();
            ctx.arc(cx + ox + dx * pupR * 0.7, cy + dy * pupR * 0.7, pupR, 0, Math.PI * 2);
            ctx.fillStyle = "#0000BB";
            ctx.fill();
        }
    }

    private _drawScaredFace(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number): void {
        ctx.fillStyle = "#FFAAAA";
        for (const ox of [-r * 0.3, r * 0.3]) {
            ctx.beginPath();
            ctx.arc(cx + ox, cy - r * 0.2, r * 0.1, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.beginPath();
        ctx.strokeStyle = "#FFAAAA";
        ctx.lineWidth = 1.5;
        const my = cy + r * 0.25;
        ctx.moveTo(cx - r * 0.45, my);
        ctx.bezierCurveTo(cx - r * 0.15, my - r * 0.25, cx + r * 0.15, my + r * 0.25, cx + r * 0.45, my);
        ctx.stroke();
        ctx.lineWidth = 1;
    }
}
