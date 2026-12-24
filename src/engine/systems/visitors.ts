import type { FamilyId } from "#/content/families.ts";
import { PAPER_FOR_A_REPLY } from "#/content/moods.ts";
import { MEMORIES } from "#/content/memories.ts";
import { NOTHING_LEFT } from "#/content/power.ts";
import { GIFTS, GIFT_LIMIT } from "#/content/recipes.ts";
import type { Action, Panel } from "#/engine/action.ts";
import { formatDuration } from "#/engine/format.ts";
import { addSuspicion, getPower, getReach, getUntoldLine, hasUnlocked } from "#/engine/formulas.ts";
import { SUSPICION } from "#/engine/measures.ts";
import type { Game, Visitor } from "#/engine/state.ts";
import { describeMood } from "#/engine/systems/arrivals.ts";
import {
	describeFight,
	describeReach,
	isHeldBackByPower,
	listOfficersAtArrival,
	getBreathLost,
	getCloseness,
	getFamily,
	getHelpMeasures,
	getMood,
	getName,
} from "#/engine/systems/fights.ts";
import { FULL_BREATH, inviteVisitor } from "#/engine/systems/letters.ts";
import { getUpgradeActions } from "#/engine/systems/upgrades.ts";
import { formatPercent } from "#/engine/text.ts";

const HURRIED_SECONDS = 15;
const HURRY_SUSPICION = 0.02;
const BREATHLESS_SECONDS = 120;
// a climb of many ticks adds up to a hair more or less than its length
const ARRIVED_SECONDS = 1e-6;

const climb = (visitor: Visitor, seconds: number, isTired: boolean) => {
	const climbed = Math.min(seconds, visitor.remaining);
	visitor.remaining -= climbed;
	if (visitor.remaining < ARRIVED_SECONDS) visitor.remaining = 0;
	if (isTired) visitor.breath = Math.max(0, visitor.breath - getBreathLost(visitor, climbed));
};

export const advanceVisitor = (game: Game, seconds: number) => {
	const { run } = game;
	if (!hasUnlocked(game, "stair")) return;
	if (!run.visitor) {
		run.visitorWait -= seconds;
		if (run.visitorWait <= 0) inviteVisitor(game);
		return;
	}
	if (run.visitor.remaining <= 0) return;

	climb(run.visitor, seconds, !run.isResting);
	if (run.visitor.remaining === 0) game.moments.push({ kind: "arrival" });
};

const getVisitorView = (game: Game, visitor: Visitor) => {
	const mood = describeMood(game, visitor);
	return {
		id: `${game.legacy.resets}-${game.run.fights}`,
		name: getName(visitor),
		detail: `${mood ? `${mood}. ` : ""}${describeFight(game, visitor)}`,
		progress: Math.min(1, Math.max(0, 1 - visitor.remaining / visitor.duration)),
		secondsLeft: Math.max(0, visitor.remaining),
		closeness: getCloseness(game, visitor),
		reach: getReach(game),
	};
};

type Help = { text: string; needs: string; isDone?: (game: Game, visitor: Visitor) => boolean };

const hasEveryPresent = (_: Game, { gifts }: Visitor) => gifts >= GIFT_LIMIT;

const HELP: Record<FamilyId, Help[]> = {
	varo: [{ text: "forge them a better sword in the Workshop", needs: "material:iron", isDone: hasEveryPresent }],
	bell: [
		{ text: "give the soldiers the day off in the Barracks", needs: "barracks", isDone: ({ run }) => run.isResting },
		{ text: "bottle a tonic in the Workshop", needs: "material:moonwort", isDone: hasEveryPresent },
	],
	sanni: [
		{
			text: "send your officers on leave in the Court",
			needs: "court",
			isDone: (game, visitor) => listOfficersAtArrival(game, visitor).length === 0,
		},
		{ text: "draw them a map in the Workshop", needs: "material:paper", isDone: hasEveryPresent },
	],
};

const getNextMemory = (game: Game) => MEMORIES.find(({ id }) => !game.legacy.memories[id]);

const describeRecord = (game: Game) => {
	const { closest } = game.legacy;
	const next = getNextMemory(game);
	return [
		`At 100% you lose the fight, which is what you're here for. ${getPower(game) === 0 ? NOTHING_LEFT : "The last 5% is only possible once your power is 0."}`,
		closest > 0 && `The closest anyone has come is ${formatPercent(closest)}.`,
		closest > 0 && next && `At ${formatPercent(next.closeness)}, something you've forgotten will come back to you.`,
	]
		.filter(Boolean)
		.join(" ");
};

const describeHelp = (game: Game, visitor: Visitor) => {
	const ways = HELP[visitor.familyId]
		.filter(({ needs, isDone }) => hasUnlocked(game, needs) && !isDone?.(game, visitor))
		.map(({ text }) => text);
	if (isHeldBackByPower(game, visitor))
		return ` There is nothing more to do for ${getName(visitor)}.${getPower(game) > 0 ? ` ${describeReach(game)}` : ""}`;
	return ways.length > 0
		? ` To help ${getName(visitor)}, ${ways.join(", or ")}.`
		: ` There is nothing more to do for ${getName(visitor)}, except wait.`;
};

const getIntro = (game: Game) => {
	const { visitor, letters, visitorWait } = game.run;
	if (visitor) return `${describeRecord(game)}${describeHelp(game, visitor)}`;
	if (letters.length === 0)
		return `${describeRecord(game)} Nobody is on the stair. The next visitor sets out in ${formatDuration(visitorWait)}.`;
	return `${describeRecord(game)} Three people have written. Choose who comes, or the one on top sets out in ${formatDuration(visitorWait)}.`;
};

const getLetterActions = (game: Game): Action[] =>
	game.run.letters.map((letter, index) => {
		const { familyId, moodId } = letter;
		const { generation } = game.legacy.families[familyId];
		const writer: Visitor = { familyId, moodId, generation, gifts: 0, remaining: 0, duration: 1, breath: FULL_BREATH };
		const mood = getMood(letter)!;
		return {
			id: `letter:${index}`,
			icon: getFamily(familyId).icon,
			title: `Invite ${getName(writer)}, ${getFamily(familyId).kind}`,
			detail: getUntoldLine(game, `letter:${mood.id}`, mood.letters) ?? getFamily(familyId).envelope,
			effect: describeMood(game, writer),
			group: "Three letters",
			costs: [{ resourceId: "paper", amount: PAPER_FOR_A_REPLY }],
			perform: (draft) => inviteVisitor(draft, letter),
		};
	});

const getHurryBlock = ({ run }: Game) => {
	if (run.rests.hurry) return `You have no breath left to blow it with. Again in ${formatDuration(run.rests.hurry)}`;
	return run.visitor && run.visitor.remaining <= HURRIED_SECONDS ? "They're nearly here" : undefined;
};

const getHurry = (game: Game): Action => {
	const { visitor } = game.run;
	const isLate = game.run.crafts.some(({ id, remaining }) => remaining > HURRIED_SECONDS && GIFTS.some((gift) => gift.id === id));
	const isUndoingRest = visitor?.familyId === "bell" && game.run.isResting;
	return {
		id: "hurry",
		icon: "horn",
		title: "Blow the horn",
		detail: visitor ? "It's rude, and it works." : "Somebody will hear it.",
		effect: visitor
			? `${getName(visitor)} runs the rest of the way, and is at your door in ${HURRIED_SECONDS} seconds.${isLate ? " What you're making for them won't be ready." : ""}${isUndoingRest ? " Running past the soldiers costs a monk the breath you were saving with the day off." : ""}`
			: "The next visitor sets out now",
		group: "Hurry them up",
		blockedReason: getHurryBlock(game),
		measures: [...(hasUnlocked(game, "suspicion") ? [SUSPICION] : []), ...getHelpMeasures(game)],
		perform: (draft) => {
			addSuspicion(draft, HURRY_SUSPICION);
			draft.run.rests.hurry = BREATHLESS_SECONDS;
			// running past the whole yard is as tiring as being stopped by it
			if (draft.run.visitor) climb(draft.run.visitor, draft.run.visitor.remaining - HURRIED_SECONDS, true);
			else draft.run.visitorWait = 0;
		},
	};
};

export const getStairPanel = (game: Game): Panel | undefined => {
	if (!hasUnlocked(game, "stair")) return undefined;

	const { visitor, letters, stock } = game.run;
	return {
		id: "stair",
		title: "The Stair",
		place: "stair",
		visitor: visitor ? getVisitorView(game, visitor) : undefined,
		activity: visitor
			? {
					kind: visitor.remaining > 0 ? "climb" : "fight",
					intensity: visitor.remaining > 0 ? Math.min(1, Math.max(0, 1 - visitor.remaining / visitor.duration)) : 1,
				}
			: undefined,
		isIdle: letters.length > 0 && stock.paper >= PAPER_FOR_A_REPLY,
		intro: getIntro(game),
		actions: [
			...getLetterActions(game),
			...(hasUnlocked(game, "horn") ? [getHurry(game)] : []),
			...getUpgradeActions(game, "stair", getHelpMeasures(game)),
		],
	};
};
