import { type Scene, type SceneChoice, SCENES } from "#/content/scenes.ts";
import { type Action, getGains } from "#/engine/action.ts";
import { addEmbers, addMessage, addSuspicion, getEmbersForSeconds, hasUnlocked } from "#/engine/formulas.ts";
import { getMeasuresForEffects } from "#/engine/measures.ts";
import { type Game, copyForPreview } from "#/engine/state.ts";
import { describeGain, describeSuspicion, formatNumber } from "#/engine/text.ts";

const LEAST_EMBERS = 100;
// a scene never follows straight on from another moment
const BREATHER_SECONDS = 20;

export const hasHadBreather = ({ run }: Game, seconds: number) => run.seconds - (run.starts.breather ?? -seconds) >= seconds;

export const advanceScenes = (game: Game) => {
	if (game.moments.length > 0 || !hasHadBreather(game, BREATHER_SECONDS)) return;

	const scene = SCENES.find(({ id, isReached }) => !game.legacy.scenes[id] && isReached(game));
	if (!scene) return;

	game.legacy.scenes[scene.id] = 1;
	game.moments.push({ kind: "scene", sceneId: scene.id });
};

export const getScene = (sceneId: string): Scene => SCENES.find(({ id }) => id === sceneId)!;

const getEmbers = (game: Game, { emberSeconds = 0 }: SceneChoice) =>
	emberSeconds > 0 ? getEmbersForSeconds(game, emberSeconds, LEAST_EMBERS) : 0;

const chooseInScene = (game: Game, sceneId: string, choice: SceneChoice) => {
	const { id, soldiers = 0, suspicion = 0, effects, message } = choice;
	const embers = getEmbers(game, choice);
	if (embers > 0) addEmbers(game, embers, true);
	if (effects) game.run.levels[`scene:${sceneId}:${id}`] = 1;
	// whoever follows him home brings a bed
	game.run.stock.soldiers += soldiers;
	addSuspicion(game, suspicion);
	addMessage(game, message);
	game.moments = game.moments.slice(1);
};

const describeChoice = (game: Game, sceneId: string, choice: SceneChoice) => {
	const { id, detail, soldiers = 0, suspicion = 0, effects = [] } = choice;
	const embers = getEmbers(game, choice);
	const after = copyForPreview(game);
	after.run.levels[`scene:${sceneId}:${id}`] = 1;
	return [
		detail,
		...getGains(game, after, getMeasuresForEffects(game, effects)).map(describeGain),
		embers > 0 && `${formatNumber(embers)} embers come loose.`,
		soldiers > 0 && `${soldiers} soldiers join you, for nothing.`,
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
		detail: describeChoice(game, sceneId, choice),
		perform: (draft) => chooseInScene(draft, sceneId, choice),
	}));
