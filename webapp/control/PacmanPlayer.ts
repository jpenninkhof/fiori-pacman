import Control from "sap/ui/core/Control";
import type RenderManager from "sap/ui/core/RenderManager";
import { Direction, CELL_SIZE, directionToDelta } from "../game/GameTypes";
import type { Player } from "../game/Player";

/**
 * The Pacman player character.
 * Renders a small canvas sprite; position is updated each frame via CSS transform
 * without triggering a UI5 re-render — keeping the animation smooth.
 *
 * @namespace com.sap.pacman.Pacman.control
 */
export default class PacmanPlayer extends Control {

    static readonly metadata = {
        properties: {
            /** Current grid column — kept in sync for tooling/debugging. */
            col: { type: "int", defaultValue: 0 },
            /** Current grid row. */
            row: { type: "int", defaultValue: 0 }
        }
    };

    static renderer = {
        apiVersion: 2,
        render(rm: RenderManager, _control: PacmanPlayer): void {
            rm.openStart("div", _control);
            rm.class("pacmanPlayerControl");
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
     * Uses direct DOM manipulation instead of UI5 re-render for 60fps performance.
     */
    syncFromLogic(player: Player): void {
        const dom = this.getDomRef() as HTMLElement | null;
        if (dom) {
            dom.style.transform = `translate(${player.x}px, ${player.y}px)`;
        }
        this._redraw(player);
    }

    private _redraw(player: Player): void {
        const ctx = this._ctx;
        if (!ctx) return;

        ctx.clearRect(0, 0, CELL_SIZE, CELL_SIZE);
        const cx = CELL_SIZE / 2;
        const cy = CELL_SIZE / 2;
        const r  = CELL_SIZE / 2 - 2;

        if (!player.alive) {
            // Death animation: wedge collapses to nothing
            const progress = Math.min(player.dyingFrame / 60, 1);
            const sweep = Math.PI * 2 * (1 - progress);
            if (sweep < 0.05) return;
            ctx.beginPath();
            ctx.moveTo(cx, cy);
            ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + sweep);
            ctx.closePath();
            ctx.fillStyle = "#f0ab00";
            ctx.fill();
            return;
        }

        let angle = 0;
        switch (player.direction) {
            case Direction.RIGHT: angle = 0;             break;
            case Direction.DOWN:  angle = Math.PI / 2;   break;
            case Direction.LEFT:  angle = Math.PI;        break;
            case Direction.UP:    angle = -Math.PI / 2;  break;
        }

        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.arc(cx, cy, r, angle + player.mouthAngle, angle + Math.PI * 2 - player.mouthAngle);
        ctx.closePath();
        ctx.fillStyle = "#f0ab00";
        ctx.fill();

        // Eye — offset perpendicular to movement direction
        const [edx, edy] = directionToDelta(player.direction);
        const ex = cx + (-edy) * r * 0.4;
        const ey = cy + (-edx) * r * 0.4 - r * 0.3;
        ctx.beginPath();
        ctx.arc(ex, ey, 2, 0, Math.PI * 2);
        ctx.fillStyle = "#000";
        ctx.fill();
    }
}
