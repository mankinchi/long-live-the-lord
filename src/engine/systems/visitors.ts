import { LAWS } from "#/content/court.ts";
import { AFTERMATHS, type Family, type FamilyId, FAMILIES, STANCES } from "#/content/families.ts";
import { type GiftId, GIFTS } from "#/content/gifts.ts";
import { MAX_ROOM_DAMAGE, type Room, ROOMS } from "#/content/rooms.ts";
import type { Action, Panel } from "#/engine/action.ts";
import { addMessage, addSuspicion, getEmberIncome, getMultiplier, getWeakness, hasUnlocked, shedPower } from "#/engine/formulas.ts";
import { drawRandom } from "#/engine/random.ts";
import type { Game, Visitor } from "#/engine/state.ts";

const FIRST_VISIT_SECONDS = 240;
const VISIT_SECONDS = 330;
const BASE_GUARD = 165;
const GUARD_LOST_TO_WEAKNESS = 1.25;
const GUARD_KEPT_PER_HABIT = 0.94;
const BASE_STRENGTH = 13;
const STRENGTH_PER_GENERATION = 1.5;
const GIFT_STRENGTH = 4;
const GIFT_LIMIT = 3;
const GIFT_SUSPICION = 0.012;
const FIRST_RUN_CLOSENESS = 0.75;
const CLOSENESS_PER_RESET = 0.04;
const MAX_CLOSENESS = 0.95;
const BLOW_SECONDS = 150;
const ROOMS_BY_CLOSENESS = [0.1, 0.25, 0.42, 0.6];

const getFamily = (familyId: FamilyId) => FAMILIES.find(({ id }) => id === familyId)!;

const getGiftLimit = ({ run }: Game) => GIFT_LIMIT + (LAWS.find(({ id }) => id === run.law)?.extraGifts ?? 0);

// the first three visits introduce the families in order
const chooseFamily = (game: Game): Family => {
	const introduced = game.run.fights;
	if (game.legacy.resets === 0 && introduced < FAMILIES.length) return FAMILIES[introduced]!;

	const others = FAMILIES.filter(({ id }) => id !== game.run.visitor?.familyId);
	return others[Math.floor(drawRandom(game) * others.length)]!;
};

export const inviteVisitor = (game: Game) => {
	const family = chooseFamily(game);
	const duration = (game.run.fights === 0 ? FIRST_VISIT_SECONDS : VISIT_SECONDS) * getMultiplier(game, "visitorTime");
	const { generation } = game.legacy.families[family.id];
	game.run.visitor = { familyId: family.id, generation, gifts: [], remaining: duration, duration };
	if (generation === 0) addMessage(game, family.first, "warning");
};

export const advanceVisitor = (game: Game, seconds: number) => {
	const { visitor } = game.run;
	if (!visitor || visitor.remaining <= 0) return;

	visitor.remaining -= seconds;
	if (visitor.remaining <= 0) game.moments.push({ kind: "arrival" });
};

export const getCloseness = (game: Game, visitor: Visitor, stanceCloseness: number) => {
	const family = getFamily(visitor.familyId);
	const { experience } = game.legacy.families[family.id];
	const giftStrength = visitor.gifts.reduce((total, gift) => total + GIFT_STRENGTH * (gift === family.favourite ? 2 : 1), 0);
	const strength = BASE_STRENGTH + visitor.generation * STRENGTH_PER_GENERATION + experience + giftStrength;
	const guard =
		BASE_GUARD * 10 ** (-getWeakness(game) * GUARD_LOST_TO_WEAKNESS) * GUARD_KEPT_PER_HABIT ** (game.run.levels[family.tests] ?? 0);

	const limit = Math.min(MAX_CLOSENESS, FIRST_RUN_CLOSENESS + game.legacy.resets * CLOSENESS_PER_RESET);

	return Math.min(limit, (strength / guard) * stanceCloseness);
};

const wreckRooms = (game: Game, count: number): Room[] => {
	const wrecked: Room[] = [];
	for (let step = 0; step < count; step++) {
		const depth = [0, 1, 1, 2][step]!;
		const candidates = ROOMS.filter((room) => (game.run.rooms[room.id] ?? 0) < MAX_ROOM_DAMAGE && !wrecked.includes(room));
		if (candidates.length === 0) break;

		const getScore = (room: Room) => Math.abs(room.depth - depth) * 4 + (game.run.rooms[room.id] ?? 0) * 2 + drawRandom(game);
		const scored = candidates.map((room) => ({ room, score: getScore(room) })).toSorted((first, second) => first.score - second.score);
		const { room } = scored[0]!;
		wrecked.push(room);
		game.run.rooms[room.id] = (game.run.rooms[room.id] ?? 0) + 1;
	}
	return wrecked;
};

const fight = (game: Game, stance: (typeof STANCES)[number]) => {
	const { run, legacy } = game;
	const { visitor } = run;
	if (!visitor) return;

	const family = getFamily(visitor.familyId);
	const name = family.getVisitorName(visitor.generation);
	const closeness = getCloseness(game, visitor, stance.closeness);
	const wrecked = wreckRooms(game, ROOMS_BY_CLOSENESS.filter((threshold) => closeness >= threshold).length);
	const aftermath = AFTERMATHS.findLast(({ from }) => closeness >= from)!;
	const damage = wrecked.map(({ name: room, effect, damage: text }) => `${room}: ${text} From now on ${effect}.`);

	run.fights += 1;
	run.bestCloseness = Math.max(run.bestCloseness, closeness);
	legacy.families[family.id].generation += 1;
	legacy.families[family.id].experience += closeness * 3;
	addSuspicion(game, stance.suspicion);
	shedPower(game, Math.max(20, getEmberIncome(game) * BLOW_SECONDS) * closeness);

	game.moments = game.moments.filter(({ kind }) => kind !== "arrival");
	game.moments.push({
		kind: "aftermath",
		title: aftermath.title,
		text: [aftermath.text.replaceAll("{name}", name), ...damage].join("\n\n"),
	});
	addMessage(
		game,
		`${name} came for you. ${wrecked.length > 0 ? `Wrecked: ${wrecked.map((room) => room.name.toLowerCase()).join(", ")}.` : "Nothing was broken but the obvious."}`,
		"grave",
	);
	inviteVisitor(game);
};

export const getArrivalChoices = (game: Game): Action[] =>
	STANCES.filter(({ fromFight }) => game.legacy.resets > 0 || game.run.fights >= fromFight).map((stance) => ({
		id: `stance:${stance.id}`,
		icon: stance.icon,
		title: stance.title,
		detail: stance.detail,
		perform: (draft) => fight(draft, stance),
	}));

export const getArrivalText = ({ run }: Game) => {
	const { familyId, generation } = run.visitor!;
	const { getVisitorName, arrival } = getFamily(familyId);
	return {
		title: getVisitorName(generation),
		text: `${getVisitorName(generation)} ${arrival}\n\nThe court has gathered to watch you win.`,
	};
};

export const getVisitorView = ({ run }: Game) => {
	if (!run.visitor) return undefined;

	const { familyId, generation, remaining, duration } = run.visitor;
	const { getVisitorName, approach, advice } = getFamily(familyId);
	return {
		name: getVisitorName(generation),
		detail: run.officers.ishe === "present" ? `${approach} ${advice}` : approach,
		progress: Math.min(1, 1 - remaining / duration),
		secondsLeft: Math.max(0, remaining),
	};
};

export const getStairPanel = (game: Game): Panel | undefined => {
	const { visitor, stock } = game.run;
	if (!visitor || !hasUnlocked(game, "stair")) return undefined;

	const limit = getGiftLimit(game);
	const actions = GIFTS.filter(({ id }) => stock[id] > 0 || game.run.uses[`make:${id}`]).map(({ id, leave }): Action => ({
		id: `leave:${id}`,
		icon: leave.icon,
		title: leave.title,
		detail: leave.detail,
		effect: hasUnlocked(game, "suspicion")
			? `Helps the visitor. Raises suspicion by ${(GIFT_SUSPICION * 100).toFixed(1)}%`
			: "Helps the visitor",
		costs: [{ resourceId: id satisfies GiftId, amount: 1 }],
		blockedReason:
			visitor.gifts.length >= limit ? "One more would look like a shop" : visitor.remaining <= 0 ? "They are already here" : undefined,
		perform: (draft) => {
			draft.run.visitor?.gifts.push(id);
			addSuspicion(draft, GIFT_SUSPICION);
			if (draft.run.visitor?.gifts.length === 1) addMessage(draft, leave.message);
		},
	}));

	return {
		id: "stair",
		title: "The Stair",
		place: "stair",
		activity:
			visitor.remaining > 0
				? { kind: "climb", intensity: Math.min(1, Math.max(0, 1 - visitor.remaining / visitor.duration)) }
				: { kind: "fight", intensity: 1 },
		intro: `A thousand steps and one more. Gifts left for this visitor: ${visitor.gifts.length} of ${limit}.`,
		actions,
	};
};
