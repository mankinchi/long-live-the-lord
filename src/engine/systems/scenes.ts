import { type Scene, type SceneChoice, SCENES } from "#/content/scenes.ts";
import type { Action } from "#/engine/action.ts";
import { addEmbers, addMessage, addSuspicion, getBrazierSize, hasUnlocked, shedPower } from "#/engine/formulas.ts";
import { describeSuspicion, formatNumber } from "#/engine/text.ts";
import { hasRoomForMoment, openMoment } from "#/engine/moments.ts";
import type { Game } from "#/engine/state.ts";

export const advanceScenes = (game: Game) => {
	if (!hasRoomForMoment(game)) return;

	const scene = SCENES.find(({ id, isReached }) => !game.legacy.scenes[id] && isReached(game));
	if (!scene) return;

	game.legacy.scenes[scene.id] = 1;
	openMoment(game, { kind: "scene", sceneId: scene.id });
};

// what doesn't fit the brazier leaves him for good
const splitEmbers = (game: Game, embers: number) => {
	const landing = Math.min(embers, Math.max(0, getBrazierSize(game) - game.run.stock.embers));
	return { landing, leaving: embers - landing };
};

const chooseInScene = (game: Game, { giveShare = 0, embersShare = 0, soldiers = 0, suspicion = 0, message }: SceneChoice) => {
	const size = getBrazierSize(game);
	if (giveShare > 0) shedPower(game, size * giveShare);
	if (embersShare > 0) {
		const { landing, leaving } = splitEmbers(game, size * embersShare);
		addEmbers(game, landing);
		shedPower(game, leaving);
	}
	game.run.stock.soldiers += soldiers;
	addSuspicion(game, suspicion);
	addMessage(game, message);
	game.moments = game.moments.slice(1);
};

export const getScene = (sceneId: string): Scene => SCENES.find(({ id }) => id === sceneId)!;

const describeChoice = (game: Game, { detail, giveShare = 0, embersShare = 0, soldiers = 0, suspicion = 0 }: SceneChoice) => {
	const size = getBrazierSize(game);
	const { landing, leaving } = splitEmbers(game, size * embersShare);
	const lost = size * giveShare + leaving;
	return [
		detail,
		landing >= 1 && `${formatNumber(landing)} embers land in the brazier.`,
		lost >= 1 && `${formatNumber(lost)} embers leave you for good.`,
		soldiers > 0 && `${soldiers} soldiers join you.`,
		suspicion !== 0 && hasUnlocked(game, "suspicion") && describeSuspicion(game, suspicion),
	]
		.filter((part) => part !== false)
		.join(" ");
};

export const getSceneChoices = (game: Game, sceneId: string): Action[] =>
	getScene(sceneId).choices.map((choice) => ({
		id: `scene:${sceneId}:${choice.id}`,
		icon: choice.icon,
		title: choice.title,
		detail: describeChoice(game, choice),
		perform: (draft) => chooseInScene(draft, choice),
	}));
