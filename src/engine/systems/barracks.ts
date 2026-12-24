import { WEN_TAL_KEEPS } from "#/content/court.ts";
import { type Road, ROADS } from "#/content/roads.ts";
import type { Panel } from "#/engine/action.ts";
import {
	addMessage,
	addSuspicion,
	addToCount,
	getRoadSeconds,
	getRoadYield,
	getSoldierCost,
	hasUnlocked,
	isRecruiting,
} from "#/engine/formulas.ts";
import { EMBERS_A_SECOND } from "#/engine/measures.ts";
import { drawRandom, drawWhole } from "#/engine/random.ts";
import type { Game } from "#/engine/state.ts";
import { formatDuration } from "#/engine/format.ts";
import { describeSuspicion } from "#/engine/text.ts";

const FULL_YARD = 40;

const canSend = ({ run }: Game, { soldiers }: Road) => run.journey === null && run.stock.soldiers >= soldiers;

const sendParty = (game: Game, road: Road) => {
	const duration = getRoadSeconds(game, road);
	game.run.journey = { roadId: road.id, remaining: duration, duration };
	game.run.lastRoadId = road.id;
};

// averages out at the road's share, and somebody always comes back
export const drawLosses = (game: Game, { soldiers, lost }: Pick<Road, "soldiers" | "lost">) => {
	const expected = soldiers * lost;
	const losses = Math.floor(expected) + (drawRandom(game) < expected % 1 ? 1 : 0);
	return Math.min(soldiers - 1, losses);
};

const getCalm = ({ run }: Game, { id, calm }: Road) => (calm ? calm.amount * calm.fade ** (run.uses[`road:${id}`] ?? 0) : 0);

const receiveParty = (game: Game, road: Road) => {
	const { id, yields, calm, returnText } = road;
	const { stock, uses } = game.run;
	if (yields) stock[yields.resourceId] += getRoadYield(game, drawWhole(game, yields.least, yields.most));
	if (calm) addSuspicion(game, -getCalm(game, road));
	stock.soldiers = Math.max(0, stock.soldiers - drawLosses(game, road));
	addToCount(uses, `road:${id}`);
	game.run.journey = null;
	if (uses[`road:${id}`] === 1) addMessage(game, returnText);
};

export const advanceRoads = (game: Game, seconds: number) => {
	const { run } = game;
	if (run.journey) {
		run.journey.remaining -= seconds;
		const road = ROADS.find(({ id }) => id === run.journey?.roadId);
		if (run.journey.remaining <= 0 && road) receiveParty(game, road);
	}

	const lastRoad = ROADS.find(({ id }) => id === run.lastRoadId);
	if (run.officers.wenTal === "present" && lastRoad && canSend(game, lastRoad) && run.stock.soldiers - lastRoad.soldiers >= WEN_TAL_KEEPS)
		sendParty(game, lastRoad);
};

const trainSoldier = ({ run }: Game) => {
	run.stock.soldiers += 1;
	run.trained += 1;
};

export const advanceRecruiting = (game: Game) => {
	const cost = getSoldierCost(game);
	if (!isRecruiting(game) || game.run.purse < cost) return;

	game.run.purse -= cost;
	trainSoldier(game);
};

export const getBarracksPanel = (game: Game): Panel | undefined => {
	if (!hasUnlocked(game, "barracks")) return undefined;

	const { soldiers } = game.run.stock;
	return {
		id: "barracks",
		title: "The Barracks",
		intro: "Every morning they drill against you. Every soldier knocks embers loose, all day, whether you sigh or not.",
		place: "barracks",
		activity: soldiers > 0 ? { kind: "drill", intensity: Math.min(1, soldiers / FULL_YARD) } : undefined,
		actions: [
			{
				id: "train",
				icon: "soldier",
				title: "Train a soldier",
				detail: "Show them where to stand. Try not to win.",
				owned: soldiers,
				getNextCost: (draft) => ({ resourceId: "embers", amount: getSoldierCost(draft) }),
				measures: [EMBERS_A_SECOND],
				perform: trainSoldier,
			},
		],
	};
};

const describeRoad = (game: Game, road: Road) => {
	const { soldiers, lost, yields, calm } = road;
	const found =
		yields &&
		`${getRoadYield(game, yields.least)} to ${getRoadYield(game, yields.most)} ${{ iron: "iron", moonwort: "moonwort", paper: "paper" }[yields.resourceId as "iron"]}`;
	return [
		`Takes ${soldiers} soldiers for ${formatDuration(getRoadSeconds(game, road))}${found ? `, and brings back ${found}` : ""}.`,
		calm &&
			(game.run.suspicion > 0
				? `${describeSuspicion(game, -getCalm(game, road))} That happens when they return, and works less well each time.`
				: "There is no suspicion for it to calm."),
		`About 1 in ${Math.round(1 / lost)} won't come home.`,
	]
		.filter(Boolean)
		.join(" ");
};

export const getRoadsPanel = (game: Game): Panel | undefined => {
	if (!hasUnlocked(game, "roads")) return undefined;

	const { journey, lastRoadId, stock } = game.run;
	const isLedgerKept = game.run.officers.wenTal === "present";
	const getBlockedReason = ({ id, soldiers }: Road) => {
		if (stock.soldiers < soldiers) return `Needs ${soldiers} soldiers. You have ${stock.soldiers}`;
		if (!journey || journey.roadId === id) return undefined;
		if (!isLedgerKept) return "One party at a time";
		return lastRoadId === id ? "Next in Wen Tal's ledger" : undefined;
	};
	const describeNext = ({ id }: Road) =>
		isLedgerKept && journey && journey.roadId !== id ? " Wen Tal will send the next party, and every one after it, down this road." : "";

	return {
		id: "roads",
		title: "The Roads",
		intro: "They go out in step. Most of them come back. The others write.",
		place: "border",
		activity: journey ? { kind: "march", intensity: 1 } : undefined,
		actions: ROADS.filter(({ unlockId }) => hasUnlocked(game, unlockId)).map((road) => ({
			id: `road:${road.id}`,
			icon: road.icon,
			title: road.title,
			detail: road.detail,
			effect: `${describeRoad(game, road)}${describeNext(road)}`,
			progress: journey?.roadId === road.id ? 1 - journey.remaining / journey.duration : undefined,
			blockedReason: getBlockedReason(road),
			perform: (draft) => {
				if (draft.run.journey) draft.run.lastRoadId = road.id;
				else sendParty(draft, road);
			},
		})),
	};
};
