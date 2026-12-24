import type { Effect } from "#/engine/effects.ts";

export const FIRST_POWER = 1_000_000_000_000;
// a year of terror leaves people more afraid of him, and him that much stronger
export const POWER_AFTER_TERROR = 5;
export const POWER_IN_AN_EMBER = 10;

// how near anyone can get to killing him: this much from the start, and this much more for every milestone he passes
export const FIRST_REACH = 0.2;
export const REACH_PER_MILESTONE = 0.05;
// only a lord with nothing left can lose
export const MOST_REACH = 0.95;

// said while his power is 0 and nobody can take the last step yet
export const NOTHING_LEFT =
	"Your power is all gone, and your hand still moves by itself. It isn't time yet. You can still show the families how to beat you, or stop hiding it in the Court and start over with all that you've learned.";

export type Milestone = {
	id: string;
	// how much power has to be gone, or what share of all he started with
	at: { lost: number } | { share: number };
	title: string;
	// what will happen, told before it does
	ahead: string;
	// told as news once it has, when no story tells it
	news?: string;
	effects: Effect[];
};

const HARDER_BLOWS: Effect[] = [{ stat: "soldierYield", multiply: 1.25 }];
const DEEPER_SIGHS: Effect[] = [{ stat: "sighYield", multiply: 1.5 }];
const HEAVIER_EMBERS: Effect[] = [{ stat: "emberValue", multiply: 1.1 }];

export const MILESTONES: Milestone[] = [
	{
		id: "bruise",
		at: { lost: 300 },
		title: "The first bruise",
		ahead: "an ordinary soldier will be able to hurt you, a little.",
		effects: [],
	},
	{
		id: "badHabits",
		at: { lost: 2500 },
		title: "A bad back",
		ahead: "you will be weak enough to pick up bad habits, and bad habits make you weaker still.",
		effects: [],
	},
	{
		id: "stillGround",
		at: { lost: 25_000 },
		title: "Still ground",
		ahead: "the ground will stop shaking when you walk, and people will dare to travel again.",
		effects: [],
	},
	{
		id: "rumour",
		at: { lost: 150_000 },
		title: "Word gets out",
		ahead: "people will hear that you can be hurt, and one of them will do something about it.",
		effects: [],
	},
	{
		id: "tired",
		at: { lost: 450_000 },
		title: "Tired eyes",
		ahead: "your court will see how tired you are, and offer to help.",
		effects: [],
	},
	{
		id: "unafraid",
		at: { lost: 2_500_000 },
		title: "Nobody flinches",
		ahead: "the best of the soldiers will stop being afraid of you.",
		effects: [],
	},
	{
		id: "greyHair",
		at: { lost: 10_000_000 },
		title: "A grey hair",
		ahead: "you will find a grey hair, and every sigh will give 1.5 times as many embers.",
		news: "You found a grey hair and showed it to everyone. Every sigh gives 1.5 times as many embers.",
		effects: DEEPER_SIGHS,
	},
	{
		id: "slowMirror",
		at: { lost: 40_000_000 },
		title: "A slow reflection",
		ahead: "you will be slower than your own reflection, and everyone in the yard will hit a quarter harder.",
		news: "Even your reflection is faster than you now. Everyone in the yard hits a quarter harder.",
		effects: HARDER_BLOWS,
	},
	{
		id: "plainMan",
		at: { lost: 120_000_000 },
		title: "Somebody's grandfather",
		ahead: "a stranger will take you for an ordinary old man, and every sigh will give 1.5 times as many embers.",
		news: "A stranger offered you a seat today. Every sigh gives 1.5 times as many embers.",
		effects: DEEPER_SIGHS,
	},
	{
		id: "breathless",
		at: { lost: 400_000_000 },
		title: "Out of breath",
		ahead: "one flight of steps will wind you, and everyone in the yard will hit a quarter harder.",
		news: "One flight of steps winds you now. Everyone in the yard hits a quarter harder.",
		effects: HARDER_BLOWS,
	},
	{
		id: "coldHands",
		at: { lost: 1_200_000_000 },
		title: "Cold hands",
		ahead: "you will feel the cold, and every sigh will give 1.5 times as many embers.",
		news: "Your hands are cold. You keep holding them out for people to feel. Every sigh gives 1.5 times as many embers.",
		effects: DEEPER_SIGHS,
	},
	{
		id: "oldName",
		at: { lost: 4_000_000_000 },
		title: "Somebody else's face",
		ahead: "you will stop looking like your own portraits, and everyone in the yard will hit a quarter harder.",
		news: "A new servant asked your portrait where the lord was. Everyone in the yard hits a quarter harder.",
		effects: HARDER_BLOWS,
	},
	{
		id: "loudClock",
		at: { share: 0.012 },
		title: "A loud clock",
		ahead: "you will notice the clock in the hall for the first time, and every sigh will give 1.5 times as many embers.",
		news: "There is a clock in the hall. It has been there all along, and today you heard it. Every sigh gives 1.5 times as many embers.",
		effects: DEEPER_SIGHS,
	},
	{
		id: "smallShadow",
		at: { share: 0.04 },
		title: "A smaller shadow",
		ahead: "your shadow will be the size of a person's, and everyone in the yard will hit a quarter harder.",
		news: "Your shadow used to reach the far wall. Now it stops at your feet, like anyone's. Everyone in the yard hits a quarter harder.",
		effects: HARDER_BLOWS,
	},
	{
		id: "tenth",
		at: { share: 0.1 },
		title: "A tenth gone",
		ahead: "a tenth of you will be gone, and every ember will take a tenth more power with it.",
		news: "A tenth of you is gone. Every ember takes a tenth more power with it.",
		effects: HEAVIER_EMBERS,
	},
	{
		id: "quarterGone",
		at: { share: 0.25 },
		title: "A quarter gone",
		ahead: "a quarter of you will be gone, and every ember will take a tenth more power with it.",
		news: "A quarter of you is gone. Every ember takes a tenth more power with it.",
		effects: HEAVIER_EMBERS,
	},
	{
		id: "halfGone",
		at: { share: 0.5 },
		title: "Half gone",
		ahead: "half of you will be gone, and every ember will take a tenth more power with it.",
		news: "Half of you is gone. Every ember takes a tenth more power with it.",
		effects: HEAVIER_EMBERS,
	},
	{
		id: "nothingLeft",
		at: { share: 1 },
		title: "Nothing left",
		ahead: "there will be nothing left to protect you.",
		news: NOTHING_LEFT,
		effects: [],
	},
];
