import { RESOURCES } from "#/content/resources.ts";
import { type Road, ROADS } from "#/content/roads.ts";
import type { Panel } from "#/engine/action.ts";
import { formatDuration } from "#/engine/format.ts";
import {
	addFirstMessage,
	addMaterial,
	addSuspicion,
	addToCount,
	countSoldiersAtHome,
	getCalm,
	getCount,
	getLimit,
	getRoadSeconds,
	getRoadYield,
	hasUnlocked,
} from "#/engine/formulas.ts";
import { drawRandom, drawWhole } from "#/engine/random.ts";
import type { Game } from "#/engine/state.ts";
import { advanceErrands, getErrandProgress, getRepeat, listRepeating, startErrand } from "#/engine/systems/errands.ts";
import { getUpgradeActions } from "#/engine/systems/upgrades.ts";
import { describeSuspicion, lowerFirst } from "#/engine/text.ts";

const MOST_PARTIES = 3;

const isKnown = (game: Game, { needs }: Road) => needs.every((unlockId) => hasUnlocked(game, unlockId));

// averages out at the road's share, and somebody always comes back
export const drawLosses = (game: Game, { soldiers, lost }: Pick<Road, "soldiers" | "lost">) => {
	const expected = soldiers * lost;
	const losses = Math.floor(expected) + (drawRandom(game) < expected % 1 ? 1 : 0);
	return Math.min(soldiers - 1, losses);
};

const getRoadCalm = (game: Game, { id, calm }: Road) =>
	calm ? getCalm(game, { id: `road:${id}`, calm: calm.amount, fade: calm.fade }) : 0;

const countParties = ({ run }: Game) => run.journeys.filter(({ id }) => ROADS.some((road) => road.id === id && road.yields)).length;

const getBlockedReason = (game: Game, road: Road) => {
	const { journeys, stock } = game.run;
	if (journeys.some(({ id }) => id === road.id)) return undefined;
	if (road.yields && stock[road.yields.resourceId] >= getLimit(game, road.yields.resourceId)) {
		return `You have no room for more ${RESOURCES[road.yields.resourceId].name.toLowerCase()}`;
	}
	const atHome = countSoldiersAtHome(game);
	if (atHome < road.soldiers) return `Needs ${road.soldiers} soldiers at home. There are ${atHome}`;
	// a march goes along the wall, and keeps nobody else from leaving
	if (!road.yields) return undefined;
	const parties = getCount(game, "partyLimit");
	return countParties(game) >= parties ? `Only ${parties === 1 ? "one party" : `${parties} parties`} can be out at once` : undefined;
};

const sendParty = (game: Game, road: Road) => {
	startErrand(game.run.journeys, road.id, getRoadSeconds(game, road));
	game.run.starts[`road:${road.id}`] = game.run.seconds;
};

const receiveParty = (game: Game, road: Road) => {
	const { id, yields, returnText } = road;
	const { stock, uses } = game.run;
	if (yields) addMaterial(game, yields.resourceId, getRoadYield(game, drawWhole(game, yields.least, yields.most)));
	addSuspicion(game, -getRoadCalm(game, road));
	stock.soldiers = Math.max(0, stock.soldiers - drawLosses(game, road));
	addToCount(uses, `road:${id}`);
	addFirstMessage(game, `road:${id}`, returnText);
};

export const advanceRoads = (game: Game, seconds: number) => {
	const { run } = game;
	const returned = advanceErrands(run.journeys, seconds);
	run.journeys = run.journeys.filter((journey) => !returned.includes(journey));
	for (const { id } of returned)
		receiveParty(
			game,
			ROADS.find((road) => road.id === id)!,
		);

	if (!run.levels.roadRepeat) return;
	const known = ROADS.filter((road) => road.yields && isKnown(game, road));
	for (const road of listRepeating(game, "road:", known)) {
		if (!run.journeys.some(({ id }) => id === road.id) && !getBlockedReason(game, road)) sendParty(game, road);
	}
};

const describeRoad = (game: Game, road: Road) => {
	const { soldiers, yields } = road;
	return [
		yields
			? `${soldiers} soldiers bring back ${getRoadYield(game, yields.least)} to ${getRoadYield(game, yields.most)} ${RESOURCES[yields.resourceId].name.toLowerCase()} in ${formatDuration(getRoadSeconds(game, road))}.`
			: `${soldiers} soldiers march for ${formatDuration(getRoadSeconds(game, road))}. When they return, ${lowerFirst(describeSuspicion(game, -getRoadCalm(game, road)))} It works a little less well each time.`,
		"Now and then one of them stays there.",
	].join(" ");
};

export const getRoadsPanel = (game: Game): Panel | undefined => {
	if (!hasUnlocked(game, "roads")) return undefined;

	const { journeys, levels } = game.run;
	const parties = countParties(game);
	const roads = ROADS.filter((road) => isKnown(game, road));
	return {
		id: "roads",
		title: "The Roads",
		intro: `The ones who stay away are fine. They write. ${parties} of ${getCount(game, "partyLimit")} parties are out.`,
		place: "border",
		activity: journeys.length > 0 ? { kind: "march", intensity: Math.min(1, journeys.length / MOST_PARTIES) } : undefined,
		isIdle: parties === 0 && roads.some((road) => road.yields && getBlockedReason(game, road) === undefined),
		actions: [
			...roads.map((road) => ({
				id: `road:${road.id}`,
				icon: road.icon,
				title: road.title,
				detail: road.detail,
				effect: describeRoad(game, road),
				blockedReason: getBlockedReason(game, road),
				...getErrandProgress(journeys, road.id),
				repeat: levels.roadRepeat && road.yields ? getRepeat(game, `road:${road.id}`) : undefined,
				perform: (draft: Game) => sendParty(draft, road),
			})),
			...getUpgradeActions(game, "roads"),
		],
	};
};
