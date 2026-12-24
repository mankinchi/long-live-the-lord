import type { Game } from "#/engine/state.ts";
import type { IconId } from "#/engine/view.ts";

export type SceneChoice = {
	id: string;
	icon: IconId;
	title: string;
	detail: string;
	// both shares are of the brazier's size: embers lost for good, and embers for the brazier
	giveShare?: number;
	embersShare?: number;
	soldiers?: number;
	suspicion?: number;
	message: string;
};

export type Scene = { id: string; isReached: (game: Game) => boolean; title: string; text: string; choices: SceneChoice[] };

// each plays once in a whole game, in this order when several are due
export const SCENES: Scene[] = [
	{
		id: "goose",
		isReached: ({ run }) => run.fights >= 2,
		title: "A goose",
		text: "A goose has walked into the great hall and sat down in front of the throne. The guards are waiting for you to do something to it. It's looking at you the way nobody has looked at you since the old king's mother.",
		choices: [
			{
				id: "stay",
				icon: "goose",
				title: "Let it stay",
				detail: "You feel lighter. Word will get about.",
				giveShare: 0.6,
				suspicion: 0.03,
				message: "The goose stays. It has been given a rank by mistake, and nobody dares correct it.",
			},
			{
				id: "shout",
				icon: "shout",
				title: "Shout at it",
				detail: "The court is reassured. The goose is not.",
				suspicion: -0.04,
				message: "You shout at the goose. It shouts back. The court agrees that it was a draw, and never speaks of it.",
			},
		],
	},
	{
		id: "wedding",
		isReached: ({ run }) => (run.uses["road:quarry"] ?? 0) >= 3 && run.fights >= 1,
		title: "An invitation",
		text: "One of the soldiers you sent to the quarry is getting married. He has written to ask if the lord would come. Then he has crossed that out and written that the lord needn't trouble. Then he has sent it anyway.",
		choices: [
			{
				id: "present",
				icon: "giftBox",
				title: "Send a present",
				detail: "Far too large a present.",
				giveShare: 1,
				message: "You send the present. It takes four horses. They have had to build the house around it.",
			},
			{
				id: "attend",
				icon: "wideHat",
				title: "Go, and stand at the back",
				detail: "In a hat. Some of the guests will follow you home.",
				soldiers: 8,
				suspicion: 0.04,
				message: "You stood at the back in a hat. Everyone knew. They saved you a piece of cake, and eight of them walked home with you.",
			},
		],
	},
	{
		id: "hill",
		isReached: ({ run }) => run.fights >= 5,
		title: "The hill, at night",
		text: "You can't sleep, which is usual, so you walk up to the stones. There are more than you'd have said. Someone has been leaving a persimmon at each one. You had thought nobody else came up here.",
		choices: [
			{
				id: "sit",
				icon: "gravestone",
				title: "Sit with them until morning",
				detail: "You talk. You tell them how close they came.",
				giveShare: 1.2,
				suspicion: 0.03,
				message: "You sat on the hill until it was light. Your knees hurt. They have never done that before.",
			},
			{
				id: "guard",
				icon: "persimmon",
				title: "Find out who has been here",
				detail: "They ought to be told somebody saw.",
				suspicion: -0.06,
				message:
					"It was Omu, your steward. He says that somebody ought to. You agree. Neither of you says anything else, all the way down.",
			},
		],
	},
	{
		id: "question",
		isReached: ({ run }) => run.unlocks.court !== undefined && run.suspicion >= 0.62,
		title: "Ishe has a question",
		text: "'For the record,' says Ishe, who keeps the chronicle, pen ready. 'Is my lord happy?' The room is very still. It is not the sort of thing anyone asks. She has asked it in the voice she uses for harvest figures.",
		choices: [
			{
				id: "yes",
				icon: "brush",
				title: "'Write yes.'",
				detail: "She writes it. The court breathes out.",
				suspicion: -0.08,
				message: "She wrote 'yes'. She pressed so lightly that it hardly left a mark.",
			},
			{
				id: "silence",
				icon: "inkBlot",
				title: "Say nothing for a while",
				detail: "Something in you lets go. She sees it.",
				suspicion: 0.06,
				giveShare: 1,
				message: "You said nothing. She waited, then blotted the empty line with great care, and turned the page.",
			},
		],
	},
	{
		id: "mirror",
		isReached: ({ run }) => run.peakShed >= 60_000,
		title: "Your reflection is late",
		text: "This morning you moved, and the man in the mirror followed a moment afterwards. He looked tired. He looked, for the first time, like somebody who might have had a name.",
		choices: [
			{
				id: "greet",
				icon: "mirror",
				title: "Say good morning",
				detail: "It's only polite.",
				embersShare: 1,
				message: "You said good morning. He said it back, a little late. It was the best conversation of the week.",
			},
			{
				id: "cover",
				icon: "coveredMirror",
				title: "Cover the mirror",
				detail: "Before a servant sees.",
				suspicion: -0.05,
				message: "You covered the mirror. The servants took it for a new and worse kind of menace, and dusted around it.",
			},
		],
	},
	{
		id: "ambassador",
		isReached: ({ run }) => run.peakShed >= 400_000,
		title: "The ambassador's daughter",
		text: "The ambassador has brought his daughter, who is six. She asks if you're the one who can't die. The ambassador goes white. You say yes. She thinks it over. 'That's not fair,' she says, and she means on you.",
		choices: [
			{
				id: "agree",
				icon: "button",
				title: "'No,' you say. 'It isn't.'",
				detail: "Nobody has ever put it so well.",
				giveShare: 1.5,
				suspicion: 0.04,
				message: "She gave you a button, in case it helped. It is in your sleeve. You check on it more often than on the treasury.",
			},
			{
				id: "growl",
				icon: "paw",
				title: "Growl, but gently",
				detail: "She laughs. The ambassador tells everyone it was a growl.",
				suspicion: -0.06,
				message: "You growled. She growled back. The treaty was signed within the hour.",
			},
		],
	},
	{
		id: "stairs",
		isReached: ({ run }) => run.peakShed >= 1_300_000,
		title: "Out of breath",
		text: "You climbed from the gate to the hall today, and at the top you had to stop. You stood with one hand on the wall, breathing. It took you a moment to work out what was happening. Then you went down and did it again.",
		choices: [
			{
				id: "again",
				icon: "steps",
				title: "And again",
				detail: "Your legs shake. It's marvellous.",
				giveShare: 2,
				suspicion: 0.04,
				message: "Four times. By the last one your legs shook. You haven't been so pleased with anything in years.",
			},
			{
				id: "rest",
				icon: "hills",
				title: "Sit on the top step",
				detail: "It has a very good view. You'd forgotten.",
				suspicion: -0.03,
				embersShare: 1,
				message: "You sat on the top step until dusk. Somebody brought a blanket, and pretended to be delivering it elsewhere.",
			},
		],
	},
];
