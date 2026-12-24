import { LESSONS, type Terror, TERRORS } from "#/content/lessons.ts";
import { YEAR_LATER } from "#/content/story.ts";
import type { Action, Panel } from "#/engine/action.ts";
import { addToCount, getMultiplier } from "#/engine/formulas.ts";
import { createRun, type Game } from "#/engine/state.ts";

const BASE_LESSONS = 3;
const LESSONS_PER_ORDER_SHED = 1.4;
const LESSONS_PER_ROOM = 1;
const LESSONS_FOR_CLOSENESS = 10;

export const getLessonsEarned = (game: Game) => {
	const { shed, rooms, bestCloseness } = game.run;
	const earned =
		BASE_LESSONS +
		Math.log10(1 + shed) * LESSONS_PER_ORDER_SHED +
		Object.keys(rooms).length * LESSONS_PER_ROOM +
		bestCloseness * LESSONS_FOR_CLOSENESS;
	return Math.floor(earned * getMultiplier(game, "lessonsKept"));
};

const getStartingSoldiers = ({ legacy }: Game) =>
	LESSONS.reduce((total, { id, startingSoldiers = 0 }) => total + startingSoldiers * (legacy.levels[id] ?? 0), 0);

const beTerrible = (game: Game, { id, aftermath }: Terror) => {
	game.legacy.terror = id;
	const earned = getLessonsEarned(game);
	game.legacy.lessons += earned;
	game.legacy.resets += 1;
	game.run = createRun();
	game.run.stock.soldiers = getStartingSoldiers(game);
	game.moments = [{ kind: "yearLater", text: `${aftermath}\n\n${YEAR_LATER.ending} You kept ${earned} lessons.` }];
};

export const getReckoningChoices = (): Action[] =>
	TERRORS.map((terror) => ({
		id: `terror:${terror.id}`,
		icon: terror.icon,
		title: terror.title,
		detail: terror.detail,
		perform: (draft) => beTerrible(draft, terror),
	}));

export const getLessonsPanel = (game: Game): Panel | undefined => {
	const { legacy } = game;
	if (legacy.resets === 0) return undefined;

	return {
		id: "lessons",
		title: "What You Learned",
		place: "keep",
		intro: `Power comes back. This doesn't leave. Lessons to spend: ${legacy.lessons}.`,
		actions: LESSONS.map(({ id, icon, title, detail, effect, costs, startingSoldiers = 0 }): Action => {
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
				effect: price === undefined ? effect : `${effect}. Takes ${price} lessons`,
				owned: level,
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
