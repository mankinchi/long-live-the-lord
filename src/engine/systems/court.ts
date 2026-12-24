import { type Appearance, APPEARANCES, LAWS, OFFICERS, SLIP } from "#/content/court.ts";
import type { Action, Panel } from "#/engine/action.ts";
import type { Effect } from "#/engine/effects.ts";
import {
	type Cost,
	addMessage,
	addSuspicion,
	addToCount,
	getEmberIncome,
	getSuspicionGrowth,
	hasUnlocked,
	isKnown,
} from "#/engine/formulas.ts";
import { EMBERS_A_SECOND, SUSPICION, SUSPICION_A_MINUTE, YOUR_POWER, getMeasuresForEffects } from "#/engine/measures.ts";
import { hasRoomForMoment, openMoment } from "#/engine/moments.ts";
import type { Game } from "#/engine/state.ts";
import { formatDuration } from "#/engine/format.ts";
import { lowerFirst } from "#/engine/text.ts";

const LEAST_ROAR_COST = 60;

export const advanceCourt = (game: Game, seconds: number) => {
	const { rests } = game.run;
	for (const id of Object.keys(rests)) {
		rests[id]! -= seconds;
		if (rests[id]! <= 0) delete rests[id];
	}
	if (game.moments.length > 0) return;

	addSuspicion(game, getSuspicionGrowth(game) * seconds);
	if (game.run.suspicion >= 1 && hasRoomForMoment(game)) openMoment(game, { kind: "reckoning" });
};

const getOfficers = (game: Game): Action[] =>
	OFFICERS.filter(({ id, appearsAtShed }) => game.run.officers[id] || game.run.peakShed >= appearsAtShed).map(
		({ id, icon, name, appoint, detail, effect, cost, arrival }) => {
			const post = game.run.officers[id];
			const measures = [EMBERS_A_SECOND, ...(hasUnlocked(game, "suspicion") ? [SUSPICION_A_MINUTE] : [])];
			if (!post) {
				return {
					id: `officer:${id}`,
					icon,
					title: appoint,
					detail,
					effect,
					group: "Officers",
					costs: [{ resourceId: "embers", amount: cost }],
					measures,
					perform: (draft) => {
						draft.run.officers[id] = "present";
						addMessage(draft, arrival);
					},
				};
			}
			return {
				id: `officer:${id}`,
				icon,
				title: post === "present" ? `Send ${name.split(",")[0]} on leave` : `Call ${name.split(",")[0]} back`,
				detail:
					post === "present" ? "Also: has eyes. Leave costs nothing, and they can be called back." : "At the seaside, worrying about you.",
				effect: post === "present" ? `Now: ${lowerFirst(effect)}` : effect,
				group: "Officers",
				measures,
				perform: (draft) => {
					draft.run.officers[id] = post === "present" ? "away" : "present";
				},
			};
		},
	);

const getCost = (game: Game, { cost }: Appearance): Cost =>
	"emberSeconds" in cost
		? { resourceId: "embers", amount: Math.ceil(Math.max(LEAST_ROAR_COST, getEmberIncome(game) * cost.emberSeconds)) }
		: cost;

const getAppearanceBlock = ({ run }: Game, id: string) => {
	if (run.rests[id] !== undefined) return `They are still trembling. Again in ${formatDuration(run.rests[id])}`;
	return run.suspicion === 0 ? "There is no suspicion to calm" : undefined;
};

const getAppearances = (game: Game): Action[] =>
	APPEARANCES.filter(({ cost }) => "emberSeconds" in cost || hasUnlocked(game, `material:${cost.resourceId}`)).map((appearance) => {
		const id = `appear:${appearance.id}`;
		const calm = appearance.calm * appearance.fade ** (game.run.uses[id] ?? 0);
		return {
			id,
			icon: appearance.icon,
			title: appearance.title,
			detail: appearance.detail,
			effect: "Works a little less well each time",
			measures: [SUSPICION, YOUR_POWER],
			group: "Appearances",
			costs: [getCost(game, appearance)],
			isReclaimed: true,
			blockedReason: getAppearanceBlock(game, id),
			perform: (draft) => {
				addSuspicion(draft, -calm);
				addToCount(draft.run.uses, id);
				draft.run.rests[id] = appearance.restSeconds;
				if (draft.run.uses[id] === 1) addMessage(draft, appearance.message);
			},
		};
	});

const getSlip = ({ run }: Game): Action => ({
	id: SLIP.id,
	icon: SLIP.icon,
	title: SLIP.title,
	detail: SLIP.detail,
	measures: [SUSPICION],
	group: "Appearances",
	blockedReason: run.rests[SLIP.id] === undefined ? undefined : `Let them talk first. Again in ${formatDuration(run.rests[SLIP.id]!)}`,
	perform: (draft) => {
		addSuspicion(draft, SLIP.suspicion);
		addToCount(draft.run.uses, SLIP.id);
		draft.run.rests[SLIP.id] = SLIP.restSeconds;
		if (draft.run.uses[SLIP.id] === 1) addMessage(draft, SLIP.message, "warning");
	},
});

export const getCourtPanel = (game: Game): Panel | undefined => {
	if (!hasUnlocked(game, "court")) return undefined;

	const present = OFFICERS.filter(({ id }) => game.run.officers[id] === "present").length;
	return {
		id: "court",
		title: "The Court",
		place: "hall",
		activity: present > 0 ? { kind: "audience", intensity: present / OFFICERS.length } : undefined,
		intro: "They would do anything for you except the one thing.",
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

export const getLawsPanel = (game: Game): Panel | undefined => {
	if (!hasUnlocked(game, "laws")) return undefined;

	return {
		id: "laws",
		title: "The Law",
		place: "gate",
		activity: game.run.law ? { kind: "audience", intensity: 0.5 } : undefined,
		intro: "One edict can stand at a time, and a new one ends the old. The realm can only be confused in one direction.",
		actions: LAWS.map(({ id, icon, title, detail, note, paper, enacted, effects }) =>
			game.run.law === id
				? {
						id: `law:${id}`,
						icon,
						title: `Repeal the ${title}`,
						detail: "The paper is not returned. The paper never is.",
						effect: note && isKnown(game, note.needs) ? `Now: ${lowerFirst(note.text)}` : undefined,
						measures: getMeasuresForEffects(game, effects),
						perform: ({ run }) => {
							run.law = null;
						},
					}
				: {
						id: `law:${id}`,
						icon,
						title,
						detail,
						effect: note && isKnown(game, note.needs) ? note.text : undefined,
						measures: getMeasuresForEffects(game, getChangedEffects(game, effects)),
						costs: [{ resourceId: "paper", amount: paper }],
						perform: (draft) => {
							draft.run.law = id;
							addMessage(draft, enacted);
						},
					},
		),
	};
};
