import { type Ending, FIRST_FIGHT, QUICK_END, SCARED_OFF, SHOWN_HOW, STANCES, type StanceId } from "#/content/families.ts";
import { GIFTS } from "#/content/recipes.ts";
import { type MaterialId, RESOURCES } from "#/content/resources.ts";
import { type Room, ROOMS } from "#/content/rooms.ts";
import { type Action, getGains } from "#/engine/action.ts";
import {
	MOST_MARKS,
	addEmbers,
	addMaterial,
	addMessage,
	addSuspicion,
	addToCount,
	getLevelCost,
	getLimit,
	getMultiplier,
	getUntoldLine,
	hasUnlocked,
} from "#/engine/formulas.ts";
import { EACH_SIGH, EACH_SOLDIER, getMeasuresForEffects } from "#/engine/measures.ts";
import { drawRandom } from "#/engine/random.ts";
import { type Game, type Visitor, copyForPreview } from "#/engine/state.ts";
import {
	describeFight,
	describeReach,
	getBlow,
	getBreakableRooms,
	getCloseness,
	getFamily,
	getFight,
	getMood,
	getName,
	isBlowDoubled,
} from "#/engine/systems/fights.ts";
import { FULL_BREATH, awaitVisitor } from "#/engine/systems/letters.ts";
import { describeGain, describeSuspicion, formatNumber, formatPercent } from "#/engine/text.ts";

type Stance = (typeof STANCES)[number];

const MOST_EXPERIENCE = 40;
const REASSURANCE_KEPT = 0.75;
const LEAST_REASSURANCE = 0.05;
const LEAST_CALM_WORTH_TELLING = 0.005;
const ROOMS_BY_CLOSENESS = [0.2, 0.4, 0.6];

const getMarks = (visitor: Visitor) => getMood(visitor)?.marks ?? 1;

export const countRoomsWrecked = (game: Game, visitor: Visitor) => {
	if (getFamily(visitor.familyId).rule !== "swing") return 0;

	const closeness = getCloseness(game, visitor);
	const rooms = ROOMS_BY_CLOSENESS.filter((threshold) => closeness >= threshold - 1e-9).length * getMarks(visitor);
	return Math.min(getBreakableRooms(game).length, rooms);
};

// from the gate inwards, whole rooms before broken ones, and never quite the same way twice
const wreckRooms = (game: Game, count: number): Room[] => {
	const wrecked = getBreakableRooms(game)
		.map((room) => ({ room, score: (game.run.rooms[room.id] ?? 0) * 10 + ROOMS.indexOf(room) + drawRandom(game) * 3 }))
		.toSorted((first, second) => first.score - second.score)
		.slice(0, count)
		.map(({ room }) => room);
	for (const { id } of wrecked) addToCount(game.run.rooms, id);
	return wrecked;
};

// tells the damage in the numbers it changed, by comparing the castle before and after
const describeDamage = (before: Game, after: Game, wrecked: Room[]) =>
	wrecked.map((room) => {
		const only = { ...before, run: { ...before.run, rooms: { ...before.run.rooms, [room.id]: after.run.rooms[room.id]! } } };
		const gains = getGains(before, only, getMeasuresForEffects(before, room.effects));
		const damage = before.run.rooms[room.id] ? room.damage.replace("wrecked.", "wrecked even further.") : room.damage;
		return [damage, ...gains.map(describeGain)].join(" ");
	});

const leaveMarks = ({ run }: Game, visitor: Visitor, hits: number) => {
	const { rule } = getFamily(visitor.familyId);
	if (rule === "breath") run.bruises = Math.min(MOST_MARKS, run.bruises + hits * getMarks(visitor));
	if (rule === "arrows") run.holes = Math.min(MOST_MARKS, run.holes + hits * getMarks(visitor));
};

const getMarkMeasure = (visitor: Visitor) => (getFamily(visitor.familyId).rule === "breath" ? EACH_SOLDIER : EACH_SIGH);

type Result = { title: string; line?: string; results: string[] };

const tellEnding = (game: Game, id: string, { title, lines }: Ending) => {
	const line = getUntoldLine(game, id, lines);
	addToCount(game.legacy.scenes, id);
	return { title, line };
};

const takeTheirWorst = (game: Game, visitor: Visitor): Result => {
	const before = copyForPreview(game);
	const { closeness, hits } = getFight(game, visitor);
	const count = countRoomsWrecked(game, visitor);
	const blow = getBlow(game, visitor);
	leaveMarks(game, visitor, hits);
	const wrecked = wreckRooms(game, count);
	const { id, rule, endings } = getFamily(visitor.familyId);
	const ending = endings.findLast(({ from }) => closeness >= from)!;
	// compared before the embers are gone, because losing them may pass a milestone with a bonus of its own
	const marks = rule === "swing" ? [] : getGains(before, game, [getMarkMeasure(visitor)]).map(describeGain);
	if (blow > 0) addEmbers(game, blow, true);

	return {
		...tellEnding(game, `ending:${id}:${ending.from}`, ending),
		results: [...describeDamage(before, game, wrecked), ...marks, blow > 0 ? `${formatNumber(blow)} embers were knocked out of you.` : ""],
	};
};

const getLearned = (game: Game, visitor: Visitor, { learned }: Stance) =>
	Math.min(
		Math.max(0, MOST_EXPERIENCE - game.legacy.families[visitor.familyId].experience),
		learned * getMultiplier(game, "familyMemory") * (getMood(visitor)?.learned ?? 1),
	);

// a quick end reassures the court a little less each time
const getSuspicionChange = ({ run }: Game, visitor: Visitor, { id, suspicion, calm = 0 }: Stance) => {
	const mood = getMood(visitor);
	if (id !== "terrible") return mood?.suspicion?.[id] ?? suspicion;
	return (
		-calm * run.suspicion ** 2 * Math.max(LEAST_REASSURANCE, REASSURANCE_KEPT ** (run.uses["stance:terrible"] ?? 0)) * (mood?.calm ?? 1)
	);
};

const getPresent = (game: Game, visitor: Visitor): { material: MaterialId; amount: number } | undefined => {
	const share = getMood(visitor)?.brings;
	if (!share) return undefined;

	const { material } = GIFTS.find(({ familyId }) => familyId === visitor.familyId)!;
	return { material, amount: Math.floor(getLimit(game, material) * share) };
};

const unwrapPresent = (game: Game, visitor: Visitor) => {
	const present = getPresent(game, visitor);
	if (!present) return "";

	const { stock } = game.run;
	const before = stock[present.material];
	addMaterial(game, present.material, present.amount);
	const kept = stock[present.material] - before;
	const what = `They had brought you ${present.amount} ${RESOURCES[present.material].name.toLowerCase()}, wrapped in a cloth.`;
	if (kept === present.amount) return what;
	return `${what} ${kept === 0 ? "Your store is full, so you gave it back." : `You only had room for ${kept}.`}`;
};

// the material for a present that came too late goes back on the shelf
const returnUnfinishedPresents = (game: Game) => {
	const { run } = game;
	const unfinished = GIFTS.filter(({ id }) => run.crafts.some((craft) => craft.id === id));
	for (const { material, cost } of unfinished) addMaterial(game, material, getLevelCost(cost, run.visitor?.gifts ?? 0));
	run.crafts = run.crafts.filter((craft) => unfinished.every(({ id }) => id !== craft.id));
};

const SUMMARIES: Record<StanceId, string> = {
	terrible: "{name} came for you, and it was over quickly.",
	gentle: "{name} came for you, and got {closeness} of the way.",
	mercy: "{name} came for you, was shown how to beat you, and will be back.",
};

// whoever was sent away from an archer comes straight back
const endLeave = ({ run }: Game, { familyId }: Visitor) => {
	if (familyId === "sanni") for (const id of Object.keys(run.officers)) run.officers[id] = 0;
};

const fight = (game: Game, stance: Stance) => {
	const { run, legacy } = game;
	const { visitor } = run;
	if (!visitor) return;

	const name = getName(visitor);
	const { name: familyName } = getFamily(visitor.familyId);
	const record = legacy.families[visitor.familyId];
	const closeness = getCloseness(game, visitor);
	const change = getSuspicionChange(game, visitor, stance);
	const learned = getLearned(game, visitor, stance);
	const isScaredOff = getMood(visitor)?.calm !== undefined;
	const present = unwrapPresent(game, visitor);
	const answers: Record<StanceId, () => Result> = {
		terrible: () => ({
			...(isScaredOff ? tellEnding(game, "ending:scaredOff", SCARED_OFF) : tellEnding(game, "ending:quick", QUICK_END)),
			results: [],
		}),
		mercy: () => ({
			...tellEnding(game, "ending:shownHow", SHOWN_HOW),
			results: [`Every one of ${familyName} gets ${Math.round(learned)}% closer from now on.`],
		}),
		gentle: () => takeTheirWorst(game, visitor),
	};
	const { title, line = "", results } = answers[stance.id]();

	run.fights += 1;
	run.isResting = false;
	endLeave(game, visitor);
	addToCount(run.met, visitor.familyId);
	addToCount(run.uses, `stance:${stance.id}`);
	addToCount(legacy.scenes, `${record.spared > 0 ? "return" : "arrival"}:${visitor.familyId}`);
	if (stance.id === "gentle") {
		run.bestCloseness = Math.max(run.bestCloseness, closeness);
		legacy.closest = Math.max(legacy.closest, closeness);
	}
	record.experience += learned;
	if (stance.id === "mercy") {
		record.spared += 1;
	} else {
		record.generation += 1;
		record.spared = 0;
	}
	addSuspicion(game, change);

	returnUnfinishedPresents(game);

	game.moments = game.moments.filter(({ kind }) => kind !== "arrival");
	game.moments.push({
		kind: "aftermath",
		title,
		text: [line.replaceAll("{name}", name), ...results, present].filter(Boolean).join("\n\n"),
	});
	addMessage(game, SUMMARIES[stance.id].replace("{name}", name).replace("{closeness}", formatPercent(closeness)), "grave");
	run.visitor = null;
	awaitVisitor(game);
};

const describeWorst = (game: Game, visitor: Visitor) => {
	const { hits } = getFight(game, visitor);
	const blow = getBlow(game, visitor);
	const { rule } = getFamily(visitor.familyId);
	const knocked = blow > 0 ? ` ${formatNumber(blow)} embers are knocked out of you.` : "";
	if (rule === "swing") {
		const rooms = countRoomsWrecked(game, visitor);
		if (isBlowDoubled(game, visitor)) return `There is no room left to break, so all of it lands on you.${knocked}`;
		if (rooms === 0) return `They aren't strong enough to break a room.${knocked}`;
		return `They wreck ${rooms === 1 ? "a room, and that makes" : `${rooms} rooms, and each one makes`} something better for you from now on.${knocked}`;
	}
	if (blow === 0)
		return rule === "breath" ? "They have no breath left to hit you with. Nothing comes of it." : "No arrow hits you. Nothing comes of it.";

	const after = copyForPreview(game);
	leaveMarks(after, visitor, hits);
	const [mark] = getGains(game, after, [getMarkMeasure(visitor)]);
	const what = rule === "breath" ? `${hits} ${hits === 1 ? "round" : "rounds"} of bruises` : `${hits} ${hits === 1 ? "arrow" : "arrows"}`;
	return `${what}.${mark ? ` ${describeGain(mark)}` : ""}${knocked}`;
};

const describeShowing = (game: Game, visitor: Visitor, stance: Stance) => {
	const { name } = getFamily(visitor.familyId);
	const learned = getLearned(game, visitor, stance);
	// the next visit with nobody helping, after he has had the practice of this fight
	const unhelped = { ...visitor, gifts: 0, remaining: visitor.duration, breath: FULL_BREATH };
	const untaught = copyForPreview(game);
	untaught.run.isResting = false;
	endLeave(untaught, visitor);
	addToCount(untaught.run.met, visitor.familyId);
	const taught = copyForPreview(untaught);
	taught.legacy.families[visitor.familyId].experience += learned;
	const [before, after] = [getCloseness(untaught, unhelped), getCloseness(taught, unhelped)];
	const example =
		after > before
			? ` With no help from you, the next would get ${formatPercent(after)} of the way and not ${formatPercent(before)}.`
			: ` ${describeReach(game)}`;
	const withIshe = { ...game, run: { ...game.run, officers: { ...game.run.officers, ishe: 0 } } };
	const wouldDouble = (game.run.officers.ishe ?? 0) > 0 && getLearned(withIshe, visitor, stance) >= learned * 2;
	return `Every one of ${name} gets ${Math.round(learned)}% closer from now on, even if you have to start over.${example}${wouldDouble ? " It would be twice as much if Ishe weren't on leave." : ""} The same visitor comes back. No embers come out of you, and nothing is broken.`;
};

const describeReassurance = (game: Game, visitor: Visitor, stance: Stance) => {
	const change = getSuspicionChange(game, visitor, stance);
	if (-change >= LEAST_CALM_WORTH_TELLING)
		return `${describeSuspicion(game, change)} A worried court is calmed far more by it than a quiet one.`;

	const firstChange = getSuspicionChange({ ...game, run: { ...game.run, uses: {} } }, visitor, stance);
	return -firstChange < LEAST_CALM_WORTH_TELLING
		? "The court is too calm already for it to make a difference."
		: "The court has seen it too often by now for it to help much.";
};

const describeStance = (game: Game, visitor: Visitor, stance: Stance) => {
	const reaction =
		stance.id === "terrible"
			? describeReassurance(game, visitor, stance)
			: describeSuspicion(game, getSuspicionChange(game, visitor, stance));
	const suspicion = hasUnlocked(game, "suspicion") ? ` ${reaction}` : "";
	switch (stance.id) {
		case "terrible":
			return `${getMood(visitor)?.calm ? "You win, and they run home." : "You win, and they die."} No embers come out of you, and nothing is broken.${suspicion}`;
		case "gentle":
			return `${describeWorst(game, visitor)}${suspicion}`;
		case "mercy":
			return `${describeShowing(game, visitor, stance)}${suspicion}`;
	}
};

export const getArrivalChoices = (game: Game): Action[] => {
	const visitor = game.run.visitor!;
	// there is no point in showing a family what it already knows
	return STANCES.filter((stance) => stance.learned === 0 || getLearned(game, visitor, stance) > 0).map((stance) => ({
		id: `stance:${stance.id}`,
		icon: stance.icon,
		title: stance.title,
		detail: describeStance(game, visitor, stance),
		perform: (draft) => fight(draft, stance),
	}));
};

export const describeMood = (game: Game, visitor: Visitor) => {
	const mood = getMood(visitor);
	const present = getPresent(game, visitor);
	return mood?.rule.replace("{material}", present ? RESOURCES[present.material].name.toLowerCase() : "");
};

export const getArrivalText = (game: Game) => {
	const visitor = game.run.visitor!;
	const { id, name: familyName, arrivals, returns } = getFamily(visitor.familyId);
	const name = getName(visitor);
	const isBack = game.legacy.families[id].spared > 0;
	const line = isBack ? getUntoldLine(game, `return:${id}`, returns) : getUntoldLine(game, `arrival:${id}`, arrivals);
	const mood = describeMood(game, visitor);
	const isTaught = game.legacy.families[id].experience >= MOST_EXPERIENCE;
	const isFirst = game.run.fights === 0 && game.legacy.resets === 0;
	return {
		title: name,
		text: [
			line?.replaceAll("{name}", name),
			describeFight(game, visitor),
			mood && `${mood}.`,
			isTaught && `You have shown ${familyName} everything there is to show.`,
			isFirst && FIRST_FIGHT,
		]
			.filter(Boolean)
			.join("\n\n"),
	};
};
