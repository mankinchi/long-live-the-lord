// Plays the game as text, showing only what the screen shows. For playtests by someone who hasn't read the code.
// Usage: node scripts/play.ts <save file> [command]...
//   look              the whole screen (also what you get with no command)
//   go <panel>        open an area by its name
//   do <number or name> [n]   use an action, n times
//   buy <1|5|10|max>  choose how many to buy at once
//   wait <seconds>    let time pass; stops early when a story opens
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { registerHooks } from "node:module";
import { pathToFileURL } from "node:url";

registerHooks({
	resolve: (specifier, context, next) =>
		next(specifier.startsWith("#/") ? pathToFileURL(`${process.cwd()}/src/${specifier.slice(2)}`).href : specifier, context),
});

const { advanceGame, createGame, getGameView, performAction, restoreGame, serializeGame } = await import("#/engine/game.ts");
const { formatAmount, formatPower, formatDuration, formatGain, formatRate } = await import("#/ui/lib/format.ts");

type BuyAmount = 1 | 5 | 10 | "max";
type Session = { newActionId?: string; game: string; panelId?: string; buyAmount: BuyAmount; seconds: number; lastMessageId: number };

// a mistyped command must not print code to someone who should only see the game
process.on("uncaughtException", (error) => {
	console.log(error.message);
	process.exit(1);
});

const [file, command = "look", ...rest] = process.argv.slice(2);
if (!file) throw new Error("Give a save file");

const session: Session = existsSync(file)
	? JSON.parse(readFileSync(file, "utf8"))
	: { game: serializeGame(createGame(7)), buyAmount: 1, seconds: 0, lastMessageId: -1 };
let game = restoreGame(session.game);

const getView = () => getGameView(game, session.buyAmount);
const getPanel = () => {
	const { panels } = getView();
	return panels.find(({ id }) => id === session.panelId) ?? panels[0];
};
const listActionIds = () => {
	const { moment } = getView();
	if (moment) return moment.choices.map(({ id }) => id);
	return (getPanel()?.actions ?? []).flatMap(({ id, repeat }) => (repeat ? [id, repeat.actionId] : [id]));
};

const getActionId = (text = "") => {
	const byName = getPanel()?.actions.find(({ title }) => title.toLowerCase() === text.toLowerCase())?.id;
	const id = byName ?? listActionIds()[Number(text) - 1];
	if (!id) throw new Error("There is no such action on screen");
	return id;
};

switch (command) {
	case "look":
		break;
	case "go": {
		const name = rest.join(" ").toLowerCase();
		const panel = getView().panels.find(({ title }) => title.toLowerCase() === name);
		if (!panel) throw new Error("There is no area with that name");
		session.panelId = panel.id;
		break;
	}
	case "do": {
		const id = getActionId(rest[0]);
		session.panelId = getView().moment?.introduces?.panelId ?? session.panelId;
		session.newActionId = getView().moment?.introduces?.actionId ?? (id === session.newActionId ? undefined : session.newActionId);
		for (let click = 0; click < Number(rest[1] ?? 1); click++) {
			const action = getPanel()?.actions.find((item) => item.id === id);
			game = performAction(game, id, action?.buyTimes ?? 1);
			game = advanceGame(game, 0.2);
			session.seconds += 0.2;
			if (getView().moment) break;
		}
		break;
	}
	case "buy":
		session.buyAmount = rest[0] === "max" ? "max" : (Number(rest[0]) as 1 | 5 | 10);
		break;
	case "wait":
		for (let passed = 0; passed < Number(rest[0]) && !getView().moment; passed++) {
			game = advanceGame(game, 1);
			session.seconds += 1;
		}
		break;
	default:
		throw new Error("Commands: look, go, do, buy, wait");
}

const view = getView();
const lines = [`[${formatDuration(session.seconds)} played]`, ""];
const news = view.messages.filter(({ id }) => id > session.lastMessageId);
session.lastMessageId = view.messages.at(-1)?.id ?? session.lastMessageId;

lines.push(`GOAL: ${view.goal.text} (bar ${Math.round(view.goal.progress * 100)}% full)`);
lines.push(`POWER ${formatPower(view.power.amount)}  (${formatRate(view.power.perSecond)})`);
if (view.power.milestone) {
	const { title, detail, progress } = view.power.milestone;
	lines.push(`  Next: ${title}, ${Math.round(progress * 100)}% there. (hover: ${detail})`);
}
if (view.suspicion) lines.push(`SUSPICION bar ${Math.round(view.suspicion.level * 100)}% full`);
for (const { name, amount, limit, perSecond, hint } of view.resources) {
	lines.push(
		`${name}: ${formatAmount(amount)}${limit ? ` / ${formatAmount(limit)}` : ""}${perSecond.eq(0) ? "" : ` (${formatRate(perSecond)})`}  (hover: ${hint})`,
	);
}
if (news.length > 0) lines.push("", "NEWS", ...news.map(({ text }) => `  ${text}`));

if (view.moment) {
	lines.push("", `=== ${view.moment.title} ===`, view.moment.text, "");
	for (const [index, { title, detail }] of view.moment.choices.entries())
		lines.push(`${index + 1}. ${title}${detail ? `: ${detail}` : ""}`);
} else {
	const panel = getPanel();
	lines.push(
		"",
		`AREAS ${view.panels
			.map(
				({ title, visitor, isIdle, id }) =>
					`${id === panel?.id ? `[${title}]` : title}${visitor ? " (red dot, hover: Someone is on their way here)" : isIdle ? " (black dot, hover: Nothing is under way here, and something could be)" : ""}`,
			)
			.join(" | ")}`,
	);
	if (panel?.visitor)
		lines.push(
			`${panel.visitor.name}, at the door in ${formatDuration(panel.visitor.secondsLeft)}. ${panel.visitor.detail}${` How close to killing you: bar ${Math.round(panel.visitor.closeness * 100)}% full${panel.visitor.reach < 1 ? `, and a red mark at ${Math.round(panel.visitor.reach * 100)}% (hover: The most anyone can reach for now)` : ""}.`}`,
		);
	if (panel?.intro) lines.push(panel.intro);
	if (panel?.actions.some(({ buyTimes }) => buyTimes !== undefined)) lines.push(`(buying ${session.buyAmount} at a time)`);

	let number = 0;
	let group: string | undefined;
	for (const action of panel?.actions ?? []) {
		if (action.group && action.group !== group) lines.push("", `-- ${action.group} --`);
		group = action.group;
		const count = [action.ownedLabel, action.limit === undefined ? action.owned : `${action.owned ?? 0} of ${action.limit}`]
			.filter(Boolean)
			.join(" ");
		lines.push(
			"",
			`${++number}. ${action.id === session.newActionId ? "NEW: " : ""}${action.title}${(action.buyTimes ?? 1) > 1 ? ` x${action.buyTimes}` : ""}  ${count}${action.isAvailable ? "" : "  [greyed out]"}`,
		);
		lines.push(`   ${action.detail}`);
		if (action.effect) lines.push(`   ${action.effect}`);
		for (const gain of action.gains ?? []) {
			const { before, after } = formatGain(gain);
			lines.push(`   ${gain.label} ${before} to ${after}`);
		}
		if (action.costs.length > 0)
			lines.push(
				`   Costs ${action.costs.map(({ amount, name, isAffordable }) => `${formatAmount(amount)} ${name}${isAffordable ? "" : " (red)"}`).join(", ")}`,
			);
		if (action.blockedReason) lines.push(`   (red) ${action.blockedReason}`);
		if (action.secondsLeft !== undefined) lines.push(`   ${formatDuration(action.secondsLeft)} left`);
		if (action.repeat) lines.push(`${++number}. Repeat ${action.title}: ${action.repeat.isOn ? "on" : "off"}`);
	}
	if (view.rumour) lines.push("", view.rumour);
}

console.log(lines.join("\n"));
session.game = serializeGame(game);
writeFileSync(file, JSON.stringify(session));
