import { type Scene, type SceneChoice, SCENES } from "#/content/scenes.ts";
import type { Action } from "#/engine/action.ts";
import { addEmbers, addMessage, addSuspicion, getBrazierSize, shedPower } from "#/engine/formulas.ts";
import type { Game } from "#/engine/state.ts";

export const advanceScenes = (game: Game) => {
	if (game.moments.length > 0) return;

	const scene = SCENES.find(({ id, isReached }) => !game.legacy.scenes[id] && isReached(game));
	if (!scene) return;

	game.legacy.scenes[scene.id] = 1;
	game.moments.push({ kind: "scene", sceneId: scene.id });
};

const chooseInScene = (game: Game, { giveShare = 0, embersShare = 0, soldiers = 0, suspicion = 0, lessons = 0, message }: SceneChoice) => {
	const size = getBrazierSize(game);
	if (giveShare > 0) shedPower(game, size * giveShare);
	addEmbers(game, size * embersShare);
	game.run.stock.soldiers += soldiers;
	addSuspicion(game, suspicion);
	game.legacy.lessons += lessons;
	addMessage(game, message);
	game.moments = game.moments.slice(1);
};

export const getScene = (sceneId: string): Scene => SCENES.find(({ id }) => id === sceneId)!;

export const getSceneChoices = (sceneId: string): Action[] =>
	getScene(sceneId).choices.map((choice) => ({
		id: `scene:${sceneId}:${choice.id}`,
		icon: choice.icon,
		title: choice.title,
		detail: choice.detail,
		perform: (draft) => chooseInScene(draft, choice),
	}));
