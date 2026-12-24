import { type FamilyId, FAMILIES } from "#/content/families.ts";
import { type ResourceId, RESOURCE_IDS } from "#/content/resources.ts";

export const SAVE_VERSION = 4;
export const TICK_SECONDS = 0.2;

export type Visitor = {
	familyId: FamilyId;
	generation: number;
	// how many presents of the family's own kind they have found
	gifts: number;
	remaining: number;
	duration: number;
	// what the soldiers in the yard have left a monk, out of 100
	breath: number;
	// what they want, for a visitor who wrote first
	moodId: string | null;
};

// somebody who has written to ask if they may come
export type Letter = { familyId: FamilyId; moodId: string };

export type Moment =
	| { kind: "opening" | "arrival" | "reckoning" }
	| { kind: "aftermath" | "notice"; title: string; text: string }
	| { kind: "scene"; sceneId: string }
	| { kind: "unlock"; unlockId: string }
	| { kind: "yearLater"; text: string };

export type Message = { id: number; text: string; tone: "calm" | "warning" | "grave" };

// something under way, by the id of its road or recipe
export type Errand = { id: string; remaining: number; duration: number };

export type Run = {
	seconds: number;
	stock: Record<ResourceId, number>;
	// every ember that has come loose this run
	gathered: number;
	// the power those embers took with them
	lost: number;
	trained: number;
	// upgrades and lasting work from the workshop, by id
	levels: Record<string, number>;
	rooms: Record<string, number>;
	// seconds of leave left, by officer; 0 while present
	officers: Record<string, number>;
	// seconds until the captain has trained another soldier
	recruitWait: number;
	law: string | null;
	journeys: Errand[];
	crafts: Errand[];
	// errands whose switch the player has flipped, by action id
	repeats: Record<string, boolean>;
	// second of the run each errand or visit last started, and the last moment ended, by id
	starts: Record<string, number>;
	visitor: Visitor | null;
	// seconds until the next visitor sets out, while nobody is climbing
	visitorWait: number;
	// who has written since the last fight, while nobody is climbing
	letters: Letter[];
	// the soldiers have the day off
	isResting: boolean;
	// fights with each family this run
	met: Record<string, number>;
	fights: number;
	bruises: number;
	holes: number;
	bestCloseness: number;
	suspicion: number;
	// seconds until an action may be taken again, by action id
	rests: Record<string, number>;
	// times an action has been taken, by action id
	uses: Record<string, number>;
	// second of the run each part appeared, by unlock id
	unlocks: Record<string, number>;
};

// experience is what the family has learned, in points of closeness out of a hundred
// spared counts the times the family's current visitor has been shown how to beat him
export type FamilyRecord = { generation: number; experience: number; spared: number };

export type Legacy = {
	seconds: number;
	resets: number;
	lessons: number;
	levels: Record<string, number>;
	families: Record<FamilyId, FamilyRecord>;
	terror: string | null;
	// how near anyone has ever come to killing him, from 0 to 1
	closest: number;
	// what has come back to him, by unlock id
	memories: Record<string, number>;
	// scenes already played, and lines already told, by id
	scenes: Record<string, number>;
	// unlocks whose story has been told, by id
	announced: Record<string, number>;
};

export type Game = {
	version: number;
	random: number;
	// elapsed time too short to fill a tick
	pending: number;
	run: Run;
	legacy: Legacy;
	moments: Moment[];
	messages: Message[];
	nextMessageId: number;
	// time already credited since the player last did something
	awaySeconds: number;
};

export const createRun = (): Run => ({
	seconds: 0,
	stock: Object.fromEntries(RESOURCE_IDS.map((id) => [id, 0])) as Record<ResourceId, number>,
	gathered: 0,
	lost: 0,
	trained: 0,
	levels: {},
	rooms: {},
	officers: {},
	recruitWait: 0,
	law: null,
	journeys: [],
	crafts: [],
	repeats: {},
	starts: {},
	visitor: null,
	visitorWait: 0,
	letters: [],
	isResting: false,
	met: {},
	fights: 0,
	bruises: 0,
	holes: 0,
	bestCloseness: 0,
	suspicion: 0,
	rests: {},
	uses: {},
	unlocks: {},
});

export const createLegacy = (): Legacy => ({
	seconds: 0,
	resets: 0,
	lessons: 0,
	levels: {},
	families: Object.fromEntries(FAMILIES.map(({ id }) => [id, { generation: 0, experience: 0, spared: 0 }])) as Legacy["families"],
	terror: null,
	closest: 0,
	memories: {},
	scenes: {},
	announced: {},
});

// several times faster than structuredClone, and the state is plain JSON
const copyPlain = <Value>(value: Value): Value => {
	if (typeof value !== "object" || value === null) return value;
	if (Array.isArray(value)) return value.map(copyPlain) as Value;

	const copy: Record<string, unknown> = {};
	for (const key of Object.keys(value)) copy[key] = copyPlain((value as Record<string, unknown>)[key]);
	return copy as Value;
};

export const copyGame = (game: Game): Game => copyPlain(game);

// a copy to try something out on
export const copyForPreview = (game: Game): Game => copyPlain({ ...game, moments: [], messages: [] });
