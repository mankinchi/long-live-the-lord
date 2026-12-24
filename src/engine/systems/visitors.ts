import Decimal from "break_infinity.js";
import { LAWS } from "#/content/court.ts";
import {
	AFTERMATHS,
	type Family,
	type FamilyId,
	FAMILIES,
	FIRST_FIGHT,
	QUICK_END,
	SENT_HOME,
	STANCES,
	type StanceId,
} from "#/content/families.ts";
import { GIFTS } from "#/content/gifts.ts";
import type { HabitId } from "#/content/habits.ts";
import { MAX_ROOM_DAMAGE, type Room, ROOMS } from "#/content/rooms.ts";
import { type Action, type Measure, type Panel, getGains } from "#/engine/action.ts";
import {
	addMessage,
	addSuspicion,
	addToCount,
	getEmberIncome,
	getMultiplier,
	getVisitSeconds,
	getWeakness,
	hasUnlocked,
	isKnown,
	shedPower,
} from "#/engine/formulas.ts";
import { formatGain } from "#/engine/format.ts";
import { SUSPICION, getMeasuresForEffects } from "#/engine/measures.ts";
import { openMoment } from "#/engine/moments.ts";
import { drawRandom } from "#/engine/random.ts";
import type { Game, Visitor } from "#/engine/state.ts";
import { describeGain, describeSuspicion, formatNumber, formatPercent } from "#/engine/text.ts";

const FIRST_VISIT_SECONDS = 300;
const BASE_GUARD = 165;
const GUARD_LOST_TO_WEAKNESS = 1.25;
const GUARD_KEPT_PER_HABIT = 0.94;
const BASE_STRENGTH = 13;
const FAVOURITE_STRENGTH = 6;
const GIFT_LIMIT = 1;
const GIFT_SUSPICION = 0.012;
const LEARNED_FROM_CLOSENESS = 3;
const FIRST_RUN_CLOSENESS = 0.75;
const CLOSENESS_PER_RESET = 0.04;
const MAX_CLOSENESS = 0.95;
const BLOW_SECONDS = 150;
const LEAST_BLOW = 20;
const BLOW_WITHOUT_ROOMS = 3;
const REASSURANCE_KEPT = 0.8;
const ROOMS_BY_CLOSENESS = [0.1, 0.25, 0.42, 0.6];

const getFamily = (familyId: FamilyId) => FAMILIES.find(({ id }) => id === familyId)!;

const getFamilyName = (familyId: FamilyId) => ({ varo: "the Varo", bell: "the Bell", sanni: "the Sanni" })[familyId];

const getGiftLimit = ({ run }: Game) => GIFT_LIMIT + (LAWS.find(({ id }) => id === run.law)?.extraGifts ?? 0);

const countGifts = ({ gifts }: Visitor, giftId: string) => gifts.filter((id) => id === giftId).length;

// the first three visits introduce the families in order
const chooseFamily = (game: Game): Family => {
	const introduced = game.run.fights;
	if (game.legacy.resets === 0 && introduced < FAMILIES.length) return FAMILIES[introduced]!;

	const others = FAMILIES.filter(({ id }) => id !== game.run.visitor?.familyId);
	return others[Math.floor(drawRandom(game) * others.length)]!;
};

export const inviteVisitor = (game: Game) => {
	const family = chooseFamily(game);
	const duration = game.run.fights === 0 ? FIRST_VISIT_SECONDS : getVisitSeconds(game);
	const { generation } = game.legacy.families[family.id];
	game.run.visitor = { familyId: family.id, generation, gifts: [], remaining: duration, duration };
};

export const advanceVisitor = (game: Game, seconds: number) => {
	const { visitor } = game.run;
	if (!visitor || visitor.remaining <= 0) return;

	visitor.remaining -= seconds;
	if (visitor.remaining <= 0) openMoment(game, { kind: "arrival" });
};

export const getGuard = (game: Game, habitId: HabitId) =>
	BASE_GUARD * 10 ** (-getWeakness(game) * GUARD_LOST_TO_WEAKNESS) * GUARD_KEPT_PER_HABIT ** (game.run.levels[habitId] ?? 0);

// how near anyone can get this year
const getClosenessLimit = ({ legacy }: Game) => Math.min(MAX_CLOSENESS, FIRST_RUN_CLOSENESS + legacy.resets * CLOSENESS_PER_RESET);

// how near a visitor can get to killing him, where 1 would do it
export const getCloseness = (game: Game, visitor: Visitor) => {
	const family = getFamily(visitor.familyId);
	const giftStrength = visitor.gifts.reduce(
		(total, giftId) =>
			total + (GIFTS.find(({ id }) => id === giftId)?.strength ?? 0) + (giftId === family.favourite ? FAVOURITE_STRENGTH : 0),
		0,
	);
	const strength = BASE_STRENGTH + game.legacy.families[family.id].experience + giftStrength;
	return Math.min(getClosenessLimit(game), strength / getGuard(game, family.tests));
};

export const getClosenessMeasure = ({ run }: Game): Measure[] => {
	const { visitor } = run;
	if (!visitor) return [];

	const name = getFamily(visitor.familyId).getVisitorName(visitor.generation);
	return [
		{
			label: `How close ${name} can get to killing you`,
			unit: "percent",
			getValue: (game) => (game.run.visitor ? getCloseness(game, game.run.visitor) * 100 : 0),
		},
	];
};

const getBreakableRooms = (game: Game) =>
	ROOMS.filter(({ id, needs }) => isKnown(game, needs) && (game.run.rooms[id] ?? 0) < MAX_ROOM_DAMAGE);

export const countRoomsWrecked = (game: Game, visitor: Visitor) => {
	const closeness = getCloseness(game, visitor);
	const reached = ROOMS_BY_CLOSENESS.filter((threshold) => closeness >= threshold).length;
	return Math.min(getBreakableRooms(game).length, reached === 0 ? 0 : reached + countGifts(visitor, "tonic"));
};

const wreckRooms = (game: Game, visitor: Visitor, count: number): Room[] => {
	const hasMap = visitor.gifts.includes("map");
	const path = hasMap ? [2, 2, 1, 1, 0, 0] : [0, 1, 1, 2, 2, 0];
	// with a map nothing matters more than how deep a room is
	const depthWeight = hasMap ? 100 : 4;
	const wrecked: Room[] = [];

	for (let step = 0; step < count; step++) {
		const getScore = (room: Room) =>
			Math.abs(room.depth - path[step]!) * depthWeight + (game.run.rooms[room.id] ?? 0) * 2 + drawRandom(game);
		const [next] = getBreakableRooms(game)
			.filter((room) => !wrecked.includes(room))
			.map((room) => ({ room, score: getScore(room) }))
			.toSorted((first, second) => first.score - second.score);
		if (!next) break;

		wrecked.push(next.room);
		game.run.rooms[next.room.id] = (game.run.rooms[next.room.id] ?? 0) + 1;
	}
	return wrecked;
};

// with no room left to break, the whole fight lands on him
const getBlow = (game: Game, visitor: Visitor) =>
	Math.ceil(Math.max(LEAST_BLOW, getEmberIncome(game) * BLOW_SECONDS) * getCloseness(game, visitor)) *
	(getBreakableRooms(game).length === 0 ? BLOW_WITHOUT_ROOMS : 1);

const getLearned = (game: Game, visitor: Visitor, { id, learned }: (typeof STANCES)[number]) =>
	(learned + (id === "gentle" ? getCloseness(game, visitor) * LEARNED_FROM_CLOSENESS : 0)) * getMultiplier(game, "familyMemory");

// tells the damage in the numbers it changed, by comparing the castle before and after
const describeDamage = (before: Game, after: Game, wrecked: Room[]) =>
	wrecked.map((room) => {
		const only = { ...before, run: { ...before.run, rooms: { ...before.run.rooms, [room.id]: after.run.rooms[room.id]! } } };
		const gains = getGains(before, only, getMeasuresForEffects(before, room.effects));
		return [`${room.name}. ${room.damage}`, ...gains.map(describeGain)].join(" ");
	});

const fight = (game: Game, stance: (typeof STANCES)[number]) => {
	const { run, legacy } = game;
	const { visitor } = run;
	if (!visitor) return;

	const name = getFamily(visitor.familyId).getVisitorName(visitor.generation);
	const family = legacy.families[visitor.familyId];
	const closeness = getCloseness(game, visitor);
	const learned = getLearned(game, visitor, stance);
	const endings: Record<StanceId, () => { title: string; text: string; damage: string[]; summary: string }> = {
		terrible: () => ({ ...QUICK_END, damage: [], summary: `${name} came for you. It was over quickly, and the court is calmer.` }),
		mercy: () => ({ ...SENT_HOME, damage: [], summary: `${name} came for you, and went home again. They'll be back.` }),
		gentle: () => {
			const before = structuredClone({ ...game, moments: [], messages: [] });
			// counted before the blow lands, because a weaker lord would lose more rooms than he was told
			const count = countRoomsWrecked(game, visitor);
			shedPower(game, getBlow(game, visitor));
			const wrecked = wreckRooms(game, visitor, count);
			return {
				...AFTERMATHS.findLast(({ from }) => closeness >= from)!,
				damage: describeDamage(before, game, wrecked),
				summary: `${name} came for you. ${wrecked.length > 0 ? `Broken: ${wrecked.map((room) => room.name.toLowerCase()).join(", ")}.` : "Nothing was broken but a vase."}`,
			};
		},
	};
	const { title, text, damage, summary } = endings[stance.id]();

	run.fights += 1;
	if (stance.id !== "terrible") run.bestCloseness = Math.max(run.bestCloseness, closeness);
	family.experience += learned;
	if (stance.id === "mercy") {
		family.spared += 1;
	} else {
		family.generation += 1;
		family.spared = 0;
	}
	addSuspicion(game, getSuspicionChange(game, stance));
	addToCount(run.uses, `stance:${stance.id}`);

	game.moments = game.moments.filter(({ kind }) => kind !== "arrival");
	game.moments.push({ kind: "aftermath", title, text: [text.replaceAll("{name}", name), ...damage].join("\n\n") });
	addMessage(game, summary, "grave");
	inviteVisitor(game);
};

// a quick end reassures the court a little less each time
const getSuspicionChange = ({ run }: Game, { id, suspicion }: (typeof STANCES)[number]) =>
	id === "terrible" ? suspicion * REASSURANCE_KEPT ** (run.uses["stance:terrible"] ?? 0) : suspicion;

const describeRooms = (game: Game, rooms: number) => {
	if (getBreakableRooms(game).length === 0) return "There is nothing left to break, so every blow lands on you.";
	if (rooms === 0) return "They aren't strong enough to break a room yet.";
	return `They break ${rooms === 1 ? "one room, and that makes" : `${rooms} rooms, and each one makes`} something easier for you.`;
};

const describeProgress = (game: Game, now: number, next: number) => {
	if (next === now) {
		return `Nobody can get past ${formatPercent(getClosenessLimit(game))} of the way to killing you this year, but what they learn is kept for the years after.`;
	}
	const { before, after } = formatGain({ label: "", from: new Decimal(now * 100), to: new Decimal(next * 100), unit: "percent" });
	return `Without any help from you, their next visit would get ${after} of the way to killing you, not ${before}.`;
};

const describeStance = (game: Game, stance: (typeof STANCES)[number]) => {
	const visitor = game.run.visitor!;
	const family = getFamilyName(visitor.familyId);
	const rooms = countRoomsWrecked(game, visitor);
	const suspicion = hasUnlocked(game, "suspicion") ? describeSuspicion(game, getSuspicionChange(game, stance)) : "";

	switch (stance.id) {
		case "terrible":
			return `The court is reassured, a little less each time. Nothing gets broken, and ${family} learn nothing. ${suspicion}`.trim();
		case "gentle":
			return `${describeRooms(game, rooms)} ${formatNumber(getBlow(game, visitor))} embers are knocked out of you. ${suspicion}`.trim();
		case "mercy": {
			const learned = structuredClone({ ...game, moments: [], messages: [] });
			learned.legacy.families[visitor.familyId].experience += getLearned(game, visitor, stance);
			const bare = { ...visitor, gifts: [] };
			return `They live, and tell ${family} how you fight. ${describeProgress(game, getCloseness(game, bare), getCloseness(learned, bare))} ${suspicion}`.trim();
		}
	}
};

export const getArrivalChoices = (game: Game): Action[] =>
	STANCES.map((stance) => ({
		id: `stance:${stance.id}`,
		icon: stance.icon,
		title: stance.title,
		detail: describeStance(game, stance),
		perform: (draft) => fight(draft, stance),
	}));

export const getArrivalText = (game: Game) => {
	const visitor = game.run.visitor!;
	const { getVisitorName, arrival, again } = getFamily(visitor.familyId);
	const name = getVisitorName(visitor.generation);
	const isFirst = game.run.fights === 0 && game.legacy.resets === 0;
	const outlook = isFirst
		? FIRST_FIGHT
		: `At their best, they could get ${formatPercent(getCloseness(game, visitor))} of the way to killing you. It isn't enough yet. What matters is what it leaves behind.`;
	return { title: name, text: `${name} ${game.legacy.families[visitor.familyId].spared > 0 ? again : arrival}\n\n${outlook}` };
};

const getVisitorView = ({ run, legacy }: Game) => {
	const { familyId, generation, remaining, duration } = run.visitor!;
	const { getVisitorName, approach } = getFamily(familyId);
	return {
		id: `${legacy.resets}-${run.fights}`,
		name: getVisitorName(generation),
		detail: approach,
		progress: Math.min(1, Math.max(0, 1 - remaining / duration)),
		secondsLeft: Math.max(0, remaining),
	};
};

export const getStairPanel = (game: Game): Panel | undefined => {
	const { visitor } = game.run;
	if (!visitor || !hasUnlocked(game, "stair")) return undefined;

	const limit = getGiftLimit(game);
	const known = GIFTS.filter(({ make }) => hasUnlocked(game, `material:${make.material}`));
	const actions = known.map(({ id, name, leave }): Action => {
		const left = countGifts(visitor, id);
		const getBlockedReason = () => {
			if (visitor.remaining <= 0) return "They are already here";
			return left >= limit ? `They have ${limit === 1 ? `a ${name}` : `${limit} ${name}s`} now` : undefined;
		};
		return {
			id: `leave:${id}`,
			icon: leave.icon,
			title: leave.title,
			detail: `${leave.detail} Each visitor picks up ${limit === 1 ? `one ${name}` : `${limit} ${name}s`}.`,
			effect:
				getCloseness(game, visitor) < getClosenessLimit(game)
					? leave.effect
					: `${leave.effect}, though nobody can get past ${formatPercent(getClosenessLimit(game))} this year`,
			costs: [{ resourceId: id, amount: 1 }],
			owned: left,
			limit,
			measures:
				left >= limit
					? []
					: [
							...getClosenessMeasure(game),
							{
								label: "Rooms they can break",
								unit: "amount",
								getValue: (draft) => (draft.run.visitor ? countRoomsWrecked(draft, draft.run.visitor) : 0),
							},
							...(hasUnlocked(game, "suspicion") ? [SUSPICION] : []),
						],
			blockedReason: getBlockedReason(),
			perform: (draft) => {
				draft.run.visitor?.gifts.push(id);
				addSuspicion(draft, GIFT_SUSPICION);
				addToCount(draft.run.uses, `leave:${id}`);
				if (draft.run.uses[`leave:${id}`] === 1) addMessage(draft, leave.message);
			},
		};
	});

	return {
		id: "stair",
		title: "The Stair",
		place: "stair",
		visitor: getVisitorView(game),
		activity:
			visitor.remaining > 0
				? { kind: "climb", intensity: Math.min(1, Math.max(0, 1 - visitor.remaining / visitor.duration)) }
				: { kind: "fight", intensity: 1 },
		intro:
			known.length > 0
				? "A thousand steps and one more. Things you make in the Workshop can be left on the path, for the visitor to find."
				: "A thousand steps and one more. There is nothing to leave on the path yet.",
		actions,
	};
};
