// Usage: node scripts/simulate.ts [seeds per style] [--verbose]. Plays the opening with four styles of player, reports the pacing, and fails when it breaks.
// What counts as broken is in doc/spec/engine.md.
import { registerHooks } from "node:module";

registerHooks({
	resolve: (specifier, context, nextResolve) =>
		nextResolve(specifier.startsWith("#/") ? new URL(`../src/${specifier.slice(2)}`, import.meta.url).href : specifier, context),
});

const { advanceGame, createGame, getGameView, performAction } = await import("#/engine/game.ts");
const { countMilestones, getEmberIncome, getEmberValue, getSuspicionGrowth } = await import("#/engine/formulas.ts");
const { getCloseness } = await import("#/engine/systems/fights.ts");
const { FAMILIES } = await import("#/content/families.ts");
const { GIFTS } = await import("#/content/recipes.ts");
const { ROADS } = await import("#/content/roads.ts");
const { UNLOCKS } = await import("#/content/unlocks.ts");
const { UPGRADES } = await import("#/content/upgrades.ts");

type Game = ReturnType<typeof createGame>;
type View = ReturnType<typeof getGameView>;
type ActionView = View["panels"][number]["actions"][number];
type Visitor = NonNullable<Game["run"]["visitor"]>;
type Style = {
	name: string;
	// seconds between looks at the screen
	pause: number;
	sighsPerSecond: number;
	// share of looks on which the player does nothing
	distraction: number;
	picks: "best" | "cheapest" | "any";
	helpsVisitors: boolean;
	// blows the horn once there is nothing more to do for a visitor, below this suspicion
	hurriesBelow: number;
	hidesFrom: number;
	longestWithoutChoice: number;
	// the longest stretch with nothing done, told or decided, and with nothing seen for the first time
	longestQuiet: number;
	longestWithoutNews: number;
	getStance: (game: Game, visitor: Visitor) => string;
};

// takes a letter writer at their word
const getStanceForMood = ({ run, legacy }: Game, { familyId, moodId }: Visitor) => {
	if (moodId === "student" && legacy.families[familyId].experience < 40) return "mercy";
	return run.suspicion > (moodId === "frightened" ? 0.3 : 0.6) ? "terrible" : "gentle";
};

const QUIET_SUSPICION = 0.25;
const WORRIED_SUSPICION = 0.7;

// what the two answers that count in this life are worth, in seconds of the income he ends it with
const weighAnswers = (arrivals: Game[], end: Game) => {
	const income = getEmberIncome(end);
	const growth = getSuspicionGrowth(end);
	return arrivals.map((game) => {
		const [quick, worst] = ["terrible", "gentle"].map((stance) => performAction(game, `stance:${stance}`)) as [Game, Game];
		const embers = (worst.run.gathered - game.run.gathered) / getEmberIncome(quick);
		// at the same power, because a milestone passed a little sooner isn't what the answer leaves behind
		const getLoss = ({ run, ...rest }: Game) => {
			const level = { ...rest, run: { ...run, lost: game.run.lost } };
			return getEmberIncome(level) * getEmberValue(level);
		};
		const lasting = (getLoss(worst) / getLoss(quick) - 1) * ((end.run.gathered - worst.run.gathered) / income);
		return {
			name: `${game.run.visitor!.familyId} ${game.run.visitor!.moodId ?? "-"} after ${game.run.uses["stance:terrible"] ?? 0} quick ends`,
			suspicion: game.run.suspicion,
			quick: (worst.run.suspicion - quick.run.suspicion) / growth,
			worst: embers + lasting,
		};
	});
};

// each answer has to be the better one where the suspicion bar says so
const checkAnswers = (answers: ReturnType<typeof weighAnswers>) => {
	const quiet = answers.filter(({ suspicion }) => suspicion < QUIET_SUSPICION);
	const worried = answers.filter(({ suspicion }) => suspicion >= WORRIED_SUSPICION);
	const quietWins = quiet.filter(({ quick, worst }) => worst > quick).length;
	const worriedWins = worried.filter(({ quick, worst }) => quick > worst).length;
	console.log(
		`\n== answers at the door\ntheir worst is better in ${quietWins} of ${quiet.length} fights under 25% suspicion, a quick end in ${worriedWins} of ${worried.length} from 70%`,
	);
	if (isVerbose)
		for (const { name, suspicion, quick, worst } of answers.toSorted((first, second) => first.suspicion - second.suspicion))
			console.log(
				`suspicion ${Math.round(suspicion * 100)}%  their worst ${Math.round(worst)} s  quick end ${Math.round(quick)} s  ${name}`,
			);
	return [
		quietWins < quiet.length * 0.8 && "their worst isn't worth it while the court is quiet",
		(worried.length === 0 || worriedWins < worried.length * 0.8) && "a quick end isn't worth it while the court is worried",
	].filter((problem) => problem !== false);
};

const STYLES: Style[] = [
	{
		name: "strong",
		pause: 1,
		sighsPerSecond: 5,
		distraction: 0,
		picks: "best",
		helpsVisitors: true,
		hurriesBelow: 0.6,
		hidesFrom: 0.5,
		longestWithoutChoice: 60,
		longestQuiet: 75,
		longestWithoutNews: 180,
		getStance: getStanceForMood,
	},
	{
		name: "attentive",
		pause: 3,
		sighsPerSecond: 3,
		distraction: 0.1,
		picks: "best",
		helpsVisitors: true,
		hurriesBelow: 0.5,
		hidesFrom: 0.5,
		longestWithoutChoice: 60,
		longestQuiet: 75,
		longestWithoutNews: 180,
		getStance: getStanceForMood,
	},
	{
		name: "casual",
		pause: 7,
		sighsPerSecond: 1.5,
		distraction: 0.2,
		picks: "cheapest",
		helpsVisitors: true,
		hurriesBelow: 0,
		hidesFrom: 0.7,
		longestWithoutChoice: 90,
		longestQuiet: 90,
		longestWithoutNews: 180,
		getStance: () => "gentle",
	},
	{
		name: "careless",
		pause: 15,
		sighsPerSecond: 0.8,
		distraction: 0.3,
		picks: "any",
		helpsVisitors: false,
		hurriesBelow: 0,
		hidesFrom: 2,
		longestWithoutChoice: Number.POSITIVE_INFINITY,
		longestQuiet: Number.POSITIVE_INFINITY,
		longestWithoutNews: Number.POSITIVE_INFINITY,
		getStance: () => "gentle",
	},
];

const LIMIT_SECONDS = 120 * 60;
const SECOND_RUN_SECONDS = 5 * 60;
const EARLIEST_RESET = 38 * 60;
const LATEST_RESET = 85 * 60;
const LONGEST_FULL_SECONDS = 3 * 60;
const PATIENCE_AT_THE_END = 20;
const BUCKET_SECONDS = 5 * 60;
const FEWEST_BOUGHT_A_MINUTE = 1;
const LAWS_BY_SEED = ["gleaning", "openGates", "idleDays", "idleDays"];
const isVerbose = process.argv.includes("--verbose");

const formatTime = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;

const listActions = (view: View) => view.panels.flatMap(({ actions }) => actions);

const isPassing = ({ id }: ActionView) =>
	["appear:", "law:", "letter:", "slip", "hurry", "bonfire"].some((prefix) => id.startsWith(prefix));

// something bought for good, that changes a number
const isWorthBuying = (action: ActionView) =>
	action.costs.length > 0 && !isPassing(action) && (action.gains !== undefined || action.id.endsWith("Repeat"));

const getAmount = (action: ActionView, resourceId: string) =>
	action.costs.find((cost) => cost.resourceId === resourceId)?.amount.toNumber() ?? 0;

// the longest stretch between two things of a kind
const createGap = () => ({ since: 0, seconds: 0, at: 0 });
const closeGap = (gap: ReturnType<typeof createGap>, elapsed: number) => {
	if (elapsed - gap.since > gap.seconds) Object.assign(gap, { seconds: elapsed - gap.since, at: elapsed });
	gap.since = elapsed;
};
const formatGap = ({ seconds, at }: ReturnType<typeof createGap>) => `${seconds}s@${formatTime(at)}`;

const createDice = (seed: number) => {
	let state = seed * 7919 + 13;
	return () => {
		state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
		return state / 2 ** 32;
	};
};

// seconds an ember purchase takes to pay for itself, or a guess for what doesn't make embers
const getPayback = (view: View, action: ActionView) => {
	const embers = view.resources[0]!;
	const income = Math.max(1, embers.perSecond.toNumber());
	const cost = getAmount(action, "embers");
	const gain = action.gains?.find(({ label }) => label === "Embers a second, in all");
	const soldiers = view.resources.find(({ id }) => id === "soldiers");
	if (gain?.to.gt(gain.from)) return cost / gain.to.sub(gain.from).toNumber();
	if (action.id === "upgrade:brazier") return embers.amount.gte(embers.limit!.mul(0.85)) ? 1 : (cost / income) * 6;
	if (action.id === "upgrade:bunks")
		return soldiers?.amount.gte(soldiers.limit!.mul(0.85)) ? (cost / income) * 2 : Number.POSITIVE_INFINITY;
	return (cost / income) * 4;
};

const isReady = ({ run }: Game) =>
	run.visitor !== null && run.visitor.gifts >= 3 && !run.crafts.some(({ id }) => GIFTS.some((gift) => gift.id === id));

const play = (style: Style, seed: number) => {
	let game: Game = createGame(seed);
	let elapsed = 0;
	let resetAt: number | undefined;
	let resetSummary = "";
	let hasRunOut = false;
	let moments = 0;
	const roll = createDice(seed);
	const bought: { at: number; isSoldier: boolean }[] = [];
	const seen = new Set<string>();
	const log = { firsts: [] as string[], fights: [] as string[], curve: [] as string[], unlocks: [] as string[] };
	const problems: string[] = [];
	const arrivals: Game[] = [];
	let answers: ReturnType<typeof weighAnswers> = [];
	const fullSince: Record<string, number> = {};
	let longestFull = { seconds: 0, name: "" };
	const gaps = { choice: createGap(), quiet: createGap(), news: createGap() };
	const isFirstRun = () => resetAt === undefined;

	const noteEvent = (isNews: boolean) => {
		if (!isFirstRun()) return;
		closeGap(gaps.quiet, elapsed);
		if (isNews) closeGap(gaps.news, elapsed);
	};

	const act = (id: string, times = 1) => {
		const next = performAction(game, id, times);
		if (next === game) return false;
		game = next;
		const isFirst = id !== "sigh" && !seen.has(id);
		if (isFirst) seen.add(id);
		if (isFirst && isFirstRun()) log.firsts.push(`${id} ${formatTime(elapsed)}`);
		if (id !== "sigh" && id !== "train") noteEvent(isFirst);
		return true;
	};

	const buy = (action: ActionView) => {
		if (!act(action.id)) return false;
		if (isFirstRun()) bought.push({ at: elapsed, isSoldier: action.id === "train" });
		if (isFirstRun() && isWorthBuying(action)) closeGap(gaps.choice, elapsed);
		return true;
	};

	const answerMoment = (view: View) => {
		const { moment } = view;
		if (!moment) return;
		moments += 1;
		noteEvent(moment.kind === "story");
		if (moment.kind === "arrival") {
			const visitor = game.run.visitor!;
			const stance = style.getStance(game, visitor);
			if (isFirstRun()) arrivals.push(game);
			log.fights.push(
				`${formatTime(elapsed)} ${visitor.familyId} ${visitor.moodId ?? "-"} ${Math.round(getCloseness(game, visitor) * 100)}% ${stance}`,
			);
			if (!act(`stance:${stance}`)) act("stance:gentle");
			return;
		}
		if (moment.kind === "reckoning") {
			for (const gap of Object.values(gaps)) closeGap(gap, elapsed);
			const { fights, bestCloseness, stock } = game.run;
			hasRunOut = view.power.amount.eq(0);
			resetSummary = `power ${view.power.amount.toNumber().toLocaleString("en")}, fights ${fights}, best ${bestCloseness.toFixed(2)}, soldiers ${stock.soldiers}, veterans ${stock.veterans}`;
			resetAt = elapsed;
			answers = weighAnswers(arrivals, game);
		}
		const story = UNLOCKS.find(({ id }) => moment.id === `unlock:${id}`)?.story;
		act(moment.choices[0]!.id);
		const { panelId, actionId } = story?.introduces ?? {};
		const panel = getGameView(game).panels.find(({ id }) => id === panelId);
		if (panelId && (!panel || (actionId && !panel.actions.some(({ id }) => id === actionId))))
			problems.push(`"${story!.title}" points at ${panelId} ${actionId ?? ""}, which isn't there`);
		if (resetAt === elapsed) resetSummary += `, lessons ${game.legacy.lessons}`;
	};

	const choose = (view: View): ActionView | undefined => {
		const embers = view.resources[0]!;
		const limit = embers.limit!.toNumber();
		const options = listActions(view).filter(
			(action) => isWorthBuying(action) && getAmount(action, "embers") > 0 && !action.blockedReason?.startsWith("Comes after"),
		);
		const available = options.filter(({ isAvailable }) => isAvailable);
		const brazier = options.find(({ id }) => id === "upgrade:brazier");
		if (style.picks === "any") return available[Math.floor(roll() * available.length)];
		if (style.picks === "cheapest") {
			const isTight = options.some((action) => getAmount(action, "embers") > limit) || embers.amount.gte(limit * 0.9);
			if (isTight && brazier?.isAvailable) return brazier;
			return available.toSorted((first, second) => getAmount(first, "embers") - getAmount(second, "embers"))[0];
		}
		const income = Math.max(1, embers.perSecond.toNumber());
		const [best] = options
			.filter((action) => action.isAvailable || !action.blockedReason || getAmount(action, "embers") > limit)
			.map((action) => {
				const cost = getAmount(action, "embers");
				return { action, cost, time: getPayback(view, action) + Math.max(0, cost - embers.amount.toNumber()) / income };
			})
			.toSorted((first, second) => first.time - second.time);
		if (!best) return undefined;
		if (best.action.isAvailable) return best.action;
		return best.cost > limit && brazier?.isAvailable ? brazier : undefined;
	};

	const spendEmbers = () => {
		for (let step = 0; step < 25; step++) {
			const action = choose(getGameView(game));
			if (!action || !buy(action)) return;
		}
	};

	const helpVisitor = () => {
		const { visitor, officers, isResting } = game.run;
		if (!visitor || !style.helpsVisitors) return;
		if (visitor.familyId === "bell" && !isResting && game.run.unlocks["family:bell"] !== undefined) act("rest");
		if (visitor.familyId === "sanni") for (const [id, leave] of Object.entries(officers)) if (leave === 0) act(`officer:${id}`);
		const gift = GIFTS.find(({ familyId }) => familyId === visitor.familyId)!;
		act(`make:${gift.id}`);
		if (game.run.suspicion < style.hurriesBelow && isReady(game)) act("hurry");
	};

	const manageErrands = () => {
		helpVisitor();
		const actions = listActions(getGameView(game));
		const letters = actions.filter(({ id, isAvailable }) => id.startsWith("letter:") && isAvailable);
		if (style.helpsVisitors && letters.length > 0) act(letters[Math.floor(roll() * letters.length)]!.id);
		for (const { id } of actions.filter((action) => action.id.startsWith("make:") && action.isAvailable)) act(id);
		act("bonfire");
		for (const { id } of ROADS) if (id !== "border" || game.run.suspicion > style.hidesFrom) act(`road:${id}`);
		if (!game.run.law) act(`law:${style.picks === "best" ? "idleDays" : LAWS_BY_SEED[seed % LAWS_BY_SEED.length]}`);
		for (const { id } of actions.filter((action) => action.id.startsWith("lesson:"))) act(id);
		// the game has said that there is nothing left to wait for
		const isDone = game.run.unlocks.ceiling !== undefined && elapsed - gaps.choice.since > PATIENCE_AT_THE_END;
		if (style.picks === "best" && isDone) act("slip");
		else if (game.run.suspicion > style.hidesFrom)
			for (const id of ["appear:festival", "appear:sharpen", "appear:roar"]) if (act(id)) break;
	};

	const inspect = () => {
		const view = getGameView(game);
		const actions = listActions(view);
		if (actions.some((action) => action.isAvailable && isWorthBuying(action))) closeGap(gaps.choice, elapsed);
		for (const { id, amount, limit } of view.resources.filter((resource) => resource.id !== "soldiers" && resource.id !== "veterans")) {
			const isUsed = actions.some((action) => action.isAvailable && getAmount(action, id) > 0);
			if (amount.lt(limit!) || isUsed) fullSince[id] = elapsed;
			const seconds = elapsed - (fullSince[id] ?? elapsed);
			if (seconds > longestFull.seconds) longestFull = { seconds, name: id };
		}
	};

	let nextLook = 0;
	let sighs = 0;
	let passed = 0;
	const isPlaying = () => elapsed < LIMIT_SECONDS && (resetAt === undefined || elapsed < resetAt + SECOND_RUN_SECONDS);
	while (isPlaying()) {
		for (let answer = 0; answer < 8 && game.moments.length > 0; answer++) answerMoment(getGameView(game));

		if (isFirstRun() && elapsed % 5 === 0) inspect();
		if (elapsed >= nextLook) {
			nextLook = elapsed + style.pause * (0.6 + roll() * 0.8);
			if (roll() >= style.distraction) {
				spendEmbers();
				manageErrands();
			}
		}
		// nobody goes on clicking once clicking stops mattering
		if (game.run.seconds < 15 * 60) sighs += style.sighsPerSecond;
		if (sighs >= 1 && game.moments.length === 0) {
			act("sigh", Math.floor(sighs));
			sighs %= 1;
		}
		game = advanceGame(game, 1);
		elapsed += 1;
		if (countMilestones(game) > passed) noteEvent(true);
		passed = countMilestones(game);
		if (isFirstRun())
			for (const id of Object.keys(game.run.unlocks))
				if (!seen.has(`unlock ${id}`)) {
					seen.add(`unlock ${id}`);
					log.unlocks.push(`${id} ${formatTime(elapsed)}`);
				}
		if (isFirstRun() && elapsed % 300 === 0) {
			const { lost, suspicion, stock, levels } = game.run;
			const income = getGameView(game).resources[0]!.perSecond.toNumber();
			log.curve.push(
				`${elapsed / 60}m lost ${lost.toExponential(1)} passed ${passed} s${suspicion.toFixed(2)} +${income.toPrecision(3)}/s ${stock.soldiers}+${stock.veterans} ${Object.entries(
					levels,
				)
					.filter(([, level]) => level > 1)
					.map(([id, level]) => `${id}${level}`)
					.join(" ")}`,
			);
		}
	}

	const { choice, quiet, news } = gaps;
	if (resetAt === undefined) problems.push("never reset");
	else if (resetAt < EARLIEST_RESET || resetAt > LATEST_RESET) problems.push(`reset at ${formatTime(resetAt)}`);
	if (hasRunOut) problems.push("power ran out before the ending exists");
	if (choice.seconds > style.longestWithoutChoice) problems.push(`nothing worth buying for ${formatGap(choice)}`);
	if (quiet.seconds > style.longestQuiet) problems.push(`nothing happened for ${formatGap(quiet)}`);
	if (news.seconds > style.longestWithoutNews) problems.push(`nothing new for ${formatGap(news)}`);
	if (longestFull.seconds > LONGEST_FULL_SECONDS) problems.push(`full of ${longestFull.name} for ${longestFull.seconds} s`);

	const getRates = (purchases: typeof bought) =>
		Array.from(
			{ length: Math.floor((resetAt ?? LIMIT_SECONDS) / BUCKET_SECONDS) },
			(_, bucket) => purchases.filter(({ at }) => Math.floor(at / BUCKET_SECONDS) === bucket).length / (BUCKET_SECONDS / 60),
		);
	const rates = getRates(bought);
	const slowest = Math.min(...rates);
	if (style.picks === "best" && slowest < FEWEST_BOUGHT_A_MINUTE) problems.push(`bought only ${slowest} things a minute`);

	return {
		problems,
		resetAt,
		resetSummary,
		rates,
		upgradeRates: getRates(bought.filter(({ isSoldier }) => !isSoldier)),
		gaps,
		longestFull,
		moments,
		log,
		secondLost: game.run.lost,
		answers,
	};
};

// how much closer each kind of help brings each family, one kind at a time
const checkPreparations = () => {
	const base = createGame(1);
	base.run.lost = 1e11;
	base.run.officers = { omu: 0 };
	const preparations: Record<string, (game: Game) => void> = {
		presents: ({ run }) => {
			run.visitor!.gifts = 3;
		},
		"soldiers resting": ({ run }) => {
			run.visitor!.breath = 100;
		},
		"officers on leave": ({ run }) => {
			run.officers = {};
		},
		...Object.fromEntries(
			["arm", "hide", "eye"].map((chain) => [
				`sabotage: ${chain}`,
				({ run }: Game) => {
					for (const { id } of UPGRADES.filter((step) => step.chain === chain)) run.levels[id] = 1;
				},
			]),
		),
	};
	const GOOD_FIGHT = 0.5;
	const problems: string[] = [];
	const getResult = (familyId: Visitor["familyId"], met: number, prepare: (game: Game) => void) => {
		const game = structuredClone(base);
		game.run.met = { [familyId]: met };
		game.run.visitor = { familyId, generation: 0, gifts: 0, remaining: 0, duration: 200, breath: 20, moodId: null };
		prepare(game);
		return getCloseness(game, game.run.visitor);
	};

	for (const [name, prepare] of Object.entries(preparations)) {
		const results = FAMILIES.map(({ id }) => ({ id, before: getResult(id, 0, () => undefined), after: getResult(id, 0, prepare) }));
		const helped = results.filter(({ before, after }) => after > before + 1e-9);
		if (name !== "presents" && helped.length !== 1) problems.push(`${name} helps ${helped.length} families`);
		const alone = FAMILIES.filter(({ id }) => getResult(id, 3, prepare) >= GOOD_FIGHT);
		if (alone.length > 0) problems.push(`${name} alone still wins over ${alone.map(({ id }) => id).join(", ")} at the fourth visit`);
		console.log(
			`${name.padEnd(18)}${results.map(({ id, before, after }) => `${id} ${Math.round(before * 100)}% to ${Math.round(after * 100)}%`).join("   ")}`,
		);
	}
	return problems;
};

const report = (failures: string[]) => {
	for (const failure of failures) console.log(`FAILED: ${failure}`);
	if (failures.length > 0) process.exitCode = 1;
};

const seeds = Number(process.argv[2] ?? 2);
report(checkPreparations());

const answers: ReturnType<typeof weighAnswers> = [];

for (const style of STYLES) {
	const results = Array.from({ length: seeds }, (_, index) => play(style, index + 1));
	answers.push(...results.flatMap((result) => result.answers));
	console.log(`\n== ${style.name}`);
	console.log(
		`reset at                ${results.map(({ resetAt }) => (resetAt === undefined ? "NEVER" : formatTime(resetAt))).join("  ")}`,
	);
	console.log(`longest with no choice  ${results.map(({ gaps }) => formatGap(gaps.choice)).join("  ")}`);
	console.log(`longest quiet           ${results.map(({ gaps }) => formatGap(gaps.quiet)).join("  ")}`);
	console.log(`longest without news    ${results.map(({ gaps }) => formatGap(gaps.news)).join("  ")}`);
	console.log(`longest full stock      ${results.map(({ longestFull: { seconds, name } }) => `${seconds}s ${name}`).join("  ")}`);
	console.log(`moments                 ${results.map(({ moments }) => moments).join("  ")}`);
	for (const { rates, upgradeRates } of results)
		console.log(
			`bought a minute         ${rates.map((rate, index) => `${rate.toFixed(1)}(${upgradeRates[index]!.toFixed(1)})`).join(" ")}`,
		);
	console.log(`second run, 5 min in    ${results.map(({ secondLost }) => secondLost.toExponential(1)).join("  ")} power lost`);
	console.log(results[0]!.resetSummary);
	report(results.flatMap(({ problems }, index) => problems.map((problem) => `seed ${index + 1}: ${problem}`)));
	if (!isVerbose) continue;
	for (const { curve, unlocks, firsts, fights } of results.map(({ log }) => log))
		console.log([...curve, `stories ${unlocks.join(", ")}`, `firsts ${firsts.join(", ")}`, `fights ${fights.join(", ")}`].join("\n"));
}

report(checkAnswers(answers));
