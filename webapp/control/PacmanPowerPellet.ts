import Control from "sap/ui/core/Control";
import type RenderManager from "sap/ui/core/RenderManager";
import { CELL_SIZE } from "../game/GameTypes";

/**
 * A power pellet — larger pulsing dot that frightens ghosts.
 * Rendered as a CSS circle with a keyframe pulse animation.
 *
 * @namespace com.sap.pacman.Pacman.control
 */
export default class PacmanPowerPellet extends Control {

    static readonly metadata = {
        properties: {
            col:   { type: "int",     defaultValue: 0     },
            row:   { type: "int",     defaultValue: 0     },
            eaten: { type: "boolean", defaultValue: false }
        }
    };

    static renderer = {
        apiVersion: 2,
        render(rm: RenderManager, control: PacmanPowerPellet): void {
            const x = control.getCol() * CELL_SIZE + CELL_SIZE / 2 - 6;
            const y = control.getRow() * CELL_SIZE + CELL_SIZE / 2 - 6;

            rm.openStart("div", control);
            rm.class("pacmanPowerPellet");
            if (control.getEaten()) rm.class("pacmanPowerPellet--eaten");
            rm.style("left", `${x}px`);
            rm.style("top",  `${y}px`);
            rm.openEnd();
            rm.close("div");
        }
    };

    getCol():   number  { return this.getProperty("col")   as number;  }
    getRow():   number  { return this.getProperty("row")   as number;  }
    getEaten(): boolean { return this.getProperty("eaten") as boolean; }
    setEaten(v: boolean): this { return this.setProperty("eaten", v); }
}
