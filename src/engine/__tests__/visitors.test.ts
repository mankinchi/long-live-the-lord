import { describe, expect, it } from "vitest";
import { GIFTS } from "#/content/recipes.ts";
import { advanceGame, getGameView, performAction } from "#/engine/game.ts";
import type { Game, Letter, Visitor } from "#/engine/state.ts";
import { inviteVisitor, writeLetters } from "#/engine/systems/letters.ts";
import { buildGame } from "./buildGame.ts";

const VISITOR: Visitor = { familyId: "varo", generation: 0, gifts: 0, remaining: 100, duration: 200, breath: 100, moodId: null };
const ARRIVED: Visitor = { ...VISITOR, remaining: 0 };
const BELL: Visitor = { ...VISITOR, familyId: "bell" };
const KNOWN = { stair: 0, barracks: 0, workshop: 0, "material:iron": 0 };
const LETTERS: Letter[] = [
	{ familyId: "sanni", moodId: "guest" },
	{ familyId: "varo", moodId: "hurried" },
	{ familyId: "bell", moodId: "student" },
];

const getStair = (game: Game) => getGameView(game).panels.find(({ id }) => id === "stair")!;

const getAction = (game: Game, actionId: string) => getStair(game).actions.find(({ id }) => id === actionId);

const listMoods = (unlocks: Record<string, number>) =>
	Array.from({ length: 30 }, (_, random) => {
		const game = buildGame({ random, run: { unlocks }, legacy: { scenes: { letters: 1 } } });
		writeLetters(game);
		return game.run.letters.map(({ moodId }) => moodId);
	}).flat();

const getWarning = (remaining: number) => {
	const run = { unlocks: { ...KNOWN, horn: 0 }, visitor: VISITOR, crafts: [{ id: "blade", remaining, duration: 20 }] };
	return getAction(buildGame({ run }), "hurry")!.effect;
};

const readLetter = (told: number) =>
	getAction(
		buildGame({ run: { unlocks: KNOWN, letters: LETTERS, visitorWait: 30 }, legacy: { scenes: { "letter:guest": told } } }),
		"letter:0",
	)!;

const describeRest = (unlocks: Record<string, number>) =>
	getGameView(buildGame({ run: { unlocks: { ...KNOWN, "family:bell": 0, ...unlocks }, visitor: BELL } }))
		.panels.flatMap(({ actions }) => actions)
		.find(({ id }) => id === "rest")!.effect;

describe("advanceGame", () => {
	it("costs a monk 80 breath, and no more, over a whole climb while the soldiers work", () => {
		expect.hasAssertions();

		const visitor = { ...BELL, remaining: 126.1, duration: 126.1 };
		const { run, moments } = advanceGame(buildGame({ run: { unlocks: KNOWN, visitor } }), 200);

		expect(moments).toStrictEqual([{ kind: "arrival" }]);
		expect(run.visitor!.remaining).toBe(0);
		expect(run.visitor!.breath).toBeCloseTo(20, 6);
	});

	it("brings a visitor to the door after exactly the time the climb takes", () => {
		expect.hasAssertions();

		const climbs = [30, 60, 90, 117, 150, 180].map((duration) => ({
			duration,
			seconds: advanceGame(buildGame({ run: { unlocks: KNOWN, visitor: { ...VISITOR, remaining: duration, duration } } }), 200).run.seconds,
		}));

		expect(climbs.filter(({ duration, seconds }) => Math.abs(seconds - duration) > 0.01)).toStrictEqual([]);
	});

	it("costs a monk no breath while the soldiers have the day off", () => {
		expect.hasAssertions();

		expect(advanceGame(buildGame({ run: { unlocks: KNOWN, visitor: BELL, isResting: true } }), 25).run.visitor!.breath).toBe(100);
	});

	it("gets a monk to the door with the breath the stair said they would have", () => {
		expect.hasAssertions();

		const game = buildGame({ run: { lost: 1e10, unlocks: KNOWN, visitor: { ...BELL, breath: 77, gifts: 1 } } });

		expect(getStair(advanceGame(game, 200)).visitor!.closeness).toBeCloseTo(getStair(game).visitor!.closeness);
	});

	it("gives a finished present to the visitor it was made for", () => {
		expect.hasAssertions();

		const crafts = [{ id: "blade", remaining: 0.1, duration: 14 }];

		expect(advanceGame(buildGame({ run: { unlocks: KNOWN, visitor: VISITOR, crafts } }), 0.3).run.visitor!.gifts).toBe(1);
	});

	it("gives a finished sword to nobody once a monk is on the stair", () => {
		expect.hasAssertions();

		const crafts = [{ id: "blade", remaining: 0.1, duration: 14 }];

		expect(advanceGame(buildGame({ run: { unlocks: KNOWN, visitor: BELL, crafts } }), 0.3).run.visitor!.gifts).toBe(0);
	});

	it("sends the next family out 25 seconds after a fight", () => {
		expect.hasAssertions();

		const fought = performAction(
			buildGame({ run: { unlocks: KNOWN, visitor: ARRIVED }, moments: [{ kind: "arrival" }] }),
			"stance:terrible",
		);
		const game = performAction(fought, "moment:rise");

		expect(advanceGame(game, 24).run.visitor).toBeNull();
		expect(advanceGame(game, 26).run.visitor?.familyId).toBe("bell");
	});

	it("sends one of each family out before any comes again", () => {
		expect.hasAssertions();

		const uses = { "visit:varo": 2, "visit:bell": 1, "visit:sanni": 2 };
		const families = Array.from(
			{ length: 10 },
			(_, random) => advanceGame({ ...buildGame({ run: { unlocks: KNOWN, fights: 5, uses } }), random }, 0.3).run.visitor!.familyId,
		);

		expect(new Set(families)).toStrictEqual(new Set(["bell"]));
	});

	it("doesn't send the same family twice in a row while another has come as often", () => {
		expect.hasAssertions();

		const run = {
			unlocks: KNOWN,
			fights: 3,
			uses: { "visit:varo": 1, "visit:bell": 1, "visit:sanni": 1 },
			starts: { "visit:varo": 1, "visit:bell": 200, "visit:sanni": 400 },
		};
		const families = Array.from({ length: 20 }, (_, random) => advanceGame({ ...buildGame({ run }), random }, 0.3).run.visitor!.familyId);

		expect(new Set(families)).toStrictEqual(new Set(["varo", "bell"]));
	});

	it("sends out the writer on top of the pile when he answers nobody", () => {
		expect.hasAssertions();

		const game = advanceGame(
			buildGame({ run: { unlocks: KNOWN, fights: 5, letters: LETTERS, visitorWait: 1 }, legacy: { scenes: { goose: 1, hill: 1 } } }),
			1.5,
		);

		expect(game.run).toMatchObject({ visitor: { familyId: "sanni", moodId: "guest" }, letters: [] });
	});
});

describe("inviteVisitor", () => {
	it("leaves a visitor who is already climbing where they are", () => {
		expect.hasAssertions();

		const game = buildGame({ run: { unlocks: KNOWN, visitor: { ...VISITOR, gifts: 2 } } });
		inviteVisitor(game, LETTERS[0]);

		expect(game.run.visitor).toStrictEqual({ ...VISITOR, gifts: 2 });
	});
});

describe("writeLetters", () => {
	it("offers no guest with a material he hasn't met", () => {
		expect.hasAssertions();

		expect(listMoods({ "material:iron": 0, "material:paper": 0 })).not.toContain("guest");
		expect(listMoods({ "material:iron": 0, "material:paper": 0, "material:moonwort": 0 })).toContain("guest");
	});

	it("writes one letter from each family, each after something different", () => {
		expect.hasAssertions();

		const piles = Array.from({ length: 30 }, (_, random) => {
			const game = buildGame({ random });
			writeLetters(game);
			return game.run.letters;
		});

		expect(piles.filter((letters) => new Set(letters.map(({ familyId }) => familyId)).size !== 3)).toStrictEqual([]);
		expect(piles.filter((letters) => new Set(letters.map(({ moodId }) => moodId)).size !== 3)).toStrictEqual([]);
	});
});

describe("performAction", () => {
	it("invites the writer he answers, for 8 paper", () => {
		expect.hasAssertions();

		const game = buildGame({ run: { unlocks: KNOWN, fights: 5, letters: LETTERS, visitorWait: 30, stock: { paper: 9 } } });

		expect(performAction(game, "letter:2").run).toMatchObject({
			visitor: { familyId: "bell", moodId: "student" },
			letters: [],
			stock: { paper: 1 },
		});
	});

	it("sends a writer who is in a hurry up in half the time", () => {
		expect.hasAssertions();

		const run = { unlocks: KNOWN, fights: 5, letters: LETTERS, visitorWait: 30, stock: { paper: 16 } };

		expect(performAction(buildGame({ run }), "letter:1").run.visitor!.duration).toBe(90);
	});

	it("brings a hurried visitor to the door in 15 seconds, for 2% suspicion", () => {
		expect.hasAssertions();

		const game = buildGame({ run: { unlocks: { ...KNOWN, horn: 0 }, visitor: VISITOR } });

		expect(performAction(game, "hurry").run).toMatchObject({ visitor: { remaining: 15 }, suspicion: 0.02 });
	});

	it("tires a hurried monk as if the soldiers had been working", () => {
		expect.hasAssertions();

		const visitor = { ...BELL, remaining: 115, duration: 200 };
		const game = buildGame({ run: { unlocks: { ...KNOWN, horn: 0 }, visitor, isResting: true } });

		expect(performAction(game, "hurry").run.visitor!.breath).toBeCloseTo(60);
	});

	it("leaves him out of breath for two minutes after a blast", () => {
		expect.hasAssertions();

		const blown = performAction(buildGame({ run: { unlocks: { ...KNOWN, horn: 0 }, visitorWait: 25 } }), "hurry");

		expect(getAction(blown, "hurry")!.blockedReason).toContain("Again in 2 min 0 s");
		expect(performAction(blown, "hurry")).toBe(blown);
	});

	it("warns that a present won't be ready only when it won't be", () => {
		expect.hasAssertions();

		expect(getWarning(16)).toContain("won't be ready");
		expect(getWarning(14)).not.toContain("won't be ready");
	});

	it("warns that running undoes a monk's day off", () => {
		expect.hasAssertions();

		const run = { unlocks: { ...KNOWN, horn: 0 }, visitor: BELL };

		expect(getAction(buildGame({ run: { ...run, isResting: true } }), "hurry")!.effect).toContain("costs a monk the breath");
		expect(getAction(buildGame({ run }), "hurry")!.effect).not.toContain("costs a monk the breath");
	});

	it("speaks of the horn on the soldiers' day off only once he owns one", () => {
		expect.hasAssertions();

		expect(describeRest({})).not.toContain("horn");
		expect(describeRest({ horn: 0 })).toContain("Blowing the horn undoes it");
	});

	it("sends the next visitor out at once when nobody is climbing", () => {
		expect.hasAssertions();

		const game = performAction(buildGame({ run: { unlocks: { ...KNOWN, horn: 0 }, fights: 1, visitorWait: 25 } }), "hurry");

		expect(advanceGame(game, 0.3).run.visitor?.familyId).toBe("bell");
	});
});

describe("getGameView", () => {
	it("says a different line in each letter of a kind, and names what the writer is", () => {
		expect.hasAssertions();

		expect(readLetter(0)).toMatchObject({
			title: "Invite Ilo Sanni, archer",
			detail: "'My mother says that it's rude to come with nothing.'",
		});
		expect(readLetter(1).detail).toBe("'It isn't much, but we grew it ourselves.'");
	});

	it("says what each family's letters look like once every line of their kind has been told", () => {
		expect.hasAssertions();

		const scenes = { "letter:guest": 4, "letter:hurried": 4, "letter:student": 4 };
		const game = buildGame({ run: { unlocks: KNOWN, letters: LETTERS, visitorWait: 30 }, legacy: { scenes } });
		const details = getStair(game).actions.map(({ detail }) => detail);

		expect(details).toStrictEqual([
			"It came in through the window, tied to an arrow.",
			"There is soot on the envelope, and a thumbprint in it.",
			"It is on the back of a prayer, in very neat writing.",
		]);
	});

	it("offers a visitor only the present of their own family", () => {
		expect.hasAssertions();

		const unlocks = { ...KNOWN, "material:moonwort": 0, "material:paper": 0 };
		const listPresents = (familyId: Visitor["familyId"]) =>
			getGameView(buildGame({ run: { unlocks, visitor: { ...VISITOR, familyId } } }))
				.panels.flatMap(({ actions }) => actions.map(({ id }) => id))
				.filter((id) => GIFTS.some((gift) => id === `make:${gift.id}`));

		expect(listPresents("varo")).toStrictEqual(["make:blade"]);
		expect(listPresents("bell")).toStrictEqual(["make:tonic"]);
		expect(listPresents("sanni")).toStrictEqual(["make:map"]);
	});

	it("names only the help that is known and not yet given", () => {
		expect.hasAssertions();

		const unlocks = { stair: 0, barracks: 0 };

		expect(getStair(buildGame({ run: { lost: 1e10, unlocks, visitor: BELL } })).intro).toContain(
			"To help Sister Number 41, give the soldiers the day off in the Barracks.",
		);
		expect(getStair(buildGame({ run: { lost: 1e10, unlocks, visitor: BELL, isResting: true } })).intro).toContain(
			"There is nothing more to do for Sister Number 41",
		);
	});

	it("shows the letters as something waiting to be done, while there is paper for a reply", () => {
		expect.hasAssertions();

		const run = { unlocks: KNOWN, letters: LETTERS, visitorWait: 30 };

		expect(getStair(buildGame({ run: { ...run, stock: { paper: 8 } } })).isIdle).toBe(true);
		expect(getStair(buildGame({ run })).isIdle).toBe(false);
	});

	it("shows how close the visitor will get, and the most anyone can", () => {
		expect.hasAssertions();

		const { visitor } = getStair(buildGame({ run: { lost: 700_000, unlocks: KNOWN, visitor: VISITOR } }));

		expect(visitor!.closeness).toBeCloseTo(0.2);
		expect(visitor!.reach).toBeCloseTo(0.45);
	});

	it("shows the climber's activity at the share of the stair climbed", () => {
		expect.hasAssertions();

		const game = buildGame({ run: { unlocks: KNOWN, visitor: { ...VISITOR, remaining: 50 } } });

		expect(getStair(game).activity).toStrictEqual({ kind: "climb", intensity: 0.75 });
	});

	it("returns a different visitor id after a fight and after a reset", () => {
		expect.hasAssertions();

		const run = { unlocks: KNOWN, visitor: VISITOR };
		const ids = [buildGame({ run }), buildGame({ run: { ...run, fights: 1 } }), buildGame({ run, legacy: { resets: 1 } })].map(
			(game) => getStair(game).visitor!.id,
		);

		expect(new Set(ids).size).toBe(3);
	});
});
