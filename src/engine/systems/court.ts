import { LESSONS } from "#/content/lessons.ts";
import { type Appearance, APPEARANCES, LAWS, LEAVE_SECONDS, OFFICERS, SLIP } from "#/content/court.ts";
import type { Action, Panel } from "#/engine/action.ts";
import type { Effect } from "#/engine/effects.ts";
import { formatDuration } from "#/engine/format.ts";
import {
	type Cost,
	addFirstMessage,
	addSuspicion,
	addToCount,
	getCalm,
	getEmbersForSeconds,
	getReach,
	countLessonsToday,
	getSuspicionGrowth,
	hasUnlocked,
} from "#/engine/formulas.ts";
import { EMBERS_A_SECOND, SUSPICION, SUSPICION_A_MINUTE, getMeasuresForEffects } from "#/engine/measures.ts";
import type { Game } from "#/engine/state.ts";
import { getHelpMeasures } from "#/engine/systems/fights.ts";
import { formatPercent } from "#/engine/text.ts";

const LEAST_ROAR_COST = 60;

const runDown = (counts: Record<string, number>, seconds: number) => {
	for (const id of Object.keys(counts)) counts[id] = Math.max(0, counts[id]! - seconds);
};

export const advanceCourt = (game: Game, seconds: number) => {
	const { run } = game;
	runDown(run.rests, seconds);
	runDown(run.officers, seconds);
	addSuspicion(game, getSuspicionGrowth(game) * seconds);
	if (run.suspicion >= 1 && game.moments.length === 0) game.moments.push({ kind: "reckoning" });
};

const getAppointment = (
	game: Game,
	{ id, icon, name, post, detail, effect, cost, arrival, effects }: (typeof OFFICERS)[number],
): Action => ({
	id: `officer:${id}`,
	icon,
	title: `Appoint ${name}, your ${post}`,
	detail,
	effect,
	group: "Officers",
	costs: [{ resourceId: "embers", amount: cost }],
	measures: [
		...(id === "omu" ? [EMBERS_A_SECOND] : []),
		...getMeasuresForEffects(game, effects),
		...(hasUnlocked(game, "suspicion") ? [SUSPICION_A_MINUTE] : []),
	],
	perform: (draft) => {
		draft.run.officers[id] = 0;
		addFirstMessage(draft, `officer:${id}`, arrival);
	},
});

const getLeave = (game: Game, { id, icon, name, effect }: (typeof OFFICERS)[number]): Action => {
	const leave = game.run.officers[id]!;
	return {
		id: `officer:${id}`,
		icon,
		title: `Send ${name} on leave`,
		detail:
			leave > 0
				? "At the seaside, worrying about you."
				: `Four minutes at the seaside${hasUnlocked(game, "family:sanni") ? ", or until an archer has gone" : ""}. ${name} won't enjoy it.`,
		effect:
			leave > 0
				? undefined
				: `${effect}. On leave, ${name} does none of that, and doesn't notice anything${hasUnlocked(game, "family:sanni") ? " or jump in front of arrows" : ""}`,
		group: "Officers",
		blockedReason: leave > 0 ? "On leave" : undefined,
		progress: leave > 0 ? 1 - leave / LEAVE_SECONDS : undefined,
		secondsLeft: leave > 0 ? leave : undefined,
		measures:
			leave > 0
				? []
				: [EMBERS_A_SECOND, ...(hasUnlocked(game, "suspicion") ? [SUSPICION_A_MINUTE] : []), ...getHelpMeasures(game, "sanni")],
		perform: (draft) => {
			draft.run.officers[id] = LEAVE_SECONDS;
		},
	};
};

const getOfficers = (game: Game): Action[] => {
	const appointed = OFFICERS.filter(({ id }) => game.run.officers[id] !== undefined);
	const waiting = OFFICERS.filter(({ id }) => game.run.officers[id] === undefined);
	return [
		...appointed.map((officer) => getLeave(game, officer)),
		...waiting.slice(0, 2).map((officer, index) => ({
			...getAppointment(game, officer),
			blockedReason: index === 0 ? undefined : `Comes after ${waiting[0]!.name}`,
		})),
	];
};

const getCost = (game: Game, { cost }: Appearance): Cost =>
	"emberSeconds" in cost ? { resourceId: "embers", amount: getEmbersForSeconds(game, cost.emberSeconds, LEAST_ROAR_COST) } : cost;

const getRestLeft = ({ run }: Game, id: string) => run.rests[id] || undefined;

const getAppearanceBlock = (game: Game, id: string) => {
	const rest = getRestLeft(game, id);
	if (rest) return `They haven't got over the last time. Again in ${formatDuration(rest)}`;
	return game.run.suspicion === 0 ? "There is no suspicion to bring down" : undefined;
};

const getAppearances = (game: Game): Action[] =>
	APPEARANCES.filter(({ cost }) => "emberSeconds" in cost || hasUnlocked(game, `material:${cost.resourceId}`)).map((appearance) => {
		const id = `appear:${appearance.id}`;
		return {
			id,
			icon: appearance.icon,
			title: appearance.title,
			detail: appearance.detail,
			effect: "Works a little less well every time",
			measures: [SUSPICION],
			group: "Be frightening",
			costs: [getCost(game, appearance)],
			blockedReason: getAppearanceBlock(game, id),
			perform: (draft) => {
				addSuspicion(draft, -getCalm(draft, { ...appearance, id }));
				addToCount(draft.run.uses, id);
				draft.run.rests[id] = appearance.restSeconds;
				addFirstMessage(draft, id, appearance.message);
			},
		};
	});

const describeLessons = (game: Game) => {
	const lessons = countLessonsToday(game);
	const prices = LESSONS.flatMap(({ id, costs }) => costs.slice(game.legacy.levels[id] ?? 0)).toSorted((first, second) => first - second);
	let left = lessons;
	const learnable = prices.filter((price) => (left -= price) >= 0).length;
	const reach = getReach(game);
	const lessonsAtReach = countLessonsToday({ ...game, run: { ...game.run, bestCloseness: Math.max(game.run.bestCloseness, reach) } });
	const more =
		lessonsAtReach > lessons
			? `Losing more power and wrecking more kinds of room add to it, and so does a closer fight: one that got ${formatPercent(reach)} of the way would make it ${lessonsAtReach}`
			: "Losing more power, a closer fight and more kinds of room wrecked all add to it";
	return `If you started over today, you would keep ${lessons} lessons: enough to learn ${learnable} ${learnable === 1 ? "thing" : "things"}, and each makes every life after this one faster. ${more}`;
};

const getSlip = (game: Game): Action => {
	const rest = getRestLeft(game, SLIP.id);
	return {
		id: SLIP.id,
		icon: SLIP.icon,
		title: SLIP.title,
		detail: SLIP.detail,
		effect: describeLessons(game),
		measures: [SUSPICION],
		group: "Stop hiding it",
		blockedReason: rest ? `Let them talk first. Again in ${formatDuration(rest)}` : undefined,
		perform: (draft) => {
			addSuspicion(draft, SLIP.suspicion);
			addToCount(draft.run.uses, SLIP.id);
			draft.run.rests[SLIP.id] = SLIP.restSeconds;
			addFirstMessage(draft, SLIP.id, SLIP.message, "warning");
		},
	};
};

export const getCourtPanel = (game: Game): Panel | undefined => {
	if (!hasUnlocked(game, "court")) return undefined;

	const present = OFFICERS.filter(({ id }) => game.run.officers[id] === 0).length;
	return {
		id: "court",
		title: "The Court",
		place: "hall",
		isIdle: OFFICERS.some(({ id, cost }) => game.run.officers[id] === undefined && game.run.stock.embers >= cost),
		activity: present > 0 ? { kind: "audience", intensity: present / OFFICERS.length } : undefined,
		intro: "They would do anything for you, except the one thing.",
		actions: [
			...getOfficers(game),
			...(hasUnlocked(game, "appearances") ? getAppearances(game) : []),
			...(hasUnlocked(game, "slip") ? [getSlip(game)] : []),
		],
	};
};

// a new edict also ends the one that stands
const getChangedEffects = ({ run }: Game, effects: Effect[]) => {
	const ending = LAWS.find(({ id }) => id === run.law)?.effects ?? [];
	return [...effects, ...ending.filter(({ stat }) => effects.every((effect) => effect.stat !== stat))];
};

// the embers in all are there even when only the standing law changes them
const getLawMeasures = (game: Game, effects: Effect[]) => {
	const measures = getMeasuresForEffects(game, getChangedEffects(game, effects));
	return measures.includes(EMBERS_A_SECOND) ? measures : [...measures, EMBERS_A_SECOND];
};

export const getLawsPanel = (game: Game): Panel | undefined => {
	if (!hasUnlocked(game, "laws")) return undefined;

	const standing = LAWS.find(({ id }) => id === game.run.law);
	return {
		id: "laws",
		title: "The Law",
		place: "gate",
		isIdle: !standing && LAWS.some(({ paper }) => game.run.stock.paper >= paper),
		activity: standing ? { kind: "audience", intensity: 0.5 } : undefined,
		intro: `Only one law can stand at a time, and a new one ends the old. ${standing ? `The ${standing.title} stands now.` : "None stands now."}`,
		actions: LAWS.map(({ id, icon, title, detail, note, paper, enacted, effects }): Action => {
			const shared = { id: `law:${id}`, icon, effect: note, measures: getLawMeasures(game, effects) };
			if (game.run.law === id) {
				return {
					...shared,
					title: `Repeal the ${title}`,
					detail: "It costs nothing. You don't get the paper back.",
					effect: undefined,
					perform: ({ run }) => {
						run.law = null;
					},
				};
			}
			return {
				...shared,
				title,
				detail,
				costs: [{ resourceId: "paper", amount: paper }],
				perform: (draft) => {
					draft.run.law = id;
					addFirstMessage(draft, `law:${id}`, enacted);
				},
			};
		}),
	};
};
