import { FAMILIES } from "#/content/families.ts";
import { getSoldierCost, hasUnlocked } from "#/engine/formulas.ts";
import type { Game } from "#/engine/state.ts";
import type { IconId } from "#/engine/view.ts";

export type Story = { icon: IconId; title: string; text: string | ((game: Game) => string) };

export type Unlock = {
	id: string;
	isReached: (game: Game) => boolean;
	// shown while this is the next thing to find
	rumour?: string;
	// when the rumour makes sense, if that is later than the start
	isRumoured?: (game: Game) => boolean;
	// told in a window of its own, the first time in a whole game; the unlock waits for it
	story?: Story;
};

const hasReset = ({ legacy }: Game) => legacy.resets > 0;
const countTrips = ({ run }: Game, roadId: string) => run.uses[`road:${roadId}`] ?? 0;

const FAMILY_ICONS: Record<string, IconId> = { bell: "bell", sanni: "heavyEye" };

const FAMILY_UNLOCKS = FAMILIES.filter(({ story }) => story).map(({ id, story }): Unlock => ({
	id: `family:${id}`,
	isReached: ({ run }) => run.visitor?.familyId === id && run.visitor.remaining > 0,
	story: { icon: FAMILY_ICONS[id] ?? "soldier", ...story! },
}));

// in the order they should be told when several are ready
export const UNLOCKS: Unlock[] = [
	{
		id: "barracks",
		isReached: ({ run, legacy }) => legacy.resets > 0 || run.gathered >= 30,
		rumour: "Below the window, forty people are standing in rows with nothing to do.",
		story: {
			icon: "soldier",
			title: "The soldiers in the yard",
			text: (game) =>
				`Forty people stand in rows below the window, waiting for a war you can't be bothered to have. Give one ${getSoldierCost(game)} embers and they grow stronger. Then every morning they drill against you, and each blow knocks a few more embers loose. It's the closest thing you have to exercise.\n\nTrain soldiers in the Barracks. Each one works embers loose every second, without you having to sigh. When the brazier fills up too fast, build a wider one at the Throne.`,
		},
	},
	{
		id: "sabotage",
		isReached: ({ run }) => run.stock.soldiers >= 3,
		rumour: "It would be easier if you weren't sitting up so straight.",
		story: {
			icon: "tiltedCrown",
			title: "An inside job",
			text: "You have been very good at this for a very long time. Good posture, good form, perfect attendance. It's what keeps you alive. Nobody else in the castle is in a position to undermine you, so it will have to be you.\n\nSabotage yourself at the Throne. Each piece of sabotage is bought once, with embers, and shows what it changes.",
		},
	},
	{
		id: "roads",
		isReached: ({ run }) => run.stock.soldiers >= 12,
		rumour: "A dozen soldiers would be enough to send a few of them somewhere.",
		story: {
			icon: "signpost",
			title: "Somewhere else",
			text: "The yard is getting crowded. Two valleys over there's an old quarry, where nobody has dug since the last war you won by looking at it. You want the iron. You don't know what for yet, which is exciting in itself.\n\nSend a party from the Roads. Most of them come back. A few meet somebody and stay, and you wouldn't dream of stopping them. The rest of the yard drills on while they're away.",
		},
	},
	{
		id: "workshop",
		isReached: (game) => countTrips(game, "quarry") > 0,
		rumour: "There is an old workshop under the east stair. All it lacks is iron.",
		story: {
			icon: "key",
			title: "The key in your pocket",
			text: "The iron came by cart. Under the east stair is a workshop you haven't opened in a century, and the key was in your pocket. It has always been in your pocket. You were a good smith, once. An honest sword in the right hands might do what a thousand enchanted ones couldn't.\n\nTurn iron into blades in the Workshop.",
		},
	},
	{ id: "material:iron", isReached: (game) => hasUnlocked(game, "workshop") },
	{
		id: "stair",
		isReached: (game) => (game.run.uses["make:blade"] ?? 0) > 0 || game.run.seconds >= (hasReset(game) ? 240 : 900),
		rumour: "A good blade ought to belong to someone.",
		story: {
			icon: "steps",
			title: "Someone is climbing the stair",
			text: "A thousand steps down, a figure with a bundle on their back has started to climb. The Varo made swords for you, long ago, until the good iron ran out. Now one of them is coming here to kill you. The court calls these people visitors. You have put on a clean robe.\n\nThe Stair shows how far they've come. Whatever you leave on the path, they'll find and use, and they'll get closer to managing it.",
		},
	},
	{
		id: "suspicion",
		isReached: ({ run }) => run.visitor !== null,
		story: {
			icon: "heavyEye",
			title: "Are you feeling well, my lord?",
			text: "The court loves you. That's the difficulty. If they knew that you wanted to lose, they would stop you, kindly, with soup. So they mustn't know. But they notice when you're gentle, and they notice when you're weak.\n\nThat is suspicion. It creeps up by itself, and faster the weaker you get. At 100% they will beg you to be your old self again, and you'll have to gather all your power back and start over.",
		},
	},
	...FAMILY_UNLOCKS,
	{
		id: "monastery",
		isReached: (game) => hasUnlocked(game, "roads") && game.run.fights >= 1,
		story: {
			icon: "bell",
			title: "Out of breath",
			text: "The visitor was wheezing before they reached the door. It's a thousand and one steps, and nobody thinks about their lungs. There is a herb for that, moonwort. It grows beside the lake that drowned the monastery.\n\nThe Roads now go to the monastery as well.",
		},
	},
	{
		id: "habits",
		isReached: (game) => hasUnlocked(game, "sabotage") && game.run.fights >= 2,
		rumour: "You keep going over the fight. Your hand moved by itself.",
		isRumoured: ({ run }) => run.fights >= 1,
		story: {
			icon: "teacup",
			title: "Three bad habits",
			text: "You've been going over the fight. Your sword arm moved on its own. Your eye caught everything. Nothing that landed hurt. Three things are keeping you alive, and every one of them is only a habit.\n\nThere is a second kind of sabotage at the Throne now. Each habit you neglect lowers your guard against one kind of visitor: those with swords, those with bows, or those with fists.",
		},
	},
	{
		id: "court",
		isReached: ({ run }) => run.fights >= 1 && run.peakShed >= 500,
		rumour: "An old man has been standing outside the door with a timetable.",
		story: {
			icon: "hourglass",
			title: "The court would like to help",
			text: "Omu, your steward, is outside the door with a timetable. He's older than some of the hills, and he has noticed that you're tired. They would all like to take something off your hands. It's the most dangerous thing that has happened all year.\n\nAppoint officers in the Court. Each one does a job for you, and each is one more pair of eyes: suspicion grows faster while they're here. You can send them on leave whenever you like.",
		},
	},
	{
		id: "material:moonwort",
		isReached: (game) => hasUnlocked(game, "workshop") && hasUnlocked(game, "stair") && countTrips(game, "monastery") > 0,
		story: {
			icon: "sprig",
			title: "Moonwort",
			text: "It smells like a wet library. Boiled for long enough, it keeps a person on their feet for an hour longer than is sensible. You tried some. It tasted of being nine years old and ill.\n\nBrew moonwort into tonics in the Workshop. A visitor who finds one on the Stair lasts longer, and breaks one more room if you let them.",
		},
	},
	{
		id: "appearances",
		isReached: (game) => hasUnlocked(game, "court") && game.run.suspicion >= 0.12,
		rumour: "The servants have started to whisper kindly.",
		story: {
			icon: "demonMask",
			title: "Soup",
			text: "A servant has brought you soup. Nobody asked them to. So it has begun. You will have to be frightening at someone, and soon, for everybody's sake.\n\nAppearances, in the Court, bring suspicion down. Each kind works a little less well every time you use it.",
		},
	},
	{
		id: "village",
		isReached: (game) => hasUnlocked(game, "roads") && game.run.fights >= 2,
		rumour: "One more visitor, and someone will need a map.",
		isRumoured: ({ run }) => run.fights >= 1,
		story: {
			icon: "house",
			title: "Lost",
			text: "The last visitor took a wrong turn at the pantry and fought a coat stand for some minutes. They were very brave about it. What they needed was a map. For a map you need paper, and there's a village that makes nothing else.\n\nThe Roads now go to the paper village as well.",
		},
	},
	{
		id: "material:paper",
		isReached: (game) => hasUnlocked(game, "workshop") && hasUnlocked(game, "stair") && countTrips(game, "village") > 0,
		story: {
			icon: "paper",
			title: "Good paper",
			text: "Pressed, and tied with string. You had forgotten the sound it makes. You could draw this castle with your eyes shut: every door, every turning, the one loose stair.\n\nDraw maps in the Workshop. A visitor who finds one on the Stair won't waste time on the outer rooms. They'll head straight for the library and the great hall.",
		},
	},
	{
		id: "laws",
		isReached: (game) => hasUnlocked(game, "material:paper") && countTrips(game, "village") > 1,
		rumour: "With enough paper, a person could make a law.",
		isRumoured: (game) => hasUnlocked(game, "material:paper"),
		story: {
			icon: "scroll",
			title: "You can still make laws",
			text: "You wrote 'more tea' on a scrap of the good paper, and by noon it was being enforced. It turns out that you can still make laws. You had meant to be more careful with that.\n\nIssue an edict at the Law, for paper. Only one can stand at a time. Each gives you something, and takes something away.",
		},
	},
	{
		id: "border",
		isReached: (game) => hasUnlocked(game, "roads") && game.run.suspicion >= 0.3,
		story: {
			icon: "banner",
			title: "Drums",
			text: "Your captain suggests a march along the border, with drums and a great many flags. It won't achieve anything. That isn't what it's for. Nothing settles a frightened court like frightening someone else.\n\nThe Roads now include a border march. It brings no goods home, but suspicion falls when it returns.",
		},
	},
	{
		id: "slip",
		isReached: (game) => hasUnlocked(game, "court") && game.run.suspicion >= 0.5,
		rumour: "They watch you now. Lovingly.",
		story: {
			icon: "droplet",
			title: "You could just stop",
			text: "Everyone is being so careful with you. Doors are held. Voices drop. It occurs to you that you don't have to go on pretending. If they find out, you go back to the beginning, but you would go back knowing how it's done.\n\nIn the Court you can now let something slip. It raises suspicion, for when you'd rather this year were over.",
		},
	},
	{ id: "end", isReached: hasReset, rumour: "It is only a matter of time before somebody says something." },
];
