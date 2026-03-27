import Controller from "sap/ui/core/mvc/Controller";
import Text from "sap/m/Text";
import MessageToast from "sap/m/MessageToast";

/**
 * @namespace com.sap.pacman.Pacman.controller
 */
export default class Main extends Controller {

    public onInit(): void {
        // nothing needed – game auto-starts in PacmanGame.onAfterRendering
    }

    public onScoreChange(event: { getParameter: (name: string) => number }): void {
        const score = event.getParameter("score");
        const text = this.byId("scoreText") as Text;
        text?.setText(`Score: ${score}`);
    }

    public onLivesChange(event: { getParameter: (name: string) => number }): void {
        const lives = event.getParameter("lives");
        const text = this.byId("livesText") as Text;
        text?.setText(`Lives: ${lives}`);
    }

    public onGameOver(): void {
        MessageToast.show("Game Over! Press ENTER to restart.", { duration: 3000 });
    }

    public onLevelComplete(): void {
        const levelText = this.byId("levelText") as Text;
        // Level number is tracked inside the engine; increment our display
        const current = parseInt(levelText?.getText()?.replace("Level: ", "") ?? "1", 10);
        levelText?.setText(`Level: ${current + 1}`);
        MessageToast.show("Level complete! Next level starting…", { duration: 2000 });
    }
}
