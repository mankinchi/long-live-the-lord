import { FAMILIES } from "#/content/families.ts";
import { MOODS } from "#/content/moods.ts";
import { MATERIAL_IDS } from "#/content/resources.ts";
import { addToCount, getVisitSeconds, hasUnlocked } from "#/engine/formulas.ts";
import { drawRandom } from "#/engine/random.ts";
import type { Game, Letter } from "#/engine/state.ts";
import { getMood } from "#/engine/systems/fights.ts";

const FIRST_VISIT_SECONDS = 150;
const WAIT_SECONDS = 25;
// leaves time to read three letters
const WAIT_WITH_LETTERS_SECONDS = 40;
export const FULL_BREATH = 100;
const FIRST_MOODS = ["audience", "student", "frightened"];

// the ones who have come least often, without the last one if anyone else is due
const listDueFamilies = ({ run }: Game) => {
	const visits = FAMILIES.map(({ id }) => run.uses[`visit:${id}`] ?? 0);
	const latest = Math.max(...FAMILIES.map(({ id }) => run.starts[`visit:${id}`] ?? -1));
	const due = FAMILIES.filter((_, index) => visits[index] === Math.min(...visits));
	const others = due.filter(({ id }) => latest === -1 || run.starts[`visit:${id}`] !== latest);
	return others.length > 0 ? others : due;
};

const drawFrom = <Item>(game: Game, items: Item[]) => items[Math.floor(drawRandom(game) * items.length)]!;

// the first three visits introduce the families in order
const chooseFamily = (game: Game) =>
	game.legacy.resets === 0 && game.run.fights < FAMILIES.length ? FAMILIES[game.run.fights]! : drawFrom(game, listDueFamilies(game));

export const inviteVisitor = (game: Game, letter: Letter | undefined = game.run.letters[0]) => {
	const { run } = game;
	if (run.visitor) return;

	const familyId = letter?.familyId ?? chooseFamily(game).id;
	const moodId = letter?.moodId ?? null;
	const duration = (run.fights === 0 ? FIRST_VISIT_SECONDS : getVisitSeconds(game)) * (getMood({ moodId })?.climb ?? 1);
	addToCount(run.uses, `visit:${familyId}`);
	run.starts[`visit:${familyId}`] = run.seconds;
	for (const { moodId: told } of run.letters) addToCount(game.legacy.scenes, `letter:${told}`);
	run.letters = [];
	run.visitor = {
		familyId,
		generation: game.legacy.families[familyId].generation,
		gifts: 0,
		remaining: duration,
		duration,
		breath: FULL_BREATH,
		moodId,
	};
};

// one from each family, each after something different; the one who is due lies on top
export const writeLetters = (game: Game) => {
	const first = drawFrom(game, listDueFamilies(game));
	// a guest brings what their family's present is made from, so it has to be something he has a use for
	let moods = MOODS.filter(({ brings }) => !brings || MATERIAL_IDS.every((material) => hasUnlocked(game, `material:${material}`)));
	// the story of the first letters speaks of these
	if (!game.legacy.scenes.letters) moods = FIRST_MOODS.map((moodId) => getMood({ moodId })!);
	addToCount(game.legacy.scenes, "letters");
	game.run.letters = [first, ...FAMILIES.filter((family) => family !== first)].map(({ id }) => {
		const mood = drawFrom(game, moods);
		moods = moods.filter((other) => other !== mood);
		return { familyId: id, moodId: mood.id };
	});
	game.run.visitorWait = WAIT_WITH_LETTERS_SECONDS;
};

export const awaitVisitor = (game: Game) => {
	game.run.visitorWait = WAIT_SECONDS;
	if (hasUnlocked(game, "letters")) writeLetters(game);
};
