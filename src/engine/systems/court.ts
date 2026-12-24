import { type Appearance, APPEARANCES, LAWS, OFFICERS, SLIP } from "#/content/court.ts";
import type { Action, Panel } from "#/engine/action.ts";
import { type Cost, addMessage, addSuspicion, addToCount, getEmberIncome, getSuspicionGrowth, hasUnlocked } from "#/engine/formulas.ts";
import type { Game } from "#/engine/state.ts";

const LEAST_ROAR_COST = 60;

export const advanceCourt = (game: Game, seconds: number) => {
	const { rests } = game.run;
	for (const id of Object.keys(rests)) {
		rests[id]! -= seconds;
		if (rests[id]! <= 0) delete rests[id];
	}
	if (game.moments.length > 0) return;

	addSuspicion(game, getSuspicionGrowth(game) * seconds);
	if (game.run.suspicion >= 1) game.moments.push({ kind: "reckoning" });
};

const getOfficers = ({ run }: Game): Action[] =>
	OFFICERS.filter(({ id, appearsAtShed }) => run.officers[id] || run.peakShed >= appearsAtShed).map(
		({ id, icon, name, appoint, detail, effect, cost, arrival }) => {
			const post = run.officers[id];
			if (!post) {
				return {
					id: `officer:${id}`,
					icon,
					title: appoint,
					detail,
					effect,
					group: "Officers",
					costs: [{ resourceId: "embers", amount: cost }],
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
				detail: post === "present" ? `${effect}. Also: has eyes.` : `Is at the seaside, worrying. ${effect}.`,
				effect: post === "present" ? "Suspicion grows slower" : "Suspicion grows faster",
				group: "Officers",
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

const getAppearances = (game: Game): Action[] =>
	APPEARANCES.filter(({ cost }) => "emberSeconds" in cost || hasUnlocked(game, `material:${cost.resourceId}`)).map((appearance) => {
		const id = `appear:${appearance.id}`;
		const calm = appearance.calm * appearance.fade ** (game.run.uses[id] ?? 0);
		return {
			id,
			icon: appearance.icon,
			title: appearance.title,
			detail: appearance.detail,
			effect: `Suspicion falls by ${(calm * 100).toFixed(1)}%. Less next time`,
			group: "Appearances",
			costs: [getCost(game, appearance)],
			isReclaimed: true,
			blockedReason: game.run.rests[id] === undefined ? undefined : "They are still trembling from last time",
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
	effect: SLIP.effect,
	group: "Appearances",
	blockedReason: run.rests[SLIP.id] === undefined ? undefined : "Let them talk first",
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

export const getLawsPanel = (game: Game): Panel | undefined => {
	if (!hasUnlocked(game, "laws")) return undefined;

	return {
		id: "laws",
		title: "The Law",
		place: "gate",
		activity: game.run.law ? { kind: "audience", intensity: 0.5 } : undefined,
		intro: "One edict may stand at a time. The realm can only be confused in one direction.",
		actions: LAWS.map(({ id, icon, title, detail, effect, paper, enacted }) =>
			game.run.law === id
				? {
						id: `law:${id}`,
						icon,
						title: `Repeal the ${title}`,
						detail: "The paper is not returned. The paper never is.",
						effect,
						perform: ({ run }) => {
							run.law = null;
						},
					}
				: {
						id: `law:${id}`,
						icon,
						title,
						detail,
						effect,
						costs: [{ resourceId: "paper", amount: paper }],
						perform: (draft) => {
							draft.run.law = id;
							addMessage(draft, enacted);
						},
					},
		),
	};
};
