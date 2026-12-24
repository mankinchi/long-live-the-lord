// Usage: node scripts/simulate.ts [seeds per style]. Plays the opening with three styles of player and reports the pacing.
// Fails when a player never reaches the reset, reaches it outside 45-85 minutes, has nothing to do for over 4 minutes, meets three moments in three minutes, or two within 75 seconds.
import { registerHooks } from "node:module";

registerHooks({
	resolve: (specifier, context, nextResolve) =>
		nextResolve(specifier.startsWith("#/") ? new URL(`../src/${specifier.slice(2)}`, import.meta.url).href : specifier, context),
});

const { advanceGame, createGame, getGameView, performAction } = await import("#/engine/game.ts");
const { FAMILIES } = await import("#/content/families.ts");

type Game = ReturnType<typeof createGame>;
type View = ReturnType<typeof getGameView>;
type Style = {
	name: string;
	// seconds between looks at the screen
	pause: number;
	sighsPerSecond: number;
	// share of looks on which the player does nothing
	distraction: number;
	// longest wait, in seconds, the player will save up through
	patience: number;
	helpsWisely: boolean;
	hidesFrom: number;
	getStance: (suspicion: number) => string;
};

const STYLES: Style[] = [
	{
		name: "attentive",
		pause: 2,
		sighsPerSecond: 4,
		distraction: 0,
		patience: 200,
		helpsWisely: true,
		hidesFrom: 0.45,
		getStance: (suspicion) => (suspicion > 0.75 ? "terrible" : suspicion < 0.2 ? "mercy" : "gentle"),
	},
	{
		name: "casual",
		pause: 8,
		sighsPerSecond: 1.5,
		distraction: 0.25,
		patience: 120,
		helpsWisely: true,
		hidesFrom: 0.7,
		getStance: () => "gentle",
	},
	{
		name: "careless",
		pause: 20,
		sighsPerSecond: 0.7,
		distraction: 0.35,
		patience: 30,
		helpsWisely: false,
		hidesFrom: 2,
		getStance: () => "mercy",
	},
];

const LIMIT_SECONDS = 150 * 60;
const SECOND_RUN_SECONDS = 15 * 60;
const EARLIEST_RESET = 45 * 60;
const LATEST_RESET = 85 * 60;
const LONGEST_IDLE = 4 * 60;
const CROWDED_SECONDS = 3 * 60;
const LEAST_GAP_SECONDS = 75;

const formatTime = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;

const getActions = (view: View) => view.panels.flatMap(({ actions }) => actions);

const getVisitor = (view: View) => view.panels.find(({ visitor }) => visitor)?.visitor;

const getEmberCost = (action: ReturnType<typeof getActions>[number]) =>
	action.costs.find(({ resourceId }) => resourceId === "embers")?.amount.toNumber() ?? 0;

const play = (style: Style, seed: number) => {
	let game: Game = createGame(seed);
	let elapsed = 0;
	let idle = 0;
	let longestIdle = { seconds: 0, at: 0 };
	let sinceNovelty = 0;
	let longestStale = { seconds: 0, at: 0 };
	const seen = new Set<string>();
	const firsts: string[] = [];
	const unlocks: Record<string, number> = {};
	const fights: string[] = [];
	let resetAt: number | undefined;
	let resetSummary = "";
	const curve: string[] = [];
	const momentTimes: number[] = [];
	const random = { state: seed * 7919 + 13 };
	const roll = () => {
		random.state = (Math.imul(random.state, 1664525) + 1013904223) >>> 0;
		return random.state / 2 ** 32;
	};

	const act = (id: string, times = 1) => {
		const next = performAction(game, id, times);
		if (next === game) return false;
		game = next;
		if (id === "sigh") return true;
		if (idle > longestIdle.seconds) longestIdle = { seconds: idle, at: elapsed };
		idle = 0;
		if (!seen.has(id)) {
			seen.add(id);
			if (resetAt === undefined) firsts.push(`${id} ${formatTime(elapsed)}`);
			if (sinceNovelty > longestStale.seconds && resetAt === undefined) longestStale = { seconds: sinceNovelty, at: elapsed };
			sinceNovelty = 0;
		}
		return true;
	};

	const answerMoment = (view: View) => {
		if (!view.moment) return;
		if (view.moment.kind === "arrival") {
			const wanted = `stance:${style.getStance(view.suspicion?.level ?? 0)}`;
			act(wanted);
			fights.push(`${formatTime(elapsed)} ${game.run.bestCloseness.toFixed(2)}`);
			return;
		}
		if (view.moment.kind === "reckoning") {
			resetAt = elapsed;
			resetSummary = `weakness ${view.power.weakness.toFixed(3)}, fights ${game.run.fights}, best ${game.run.bestCloseness.toFixed(2)}, soldiers ${game.run.stock.soldiers}`;
		}
		act(view.moment.choices[0]!.id);
		if (resetAt === elapsed) resetSummary += `, lessons ${game.legacy.lessons}`;
	};

	const spendEmbers = () => {
		for (let step = 0; step < 60; step++) {
			const view = getGameView(game);
			const actions = getActions(view);
			const embers = view.resources[0]!;
			const amount = embers.amount.toNumber();
			const size = embers.limit!.toNumber();
			const goal = actions.filter(({ id }) => id.startsWith("sabotage:")).toSorted((a, b) => getEmberCost(a) - getEmberCost(b))[0];
			const goalCost = goal ? getEmberCost(goal) : 0;
			const train = actions.find(({ id }) => id === "train");
			const trainCost = train ? getEmberCost(train) : Infinity;
			const officer = actions.find(({ id, costs, isAvailable }) => id.startsWith("officer:") && costs.length > 0 && isAvailable);
			const tested = FAMILIES.find(({ approach }) => getVisitor(view)?.detail.startsWith(approach))?.tests;
			const habit = actions.find(({ id }) => id === `habit:${tested}`);

			if (goal?.isAvailable && act(goal.id)) continue;
			if (officer && act(officer.id)) continue;
			const brazier = actions.find(({ id }) => id === "brazier");
			const target = goalCost > size && brazier ? getEmberCost(brazier) : goalCost;
			const isGoalNear = goal && (target - amount) / Math.max(1, embers.perSecond.toNumber()) < style.patience;
			if (goalCost > size || trainCost > size || amount >= size * 0.9) if (act("brazier")) continue;
			if (trainCost < target * 0.04 && trainCost <= amount && act("train")) continue;
			if (isGoalNear) return;
			if (habit?.isAvailable && getEmberCost(habit) < amount * 0.6 && act(habit.id)) continue;
			if (trainCost < amount && act("train")) continue;
			return;
		}
	};

	const manageErrands = () => {
		const view = getGameView(game);
		const family = FAMILIES.find(({ approach }) => getVisitor(view)?.detail.startsWith(approach));
		const { stock } = game.run;
		const gifts = style.helpsWisely && family ? [family.favourite, "blade", "tonic", "map"] : ["blade", "tonic", "map"];
		for (const gift of gifts) {
			const isWorthwhile = !style.helpsWisely || gift === family?.favourite || (getVisitor(view)?.secondsLeft ?? 0) < 60;
			if (isWorthwhile) act(`leave:${gift}`);
		}
		const needs = [
			{ road: "quarry", gift: "blade", material: stock.iron },
			{ road: "monastery", gift: "tonic", material: stock.moonwort },
			{ road: "village", gift: "map", material: stock.paper },
		];
		const wanted = needs.toSorted((a, b) => a.material + stock[a.gift as "blade"] * 5 - (b.material + stock[b.gift as "blade"] * 5));
		if (style.helpsWisely)
			wanted.sort(
				(a, b) =>
					Number(b.gift === family?.favourite && stock[b.gift as "blade"] < 3) -
					Number(a.gift === family?.favourite && stock[a.gift as "blade"] < 3),
			);
		if ((view.suspicion?.level ?? 0) > style.hidesFrom) act("road:border");
		for (const { road, gift, material } of wanted) {
			const isNeeded = material < 24 && stock[gift as "blade"] < 3;
			if (isNeeded) act(`road:${road}`);
		}
		for (const { gift } of wanted) act(`make:${gift}`);
		if (!game.run.law) act(`law:${["gleaning", "openGates", "idleDays", "silence"][seed % 4]}`);
		for (const { id } of getActions(view).filter((action) => action.id.startsWith("lesson:"))) act(id);
		if ((view.suspicion?.level ?? 0) > style.hidesFrom)
			for (const id of ["appear:festival", "appear:sharpen", "appear:roar"]) if (act(id)) break;
	};

	let nextLook = 0;
	let sighs = 0;
	const isPlaying = () => elapsed < LIMIT_SECONDS && (resetAt === undefined || elapsed < resetAt + SECOND_RUN_SECONDS);
	while (isPlaying()) {
		if (elapsed >= nextLook) {
			nextLook = elapsed + style.pause * (0.6 + roll() * 0.8);
			if (roll() >= style.distraction) {
				for (let answer = 0; answer < 5 && getGameView(game).moment; answer++) answerMoment(getGameView(game));
				spendEmbers();
				manageErrands();
			}
		}
		// nobody goes on clicking once clicking stops mattering
		if (getGameView(game).resources[0]!.perSecond.toNumber() < 25) sighs += style.sighsPerSecond;
		if (sighs >= 1 && !getGameView(game).moment) {
			act("sigh", Math.floor(sighs));
			sighs %= 1;
		}
		const opened = game.momentTimes.at(-1);
		if (opened !== undefined && opened !== momentTimes.at(-1)) momentTimes.push(opened);
		game = advanceGame(game, 1);
		elapsed += 1;
		idle += 1;
		sinceNovelty += 1;
		if (resetAt === undefined) for (const id of Object.keys(game.run.unlocks)) unlocks[id] ??= elapsed;
		if (resetAt === undefined && elapsed % 600 === 0) {
			const view = getGameView(game);
			curve.push(
				`${elapsed / 60}m w${view.power.weakness.toFixed(3)} s${(view.suspicion?.level ?? 0).toFixed(2)} +${Math.round(view.resources[0]!.perSecond.toNumber())}/s`,
			);
		}
	}
	if (idle > longestIdle.seconds) longestIdle = { seconds: idle, at: elapsed };
	return {
		firsts,
		crowded: momentTimes.filter(
			(time, index) =>
				time - (momentTimes[index - 2] ?? Number.NEGATIVE_INFINITY) < CROWDED_SECONDS ||
				(index > 1 && time - momentTimes[index - 1]! < LEAST_GAP_SECONDS),
		).length,
		moments: momentTimes.length,
		resetAt,
		resetSummary,
		unlocks,
		longestIdle,
		longestStale,
		fights,
		curve,
		secondWeakness: getGameView(game).power.weakness,
	};
};

const seeds = Number(process.argv[2] ?? 3);
for (const style of STYLES) {
	const results = Array.from({ length: seeds }, (_, index) => play(style, index + 1));
	console.log(`\n== ${style.name}`);
	console.log(`reset at      ${results.map(({ resetAt }) => (resetAt === undefined ? "NEVER" : formatTime(resetAt))).join("  ")}`);
	console.log(
		`longest idle  ${results.map(({ longestIdle }) => `${Math.round(longestIdle.seconds)}s@${formatTime(longestIdle.at)}`).join("  ")}`,
	);
	console.log(
		`longest stale ${results.map(({ longestStale }) => `${formatTime(longestStale.seconds)}@${formatTime(longestStale.at)}`).join("  ")}`,
	);
	console.log(`moments       ${results.map(({ moments, crowded }) => `${moments} (${crowded} crowded)`).join("  ")}`);
	console.log(`second run, 15 min in: weakness ${results.map(({ secondWeakness }) => secondWeakness.toFixed(3)).join("  ")}`);
	const failures = results.filter(
		({ resetAt, longestIdle, crowded }) =>
			crowded > 0 || resetAt === undefined || resetAt < EARLIEST_RESET || resetAt > LATEST_RESET || longestIdle.seconds > LONGEST_IDLE,
	);
	if (failures.length > 0) {
		console.log(`FAILED for ${failures.length} of ${results.length} seeds`);
		process.exitCode = 1;
	}
	const [first] = results;
	console.log(first!.resetSummary);
	console.log(
		Object.entries(first!.unlocks)
			.map(([id, at]) => `${id} ${formatTime(at)}`)
			.join(", "),
	);
	console.log(first!.curve.join(" | "));
	console.log(`firsts ${first!.firsts.join(", ")}`);
	console.log(`fights ${first!.fights.join(", ")}`);
}
