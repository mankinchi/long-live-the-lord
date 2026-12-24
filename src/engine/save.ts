import { LAWS } from "#/content/court.ts";
import { FAMILIES } from "#/content/families.ts";
import { TERRORS } from "#/content/lessons.ts";
import { MOODS } from "#/content/moods.ts";
import { GIFTS, RECIPES } from "#/content/recipes.ts";
import { RESOURCE_IDS } from "#/content/resources.ts";
import { ROADS } from "#/content/roads.ts";
import { SCENES } from "#/content/scenes.ts";
import { UNLOCKS } from "#/content/unlocks.ts";
import type { Errand, Game, Letter, Moment, Visitor } from "#/engine/state.ts";
import { createLegacy, SAVE_VERSION, TICK_SECONDS } from "#/engine/state.ts";
import { upgradeToVersion4 } from "#/engine/upgrade-to-version-4.ts";

const FORMAT = "long-live-the-lord";

type Fields = Record<string, unknown>;
// returns the value, or throws when it can't be used; missing values arrive as undefined
type Read<Value> = (value: unknown, name: string) => Value;

const reportDamage = (name: string): never => {
	throw new Error(`This save is damaged (${name}), so it can't be loaded.`);
};

const isFields = (value: unknown): value is Fields => typeof value === "object" && value !== null && !Array.isArray(value);

const readFields: Read<Fields> = (value, name) => (isFields(value) ? value : reportDamage(name));

const readNumber: Read<number> = (value, name) => (typeof value === "number" && Number.isFinite(value) ? value : reportDamage(name));

const readCount: Read<number> = (value, name) => (readNumber(value, name) >= 0 ? (value as number) : reportDamage(name));

const readDuration: Read<number> = (value, name) => (readNumber(value, name) > 0 ? (value as number) : reportDamage(name));

const readText: Read<string> = (value, name) => (typeof value === "string" ? value : reportDamage(name));

const readSwitch: Read<boolean> = (value, name) => (typeof value === "boolean" ? value : reportDamage(name));

const readOneOf =
	<Value extends string>(options: readonly Value[]): Read<Value> =>
	(value, name) =>
		options.find((option) => option === value) ?? reportDamage(name);

const readList =
	<Value>(readItem: Read<Value>): Read<Value[]> =>
	(value, name) =>
		Array.isArray(value) ? value.map((item) => readItem(item, name)) : reportDamage(name);

const readRecord =
	<Value>(readEntry: Read<Value>): Read<Record<string, Value>> =>
	(value, name) =>
		Object.fromEntries(Object.entries(readFields(value, name)).map(([key, entry]) => [key, readEntry(entry, name)]));

// keeps the fields named here and drops any other
const readObject =
	<Value extends object>(readers: { [Key in keyof Value]: Read<Value[Key]> }): Read<Value> =>
	(value, name) => {
		const fields = readFields(value, name);
		return Object.fromEntries(Object.entries<Read<unknown>>(readers).map(([key, read]) => [key, read(fields[key], key)])) as Value;
	};

const withDefault =
	<Value>(read: Read<Value>, fallback: Value): Read<Value> =>
	(value, name) =>
		value === undefined ? fallback : read(value, name);

// content that has since been retired reads as nothing
const readKnownId =
	(ids: readonly string[]): Read<string | null> =>
	(value, name) =>
		value === null || !ids.includes(readText(value, name)) ? null : (value as string);

const readErrands =
	(ids: readonly string[]): Read<Errand[]> =>
	(value, name) =>
		readList(readObject<Errand>({ id: readText, remaining: readNumber, duration: readDuration }))(value, name).filter(({ id }) =>
			ids.includes(id),
		);

const FAMILY_IDS = FAMILIES.map(({ id }) => id);

const MOOD_IDS = MOODS.map(({ id }) => id);

const readVisitor: Read<Visitor | null> = (value, name) => {
	if (value === null) return null;

	const familyId = readKnownId(FAMILY_IDS)(readFields(value, name).familyId, name);
	return familyId === null
		? null
		: readObject<Visitor>({
				familyId: readOneOf(FAMILY_IDS),
				generation: readCount,
				gifts: readCount,
				remaining: readNumber,
				duration: readDuration,
				breath: readCount,
				moodId: withDefault(readKnownId(MOOD_IDS), null),
			})(value, name);
};

const readFamilies = readObject<Game["legacy"]["families"]>(
	Object.fromEntries(
		FAMILY_IDS.map((id) => [
			id,
			withDefault(readObject({ generation: readCount, experience: readCount, spared: readCount }), createLegacy().families[id]),
		]),
	) as { [Id in keyof Game["legacy"]["families"]]: Read<Game["legacy"]["families"][Id]> },
);

const readStock = readObject<Game["run"]["stock"]>(
	Object.fromEntries(RESOURCE_IDS.map((id) => [id, withDefault(readCount, 0)])) as {
		[Id in keyof Game["run"]["stock"]]: Read<number>;
	},
);

const readRun = readObject<Game["run"]>({
	seconds: readCount,
	stock: readStock,
	gathered: readCount,
	lost: readCount,
	trained: readCount,
	levels: readRecord(readCount),
	rooms: readRecord(readCount),
	officers: readRecord(readCount),
	recruitWait: readNumber,
	law: readKnownId(LAWS.map(({ id }) => id)),
	journeys: readErrands(ROADS.map(({ id }) => id)),
	crafts: readErrands([...RECIPES, ...GIFTS].map(({ id }) => id)),
	repeats: readRecord(readSwitch),
	starts: readRecord(readCount),
	visitor: readVisitor,
	visitorWait: readNumber,
	letters: withDefault(readList(readObject<Letter>({ familyId: readOneOf(FAMILY_IDS), moodId: readOneOf(MOOD_IDS) })), []),
	isResting: readSwitch,
	met: readRecord(readCount),
	fights: readCount,
	bruises: readCount,
	holes: readCount,
	bestCloseness: readCount,
	suspicion: readCount,
	rests: readRecord(readCount),
	uses: readRecord(readCount),
	unlocks: readRecord(readCount),
});

const readLegacy = readObject<Game["legacy"]>({
	seconds: readCount,
	resets: readCount,
	lessons: readCount,
	levels: readRecord(readCount),
	families: readFamilies,
	terror: readKnownId(TERRORS.map(({ id }) => id)),
	closest: withDefault(readCount, 0),
	memories: withDefault(readRecord(readCount), {}),
	scenes: readRecord(readCount),
	announced: readRecord(readCount),
});

const readMoment: Read<Moment | null> = (value, name) => {
	const { kind, title, text, sceneId, unlockId } = readFields(value, name);
	switch (kind) {
		case "opening":
		case "arrival":
		case "reckoning":
			return { kind };
		case "aftermath":
		case "notice":
			return { kind, title: readText(title, name), text: readText(text, name) };
		case "yearLater":
			return { kind, text: readText(text, name) };
		case "scene": {
			const id = readKnownId(SCENES.map((scene) => scene.id))(sceneId, name);
			return id === null ? null : { kind, sceneId: id };
		}
		case "unlock": {
			const id = readKnownId(UNLOCKS.filter(({ story }) => story).map((unlock) => unlock.id))(unlockId, name);
			return id === null ? null : { kind, unlockId: id };
		}
		default:
			return reportDamage(name);
	}
};

const readPending: Read<number> = (value, name) => (readCount(value, name) < TICK_SECONDS ? (value as number) : reportDamage(name));

const readGame = readObject<Omit<Game, "moments"> & { moments: (Moment | null)[] }>({
	version: readCount,
	random: readCount,
	pending: readPending,
	run: readRun,
	legacy: readLegacy,
	moments: readList(readMoment),
	messages: readList(readObject({ id: readCount, text: readText, tone: readOneOf(["calm", "warning", "grave"]) })),
	nextMessageId: readCount,
	awaySeconds: readCount,
});

const STRENGTH_ONCE_KEPT_PER_HEIR = 1.5;
const VERSION_3_STORIES = [
	"barracks",
	"sabotage",
	"roads",
	"workshop",
	"stair",
	"suspicion",
	"family:bell",
	"family:sanni",
	"monastery",
	"habits",
	"court",
	"material:moonwort",
	"appearances",
	"village",
	"material:paper",
	"laws",
	"border",
	"slip",
];
const VERSION_2_PARTY_SIZES: Record<string, number> = { quarry: 4, monastery: 6, village: 8, border: 10 };

// each entry turns a save of version index + 1 into the next version; add one whenever saved state changes shape
const UPGRADES: ((game: Fields) => Fields)[] = [
	(game) => {
		const run = readFields(game.run, "run");
		const legacy = readFields(game.legacy, "legacy");
		return {
			...game,
			awaySeconds: game.awaySeconds ?? 0,
			run: { ...run, peakShed: run.shed },
			legacy: { ...legacy, scenes: legacy.scenes ?? {}, announced: run.unlocks },
		};
	},
	// sabotage was called surrenders, soldiers sent out were gone for good, and gifts had one shared limit
	(game) => {
		const run = readFields(game.run, "run");
		const legacy = readFields(game.legacy, "legacy");
		const stock = readFields(run.stock, "stock") as Record<string, number>;
		const { surrenders, ...unlocks } = readFields(run.unlocks, "unlocks");
		const visitor = run.visitor as { familyId: string; gifts: string[] } | null;
		const journey = run.journey as { roadId: string } | null;
		const gifts = [...new Set(visitor?.gifts)];
		const spareGifts = visitor?.gifts.filter((gift, index, all) => all.indexOf(gift) !== index) ?? [];
		const party = VERSION_2_PARTY_SIZES[journey?.roadId ?? ""] ?? 0;
		const families = Object.entries(readFields(legacy.families, "families")).map(([id, value]) => {
			const { generation, experience } = value as { generation: number; experience: number };
			return [id, { generation, experience: experience + generation * STRENGTH_ONCE_KEPT_PER_HEIR, spared: 0 }] as const;
		});
		const known = {
			...unlocks,
			...(surrenders === undefined ? {} : { sabotage: surrenders }),
			...(visitor === null ? {} : { [`family:${visitor.familyId}`]: run.seconds }),
		};

		const told = [
			...Object.keys(known),
			...Object.keys(readFields(legacy.announced, "announced")),
			...((legacy.resets as number) > 0 ? VERSION_3_STORIES : []),
		];
		const met = families.filter(([, { generation }]) => generation > 0).map(([id]) => `family:${id}`);

		return {
			...game,
			run: {
				...run,
				unlocks: known,
				visitor: visitor && { ...visitor, gifts },
				stock: {
					...stock,
					soldiers: (stock.soldiers ?? 0) + party,
					...Object.fromEntries(gifts.map((gift) => [gift, (stock[gift] ?? 0) + spareGifts.filter((spare) => spare === gift).length])),
				},
			},
			legacy: {
				...legacy,
				families: Object.fromEntries(families),
				announced: Object.fromEntries([...told, ...met].map((id) => [id, 1])),
			},
		};
	},
	upgradeToVersion4,
];

const upgradeSave = (saved: Fields, version: number) => {
	try {
		return UPGRADES.slice(version - 1).reduce((game, upgrade) => upgrade(game), saved);
	} catch (error) {
		if (error instanceof TypeError) return reportDamage("an older part of it");
		throw error;
	}
};

export const serializeGame = (game: Game) => JSON.stringify({ format: FORMAT, game });

const parseSave = (text: string): Fields => {
	let save: unknown;
	try {
		save = JSON.parse(text);
	} catch {
		throw new Error("This save can't be read. Part of it may be missing.");
	}
	if (!isFields(save) || save.format !== FORMAT) throw new Error("This isn't a save from this game.");
	return readFields(save.game, "everything");
};

// an arrival needs a visitor at the door, and a visitor at the door needs an arrival
const matchArrival = (moments: Moment[], visitor: Visitor | null): Moment[] => {
	const others = moments.filter(({ kind }) => kind !== "arrival");
	return visitor && visitor.remaining <= 0 ? [...others, { kind: "arrival" }] : others;
};

export const restoreGame = (text: string): Game => {
	const saved = parseSave(text);
	const version = readDuration(saved.version, "version");
	if (version > SAVE_VERSION) throw new Error("This save comes from a newer version of the game.");

	const current = upgradeSave(saved, version);
	const game = readGame({ ...current, version: SAVE_VERSION }, "everything");
	return {
		...game,
		moments: matchArrival(
			game.moments.filter((moment) => moment !== null),
			game.run.visitor,
		),
	};
};
