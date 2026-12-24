import { type FamilyId, type FightRule, FAMILIES } from "#/content/families.ts";
import { OFFICERS } from "#/content/court.ts";
import { MOODS } from "#/content/moods.ts";
import { MOST_REACH, NOTHING_LEFT, REACH_PER_MILESTONE } from "#/content/power.ts";
import { MAX_ROOM_DAMAGE, ROOMS } from "#/content/rooms.ts";
import type { Measure } from "#/engine/action.ts";
import {
	ARM_PER_FIGHT,
	getArrowsCaught,
	getEmbersForSeconds,
	getPower,
	getReach,
	getRoundForce,
	getSwordArm,
	getSwordFold,
	hasUnlocked,
} from "#/engine/formulas.ts";
import type { Game, Visitor } from "#/engine/state.ts";
import { formatPercent } from "#/engine/text.ts";

const SWORD = 6;
const BREATH_LOST_TO_SOLDIERS = 80;
const BREATH_PER_TONIC = 12;
const BREATH_PER_ROUND = 10;
const ARROWS = 12;
const ARROWS_LOST_WITHOUT_MAP = 6;
const ARROWS_SAVED_PER_FLOOR = 2;
const ARROWS_BLOCKED_PER_OFFICER = 2;
// what getting all the way would knock out of him; half the way knocks out a quarter of it
const FIGHT_SECONDS = 110;
const LEAST_BLOW = 25;
const BLOW_WITHOUT_ROOMS = 2;

export const getFamily = (familyId: FamilyId) => FAMILIES.find(({ id }) => id === familyId)!;

export const getName = ({ familyId, generation }: Pick<Visitor, "familyId" | "generation">) =>
	getFamily(familyId).getVisitorName(generation);

export const getMood = ({ moodId }: Pick<Visitor, "moodId">) => MOODS.find(({ id }) => id === moodId);

export type Fight = {
	closeness: number;
	// the rounds or arrows that reach him, for the families that fight with them
	hits: number;
	// the rule of the fight, in its own numbers
	account: string;
};

export const getBreathLost = ({ duration }: Visitor, seconds: number) => (seconds * BREATH_LOST_TO_SOLDIERS) / duration;

const getSwing = (game: Game, { gifts }: Visitor): Fight => {
	const sword = Math.round(SWORD + gifts * getSwordFold(game));
	const arm = getSwordArm(game);
	return {
		closeness: sword / arm,
		hits: 1,
		account: `The Varo get one good swing, their sword against your arm. Their sword is ${sword}. Your arm is ${arm}, and every Varo you fight makes your arm ${ARM_PER_FIGHT} stronger.`,
	};
};

// counts the climb that is left, as things are
const getRounds = (game: Game, visitor: Visitor): Fight => {
	const left = Math.max(0, visitor.remaining);
	const lost = game.run.isResting ? 0 : getBreathLost(visitor, left);
	const breath = Math.max(0, visitor.breath - lost) + visitor.gifts * BREATH_PER_TONIC;
	const hits = Math.floor(breath / BREATH_PER_ROUND + 1e-6);
	const force = getRoundForce(game);
	const soldiers = game.run.isResting ? "The soldiers have the day off." : "The soldiers will stop them all the way up.";
	return {
		closeness: hits * force,
		hits,
		account: `The Bell hit you for as long as they can breathe. ${left > 0 ? `${soldiers} They'll reach your door with` : "They have"} ${Math.floor(breath + 1e-6)} breath, enough for ${hits} ${hits === 1 ? "round" : "rounds"}. Each round gets them ${formatPercent(force)} closer, a little less after every monk you fight.`,
	};
};

// counts those whose leave is over by the time the visitor is at the door
export const listOfficersAtArrival = ({ run }: Game, { remaining }: Visitor) =>
	OFFICERS.filter(({ id }) => run.officers[id] !== undefined && run.officers[id] <= Math.max(0, remaining));

const getArrows = (game: Game, visitor: Visitor): Fight => {
	const { gifts } = visitor;
	const officers = listOfficersAtArrival(game, visitor);
	const returning = officers.filter(({ id }) => game.run.officers[id]! > 0);
	const lost = Math.max(0, ARROWS_LOST_WITHOUT_MAP - gifts * ARROWS_SAVED_PER_FLOOR);
	const caught = Math.min(ARROWS - lost, getArrowsCaught(game));
	const blocked = Math.min(ARROWS - lost - caught, officers.length * ARROWS_BLOCKED_PER_OFFICER);
	const hits = ARROWS - lost - caught - blocked;
	return {
		closeness: hits / ARROWS,
		hits,
		account: [
			`The Sanni shoot ${ARROWS} arrows.`,
			lost > 0 && `${lost} hit the wrong window.`,
			`You catch ${caught}, out of habit, and one more after every archer you fight.`,
			blocked > 0 && `Your officers jump in front of ${blocked}.`,
			blocked > 0 &&
				returning.length > 0 &&
				`${returning.map(({ name }) => name).join(" and ")} will be back from leave before the archer is at your door.`,
			`${hits === 0 ? "None" : hits} of them would hit you.`,
		]
			.filter(Boolean)
			.join(" "),
	};
};

const RULES: Record<FightRule, (game: Game, visitor: Visitor) => Fight> = { swing: getSwing, breath: getRounds, arrows: getArrows };

const getUnlimitedFight = (game: Game, visitor: Visitor): Fight => {
	const { rule, id } = getFamily(visitor.familyId);
	const { hits, closeness, account } = RULES[rule](game, visitor);
	const learned = game.legacy.families[id].experience / 100;
	// a family that has been shown how always gets something past him
	return { hits: Math.max(hits, learned > 0 ? 1 : 0), closeness: closeness + learned, account };
};

// how it would go if nothing changed before the visitor is at the door
export const getFight = (game: Game, visitor: Visitor): Fight => {
	const fight = getUnlimitedFight(game, visitor);
	return { ...fight, closeness: Math.min(getReach(game), fight.closeness) };
};

// how near a visitor will get to killing him, where 1 would do it
export const getCloseness = (game: Game, visitor: Visitor) => getFight(game, visitor).closeness;

// the reason nobody can get further, for whoever could if his power let them
export const describeReach = (game: Game) => {
	if (getPower(game) === 0) return NOTHING_LEFT;
	return getReach(game) < MOST_REACH
		? `Nobody can get past ${formatPercent(getReach(game))} until you've lost more power. The next milestone lets them get to ${formatPercent(getReach(game) + REACH_PER_MILESTONE)}.`
		: `Nobody can get past ${formatPercent(MOST_REACH)} while you have any power left at all.`;
};

export const isHeldBackByPower = (game: Game, visitor: Visitor) => getUnlimitedFight(game, visitor).closeness >= getReach(game) - 1e-9;

export const describeFight = (game: Game, visitor: Visitor) => {
	const { id, name } = getFamily(visitor.familyId);
	const { experience } = game.legacy.families[id];
	const { account, closeness: wanted } = getUnlimitedFight(game, visitor);
	const reach = getReach(game);
	const outcome = `${visitor.remaining > 0 ? "They'll get" : "They can get"} ${formatPercent(Math.min(reach, wanted))} of the way to killing you.`;
	return [
		account,
		experience > 0 && `What you've shown ${name} adds ${Math.round(experience)}%.`,
		outcome,
		wanted >= reach - 1e-9 && describeReach(game),
	]
		.filter(Boolean)
		.join(" ");
};

export const getBreakableRooms = (game: Game) =>
	ROOMS.filter(({ id, needs }) => (needs === undefined || hasUnlocked(game, needs)) && (game.run.rooms[id] ?? 0) < MAX_ROOM_DAMAGE);

export const isBlowDoubled = (game: Game, { familyId }: Visitor) =>
	getFamily(familyId).rule === "swing" && getBreakableRooms(game).length === 0;

export const getBlow = (game: Game, visitor: Visitor) => {
	const { closeness } = getFight(game, visitor);
	if (closeness === 0) return 0;

	const blow = getEmbersForSeconds(game, FIGHT_SECONDS * closeness ** 2 * (getMood(visitor)?.embers ?? 1), LEAST_BLOW);
	return blow * (isBlowDoubled(game, visitor) ? BLOW_WITHOUT_ROOMS : 1);
};

// what helping the visitor on the stair is good for
export const getHelpMeasures = ({ run }: Game, familyId?: FamilyId): Measure[] =>
	run.visitor && (familyId === undefined || run.visitor.familyId === familyId)
		? [
				{
					label: `How close ${getName(run.visitor)} will get`,
					unit: "percent",
					getValue: (game) => (game.run.visitor ? getCloseness(game, game.run.visitor) * 100 : 0),
				},
				{
					label: "Embers they will knock out of you",
					unit: "amount",
					getValue: (game) => (game.run.visitor ? getBlow(game, game.run.visitor) : 0),
				},
			]
		: [];
