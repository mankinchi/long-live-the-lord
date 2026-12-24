import { type FamilyId, FAMILIES } from "#/content/families.ts";
import type { ResourceId } from "#/content/resources.ts";
import { RESOURCE_IDS } from "#/content/resources.ts";

export const SAVE_VERSION = 3;
export const TICK_SECONDS = 0.2;

export type Visitor = { familyId: FamilyId; generation: number; gifts: string[]; remaining: number; duration: number };

export type Moment =
	| { kind: "opening" | "arrival" | "reckoning" }
	| { kind: "aftermath"; title: string; text: string }
	| { kind: "scene"; sceneId: string }
	| { kind: "unlock"; unlockId: string }
	| { kind: "yearLater"; text: string };

export type Message = { id: number; text: string; tone: "calm" | "warning" | "grave" };

export type Run = {
	seconds: number;
	stock: Record<ResourceId, number>;
	// every ember worked loose this run, spent or not
	gathered: number;
	// embers that have left him, spent or not; appearances take some back
	shed: number;
	// the most shed at once this run
	peakShed: number;
	trained: number;
	// sabotage, brazier and habits, by id
	levels: Record<string, number>;
	rooms: Record<string, number>;
	officers: Record<string, "present" | "away">;
	law: string | null;
	journey: { roadId: string; remaining: number; duration: number } | null;
	lastRoadId: string | null;
	craft: { giftId: string; remaining: number; duration: number } | null;
	visitor: Visitor | null;
	fights: number;
	bestCloseness: number;
	suspicion: number;
	// seconds until an action may be taken again, by action id
	rests: Record<string, number>;
	// times an action has been taken, by action id
	uses: Record<string, number>;
	// second of the run each part appeared, by unlock id
	unlocks: Record<string, number>;
	// embers Ruda has put aside for the next soldier
	purse: number;
};

// spared counts the times the family's current visitor has been sent home alive
export type FamilyRecord = { generation: number; experience: number; spared: number };

export type Legacy = {
	seconds: number;
	resets: number;
	lessons: number;
	levels: Record<string, number>;
	families: Record<FamilyId, FamilyRecord>;
	terror: string | null;
	// scenes already played, by id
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
	// when the latest moments opened, in legacy seconds
	momentTimes: number[];
	// time already credited since the player last did something
	awaySeconds: number;
};

export const createRun = (): Run => ({
	seconds: 0,
	stock: Object.fromEntries(RESOURCE_IDS.map((id) => [id, 0])) as Record<ResourceId, number>,
	gathered: 0,
	shed: 0,
	peakShed: 0,
	trained: 0,
	levels: {},
	rooms: {},
	officers: {},
	law: null,
	journey: null,
	lastRoadId: null,
	craft: null,
	visitor: null,
	fights: 0,
	bestCloseness: 0,
	suspicion: 0,
	rests: {},
	uses: {},
	unlocks: {},
	purse: 0,
});

export const createLegacy = (): Legacy => ({
	seconds: 0,
	resets: 0,
	lessons: 0,
	levels: {},
	families: Object.fromEntries(FAMILIES.map(({ id }) => [id, { generation: 0, experience: 0, spared: 0 }])) as Legacy["families"],
	terror: null,
	scenes: {},
	announced: {},
});
