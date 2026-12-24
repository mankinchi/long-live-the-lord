import { LESSONS, type Terror, TERRORS } from "#/content/lessons.ts";
import { getYearLaterText } from "#/content/story.ts";
import { type Action, type Panel, getGains } from "#/engine/action.ts";
import { UPGRADES } from "#/content/upgrades.ts";
import { addSoldiers, addToCount, getFullPower, getLessonsEarned, getLimit } from "#/engine/formulas.ts";
import { getMeasuresForEffects } from "#/engine/measures.ts";
import { describeGain, formatWholePower, lowerFirst } from "#/engine/text.ts";
import { createRun, type Game } from "#/engine/state.ts";

const getStartingSoldiers = ({ legacy }: Game) =>
	LESSONS.reduce((total, { id, startingSoldiers = 0 }) => total + startingSoldiers * (legacy.levels[id] ?? 0), 0);

const beTerrible = (game: Game, { id, aftermath }: Terror) => {
	game.legacy.terror = id;
	const earned = getLessonsEarned(game);
	game.legacy.lessons += earned;
	game.legacy.resets += 1;
	const kept = UPGRADES.filter((upgrade) => upgrade.isKept && game.run.levels[upgrade.id]).map((upgrade) => [upgrade.id, 1] as const);
	game.run = { ...createRun(), levels: Object.fromEntries(kept) };
	addSoldiers(game, getStartingSoldiers(game));
	game.moments = [
		{
			kind: "yearLater",
			text: `${aftermath}\n\n${getYearLaterText({ power: formatWholePower(getFullPower(game)), earned, held: game.legacy.lessons, hasHelpers: kept.length > 0 })}`,
		},
	];
};

const describeTerror = (game: Game, { id, detail, effects }: Terror) => {
	const without = { ...game, legacy: { ...game.legacy, terror: null } };
	const chosen = { ...game, legacy: { ...game.legacy, terror: id } };
	const [kept, usual] = [getLessonsEarned(chosen), getLessonsEarned(without)];
	const later = effects.filter(({ stat }) => stat !== "lessonsKept");
	return [
		detail,
		kept === usual ? `You keep ${kept} lessons.` : `You keep ${kept} lessons instead of ${usual}.`,
		...getGains(without, chosen, getMeasuresForEffects(game, later)).map(
			(gain) => `On a day like today, ${lowerFirst(describeGain(gain))}`,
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
		intro: `Your power came back. What you learned stayed. You have ${legacy.lessons} ${legacy.lessons === 1 ? "lesson" : "lessons"} left to spend, and whatever they buy is yours for good.`,
		actions: LESSONS.map(({ id, icon, title, detail, costs, effects, startingSoldiers = 0 }): Action => {
			const level = legacy.levels[id] ?? 0;
			const price = costs[level];
			const joining = Math.min(startingSoldiers, Math.max(0, getLimit(game, "soldiers") - game.run.stock.soldiers));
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
						startingSoldiers > 0 &&
							`${joining > 0 ? `${joining} soldiers join you now` : "You have no beds free for anyone now"}, and ${startingSoldiers} more are there every time you start over`,
						price !== undefined && `Takes ${price} lessons`,
					]
						.filter(Boolean)
						.join(". ") || undefined,
				owned: level,
				ownedLabel: "Times learned",
				limit: costs.length,
				measures: price === undefined ? [] : getMeasuresForEffects(game, effects),
				blockedReason: getBlockedReason(),
				perform: (draft) => {
					draft.legacy.lessons -= price ?? 0;
					addToCount(draft.legacy.levels, id);
					addSoldiers(draft, startingSoldiers);
				},
			};
		}),
	};
};
