import { LESSONS, type Terror, TERRORS } from "#/content/lessons.ts";
import { YEAR_LATER, getLessonsText } from "#/content/story.ts";
import { type Action, type Panel, getGains } from "#/engine/action.ts";
import { addToCount, getLessonsEarned } from "#/engine/formulas.ts";
import { getMeasuresForEffects } from "#/engine/measures.ts";
import { describeGain, lowerFirst } from "#/engine/text.ts";
import { createRun, type Game } from "#/engine/state.ts";

const getStartingSoldiers = ({ legacy }: Game) =>
	LESSONS.reduce((total, { id, startingSoldiers = 0 }) => total + startingSoldiers * (legacy.levels[id] ?? 0), 0);

const beTerrible = (game: Game, { id, aftermath }: Terror) => {
	game.legacy.terror = id;
	const earned = getLessonsEarned(game);
	game.legacy.lessons += earned;
	game.legacy.resets += 1;
	game.run = createRun();
	game.run.stock.soldiers = getStartingSoldiers(game);
	game.moments = [{ kind: "yearLater", text: `${aftermath}\n\n${YEAR_LATER.ending}\n\n${getLessonsText(earned)}` }];
};

const describeTerror = (game: Game, { id, detail, effects }: Terror) => {
	const without = { ...game, legacy: { ...game.legacy, terror: null } };
	const chosen = { ...game, legacy: { ...game.legacy, terror: id } };
	const [kept, usual] = [getLessonsEarned(chosen), getLessonsEarned(without)];
	const nextYear = effects.filter(({ stat }) => stat !== "lessonsKept");
	return [
		detail,
		kept === usual ? `You keep ${kept} lessons.` : `You keep ${kept} lessons instead of ${usual}.`,
		...getGains(without, chosen, getMeasuresForEffects(game, nextYear)).map(
			(gain) => `Next year, going by today: ${lowerFirst(describeGain(gain))}`,
		),
	].join(" ");
};

export const getReckoningChoices = (game: Game): Action[] =>
	TERRORS.map((terror) => ({
		id: `terror:${terror.id}`,
		icon: terror.icon,
		title: terror.title,
		detail: describeTerror(game, terror),
		perform: (draft) => beTerrible(draft, terror),
	}));

export const getLessonsPanel = (game: Game): Panel | undefined => {
	const { legacy } = game;
	if (legacy.resets === 0) return undefined;

	return {
		id: "lessons",
		title: "What You Learned",
		place: "keep",
		intro: `Power comes back every year. What you learned stays. You have ${legacy.lessons} lessons to spend.`,
		actions: LESSONS.map(({ id, icon, title, detail, costs, effects, startingSoldiers = 0 }): Action => {
			const level = legacy.levels[id] ?? 0;
			const price = costs[level];
			const getBlockedReason = () => {
				if (price === undefined) return "You know this by heart";
				return legacy.lessons < price ? `Needs ${price} lessons` : undefined;
			};
			return {
				id: `lesson:${id}`,
				icon,
				title,
				detail,
				effect:
					[
						startingSoldiers > 0 && `${startingSoldiers} soldiers join you now, and at the start of every year`,
						price !== undefined && `Takes ${price} of your ${legacy.lessons} lessons`,
					]
						.filter(Boolean)
						.join(". ") || undefined,
				owned: level,
				limit: costs.length,
				measures: getMeasuresForEffects(game, effects),
				blockedReason: getBlockedReason(),
				perform: (draft) => {
					draft.legacy.lessons -= price ?? 0;
					addToCount(draft.legacy.levels, id);
					draft.run.stock.soldiers += startingSoldiers;
				},
			};
		}),
	};
};
