import type { IconId } from "#/engine/view.ts";

export type FamilyId = "varo" | "sanni" | "bell";

// swing: one blow, their sword against his arm. breath: rounds, for as long as they can breathe. arrows: twelve shots
export type FightRule = "swing" | "breath" | "arrows";

// lines are told in order, one each time, and then no more
export type Ending = { title: string; lines: string[] };

export type Family = {
	id: FamilyId;
	rule: FightRule;
	icon: IconId;
	name: string;
	// what one of them is
	kind: string;
	getVisitorName: (generation: number) => string;
	arrivals: string[];
	// what their letters look like, for when every line has been told
	envelope: string;
	// said when a visitor who was sent home comes back
	returns: string[];
	// how he lets them do their worst, from the least to the most they can do
	endings: (Ending & { from: number })[];
};

const ORDINALS: Record<number, string> = { 2: "second", 3: "third" };

const getListedName = (names: string[], familyName: string) => (generation: number) => {
	const count = Math.floor(generation / names.length) + 1;
	return `${names[generation % names.length]} ${familyName}${count > 1 ? `, the ${ORDINALS[count] ?? `${count}th`} of that name` : ""}`;
};

export const FAMILIES: Family[] = [
	{
		id: "varo",
		rule: "swing",
		icon: "raisedSword",
		name: "the Varo",
		kind: "swordsmith",
		getVisitorName: getListedName(["Kesh", "Odai", "Miru", "Tanso", "Hadei", "Ruka"], "Varo"),
		envelope: "There is soot on the envelope, and a thumbprint in it.",
		arrivals: [
			"{name} kicked the door, which was open, and fell through it, sword first.",
			"{name} knocked, waited to be let in, and then remembered why they had come.",
			"{name} tripped on the top step, got up, and made it into a bow.",
			"{name} came in backwards, to guard the rear.",
			"{name} walked in, looked around, and said that it was smaller than in the stories.",
		],
		returns: [
			"{name} opened the door this time, walked through it, and looked pleased.",
			"{name} is back, and nodded to you, the way people do at work.",
		],
		endings: [
			{
				from: 0,
				title: "They did their best",
				lines: [
					"You stood quite still. {name} swung as hard as they could, and your arm came up by itself and knocked the sword away. You said it was a good swing, to be polite. They went home to practise.",
					"{name} swung, and your arm knocked the sword away again. You had a word with your arm afterwards.",
				],
			},
			{
				from: 0.25,
				title: "Through the wall",
				lines: [
					"{name} swung, and you went through a wall. For a moment you lay in the plaster and thought: go on. They stopped to ask if you were all right. That was their mistake, and it was a kind one. They went home limping, and proud.",
					"{name} put you through a wall. You lay there and looked at the ceiling. It needs painting.",
					"{name} knocked you down the back stairs. You counted them on the way.",
				],
			},
			{
				from: 0.65,
				title: "Nearly",
				lines: [
					"You were on one knee with {name}'s sword at your neck, and it was so quiet. Then your hand moved. You didn't tell it to. They walked out on their own feet, and looked back twice.",
					"{name} had you on the floor, and lifted the sword, and you thought about lunch, and that you wouldn't need any. Then your hand moved.",
					"{name}'s sword stopped a finger's width from you, because your hand was holding it. You both looked at the hand.",
				],
			},
		],
	},
	{
		id: "bell",
		rule: "breath",
		icon: "fist",
		name: "the Bell",
		kind: "monk",
		getVisitorName: (generation) => `${generation % 2 === 0 ? "Sister" : "Brother"} Number ${41 + generation}`,
		envelope: "It is on the back of a prayer, in very neat writing.",
		arrivals: [
			"{name} bowed, took off both sandals, set them neatly side by side, and hit you.",
			"{name} waited until you had finished your tea, and hit you.",
			"{name} hit you, and then remembered to bow.",
			"{name} bowed to you, to the door and to the cat, in that order.",
		],
		returns: [
			"{name} bowed, a little stiffly, took off both sandals, and hit you somewhere new.",
			"{name} is back, and asked after your ribs before starting on them.",
		],
		endings: [
			{
				from: 0,
				title: "Out of breath",
				lines: [
					"{name} hit you as often as they could, which wasn't often. Then they had to sit down on the step. You brought them some water, and pretended that it was poisoned.",
					"{name} had to stop and lean on you. You stood still for as long as they needed.",
				],
			},
			{
				from: 0.25,
				title: "Black and blue",
				lines: [
					"{name} kept going, round after round, patiently, like somebody beating a carpet. When they had no breath left they bowed, and you bowed back, and something in your ribs clicked.",
					"{name} worked their way down one side of you and up the other. It was very thorough.",
					"{name} hit you for most of the morning. You had to be helped up, and enjoyed it.",
				],
			},
			{
				from: 0.65,
				title: "The long fight",
				lines: [
					"{name} hit you until the candles went out, and then some more in the dark. You were on the floor. You could hear them breathing, and then you could hear that they had nothing left. They cried a little, from being so close. So did you.",
					"{name} fought you until it got light. Neither of you could stand. You sat with your backs together until one of you could.",
					"{name}'s last blow stopped your heart. You both waited. It started again, by itself, like a bad habit.",
				],
			},
		],
	},
	{
		id: "sanni",
		rule: "arrows",
		icon: "bow",
		name: "the Sanni",
		kind: "archer",
		getVisitorName: getListedName(["Ilo", "Peha", "Nemi", "Suro", "Anwei", "Tolu"], "Sanni"),
		envelope: "It came in through the window, tied to an arrow.",
		arrivals: [
			"{name} has stopped at the door, and climbed the big tree beside it. You have sat down by the window with a book.",
			"{name} is up on the stable roof. A pigeon has sat down on the bow, and everyone is waiting for it to leave.",
			"{name} has brought a cushion for the branch. You've turned your chair round, for better light.",
			"{name} is behind the hedge. The hedge is quite small.",
		],
		returns: [
			"{name} is in a different tree. They waved. You pretended not to see.",
			"{name} is back in the first tree. It has started to suit them.",
		],
		endings: [
			{
				from: 0,
				title: "Twelve arrows",
				lines: [
					"{name} shot well. It wasn't their fault. The bookshelf was hit, and the teapot, and a portrait of you, which was improved by it.",
					"{name} got the teapot again. It had only just been mended.",
				],
			},
			{
				from: 0.25,
				title: "Like a pincushion",
				lines: [
					"{name} hit you, and you turned a page, so as not to give yourself away. When it got dark they climbed down and went home. You pulled the arrows out one by one, and kept them.",
					"{name} hit you, and you turned the page. You have a drawer for the arrows now.",
					"{name} hit you in the middle of a very good chapter. You read the last line of it twice.",
				],
			},
			{
				from: 0.65,
				title: "A very good shot",
				lines: [
					"The last of {name}'s arrows went in just beside your heart. You sat and waited, and thought about the garden. After a while it was clear that you were going to be all right. You were sorry, and you finished the chapter.",
					"{name}'s last arrow went through your heart. You looked down at it. It was the right place. It just wasn't enough.",
					"{name} hit you eleven times, and put the last one through the book. You'll never know how it ends.",
				],
			},
		],
	},
];

export type StanceId = "terrible" | "gentle" | "mercy";

// learned is what the family keeps from the fight, in points of closeness out of a hundred
// calm is what it takes off full suspicion, and far less off a little
export const STANCES: { id: StanceId; icon: IconId; title: string; suspicion: number; calm?: number; learned: number }[] = [
	{ id: "terrible", icon: "raisedSword", title: "End it quickly", suspicion: 0, calm: 0.4, learned: 0 },
	{ id: "gentle", icon: "sheathedSword", title: "Let them do their worst", suspicion: 0.02, learned: 0 },
	{ id: "mercy", icon: "openHand", title: "Show them how to beat you", suspicion: 0.05, learned: 10 },
];

export const FIRST_FIGHT = "They can't win this one. There is still far too much of you. What you can choose is what comes out of it.";

export const QUICK_END: Ending = {
	title: "It was over before the tea",
	lines: [
		"{name} came at you, and you moved one hand, the way you'd move a curtain. The court cheered. There is one more grave on the hill. You chose a spot with a view. You always do.",
		"It took one hand. You didn't sit down again for a while. The hill has another grave.",
		"You were quick, so that {name} wouldn't have time to be afraid.",
	],
};

export const SCARED_OFF: Ending = {
	title: "They ran",
	lines: [
		"You stood up. That was all. {name} dropped everything and ran down a thousand steps without touching most of them. You had their things sent on after them.",
		"You stood up slowly, and {name} was gone before you'd finished.",
	],
};

export const SHOWN_HOW: Ending = {
	title: "A page of notes",
	lines: [
		"You showed {name} how you stand, and where you're slow. You said you were gloating. They listened very hard, and went home with a page of notes. A few people in the court had listened too.",
		"You showed {name} the foot you lean on. They drew a little picture of it.",
		"You went through it again, slowly, with {name} holding the sword. You said that it was a trap. They thanked you for the trap.",
	],
};
