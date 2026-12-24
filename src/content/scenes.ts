import type { Effect } from "#/engine/effects.ts";
import type { Game } from "#/engine/state.ts";
import type { IconId } from "#/engine/view.ts";

export type SceneChoice = {
	id: string;
	icon: IconId;
	title: string;
	detail: string;
	// embers that come out of him, in seconds of what he loses now
	emberSeconds?: number;
	soldiers?: number;
	suspicion?: number;
	// what it changes for the rest of the run
	effects?: Effect[];
	message: string;
};

export type Scene = { id: string; isReached: (game: Game) => boolean; title: string; text: string; choices: SceneChoice[] };

// each plays once in a whole game, in this order when several are due
export const SCENES: Scene[] = [
	{
		id: "wedding",
		isReached: ({ run }) => (run.uses["road:quarry"] ?? 0) >= 12,
		title: "An invitation",
		text: "One of the soldiers met a potter on the way to the quarry, and stayed. They're getting married. The soldier has written to ask whether you would come. Then that has been crossed out, and it says that you needn't trouble. Then it has been sent anyway.",
		choices: [
			{
				id: "present",
				icon: "giftBox",
				title: "Send a present",
				detail: "You spend the afternoon choosing it, and sigh the whole time.",
				emberSeconds: 60,
				message: "The present took four horses. They have had to build the house around it.",
			},
			{
				id: "attend",
				icon: "wideHat",
				title: "Go, and stand at the back",
				detail: "Ten of the guests will follow you home, and bring their own beds.",
				soldiers: 10,
				suspicion: 0.02,
				message: "You stood at the back in a hat. Everyone knew. They saved you a piece of cake.",
			},
		],
	},
	{
		id: "goose",
		isReached: ({ run }) => run.fights >= 3,
		title: "A goose",
		text: "Somebody left the gate open for the last visitor, and a goose has walked in and sat down in front of the throne. Everyone else in this room is afraid of you. The goose isn't. The guards are waiting to see what you will do about it.",
		choices: [
			{
				id: "stay",
				icon: "goose",
				title: "Let it stay",
				detail: "The soldiers will have to drill in front of it. Nobody wants to look bad in front of a goose.",
				effects: [{ stat: "soldierYield", multiply: 1.1 }],
				suspicion: 0.02,
				message: "The goose is staying. It has been made a corporal by mistake, and nobody dares to correct it.",
			},
			{
				id: "shout",
				icon: "shout",
				title: "Shout at it",
				detail: "The court will be glad to hear you shouting.",
				suspicion: -0.05,
				message: "You shouted at the goose. It shouted back. The court has agreed that it was a draw.",
			},
		],
	},
	{
		id: "hill",
		isReached: ({ run }) => run.fights >= 6,
		title: "The hill, at night",
		text: "You couldn't sleep after the fight, so you walked up to the graves on the hill. Four hundred years of people came to kill you, and that is where they are. Somebody has left a fresh persimmon on every stone. You had thought that nobody else came up here.",
		choices: [
			{
				id: "sit",
				icon: "gravestone",
				title: "Sit with them until morning",
				detail: "You tell them how close they came. You'll be sighing about it for weeks.",
				effects: [{ stat: "sighYield", multiply: 1.25 }],
				suspicion: 0.02,
				message: "You sat on the hill until it was light. Your knees hurt afterwards. They have never done that before.",
			},
			{
				id: "guard",
				icon: "persimmon",
				title: "Wait, and see who it is",
				detail: "Whoever it is will keep quiet about it, and speak up for you.",
				suspicion: -0.05,
				message:
					"It was Omu, your steward, with a basket. 'Somebody ought to,' said Omu. Neither of you said anything else, all the way down.",
			},
		],
	},
	{
		id: "question",
		isReached: ({ run }) => run.officers.ishe === 0 && run.suspicion >= 0.5,
		title: "A question for the record",
		text: "Ishe has a question, for the history. 'For the record,' says Ishe, pen ready. 'Is my lord happy?' The room goes very still. Nobody asks that. It was asked in the voice that Ishe uses for harvest figures.",
		choices: [
			{
				id: "yes",
				icon: "brush",
				title: "'Write down yes.'",
				detail: "The court breathes out.",
				suspicion: -0.06,
				message: "Ishe wrote 'yes', and pressed so lightly that it hardly left a mark.",
			},
			{
				id: "silence",
				icon: "inkBlot",
				title: "Say nothing for a while",
				detail: "Something in you lets go. Everyone sees it.",
				suspicion: 0.04,
				emberSeconds: 90,
				message: "You said nothing. Ishe waited, then blotted the empty line with great care, and turned the page.",
			},
		],
	},
	{
		id: "mirror",
		isReached: ({ run }) => run.lost >= 40_000_000,
		title: "Your reflection is early",
		text: "You went to the mirror this morning, and your reflection was already there. That is how slow you've become. It looked tired. It looked, for the first time, like somebody who might once have had a name.",
		choices: [
			{
				id: "greet",
				icon: "mirror",
				title: "Say good morning",
				detail: "It's only polite. A little more of you goes with every ember afterwards.",
				effects: [{ stat: "emberValue", multiply: 1.1 }],
				suspicion: 0.02,
				message: "You said good morning. It was the best conversation of the week.",
			},
			{
				id: "cover",
				icon: "coveredMirror",
				title: "Cover the mirror",
				detail: "Before a servant sees it too.",
				suspicion: -0.05,
				message: "You covered the mirror. The servants think it's a new and worse kind of threat, and dust around it.",
			},
		],
	},
	{
		id: "ambassador",
		isReached: ({ run }) => run.lost >= 120_000_000,
		title: "The ambassador's daughter",
		text: "An ambassador came to see you, and brought a daughter, who is six. She took you for somebody's grandfather. Then she worked it out, and asked whether you're the one who can't die. The ambassador went white. You said yes. She thought about it. 'That's not fair,' she said, and she meant on you.",
		choices: [
			{
				id: "agree",
				icon: "button",
				title: "'No,' you say. 'It isn't.'",
				detail: "Nobody has ever put it so well.",
				emberSeconds: 90,
				suspicion: 0.03,
				message: "She gave you a button, in case it helped. It is in your sleeve. You check on it more often than on the treasury.",
			},
			{
				id: "growl",
				icon: "paw",
				title: "Growl at her, but gently",
				detail: "The ambassador will tell everyone how frightening you were.",
				suspicion: -0.06,
				message: "You growled. She growled back. The treaty was signed within the hour.",
			},
		],
	},
	{
		id: "stairs",
		isReached: ({ run }) => run.lost >= 400_000_000,
		title: "Out of breath",
		text: "You walked up one flight of steps today, and at the top you had to stop and lean on the wall. You couldn't think what was wrong with you. Then you understood that you were out of breath. You've watched other people do it for centuries. You never thought that you'd get a turn.",
		choices: [
			{
				id: "again",
				icon: "steps",
				title: "Go down, and do it again",
				detail: "It's marvellous. You'll be too tired to stand up straight at the drill, from now on.",
				effects: [{ stat: "soldierYield", multiply: 1.1 }],
				suspicion: 0.03,
				message: "You did it four times. You haven't been so pleased with anything in years.",
			},
			{
				id: "rest",
				icon: "hills",
				title: "Sit down on the top step",
				detail: "It looks like brooding. The court likes it when you brood.",
				suspicion: -0.05,
				message: "You sat there until it got dark. Somebody brought you a blanket, and pretended to be delivering it to somebody else.",
			},
		],
	},
	{
		id: "gloves",
		isReached: ({ run }) => run.lost >= 1_200_000_000,
		title: "A pair of gloves",
		text: "Your hands are cold now, and you've been so pleased about it that word got round. This morning there was a pair of gloves on the throne. They're blue. One of them has a thumb on the wrong side. Nobody will say who knitted them.",
		choices: [
			{
				id: "wear",
				icon: "openHand",
				title: "Wear them",
				detail: "All day, and at the drill. You can't hold anything in blue gloves.",
				effects: [{ stat: "soldierYield", multiply: 1.1 }],
				suspicion: 0.03,
				message: "You wore the gloves. In the kitchen, somebody screamed, and it was a happy scream.",
			},
			{
				id: "hide",
				icon: "stool",
				title: "Sit on them, and look angry",
				detail: "It has to look as if you're angry about the gloves.",
				suspicion: -0.05,
				message: "You sat on the gloves all day and glared. They were very warm.",
			},
		],
	},
	{
		id: "portrait",
		isReached: ({ run }) => run.lost >= 4_000_000_000,
		title: "Where is the lord?",
		text: "There is a new servant, who came into the hall with a tray, looked straight at you, and asked you where the lord was. Then the servant saw your portrait on the wall behind you, and looked from one to the other, and began to cry.",
		choices: [
			{
				id: "help",
				icon: "teacup",
				title: "'He's out,' you say. 'Sit down.'",
				detail: "You talk for an hour. It's the first real conversation you've had in years, and you sigh a lot less quietly after it.",
				effects: [{ stat: "sighYield", multiply: 1.25 }],
				suspicion: 0.03,
				message: "You had tea with the new servant, who thinks that you work in the stables. You haven't said otherwise.",
			},
			{
				id: "pose",
				icon: "sternFace",
				title: "Stand like the portrait",
				detail: "It hurts your back, but everyone else in the hall relaxes.",
				suspicion: -0.06,
				message: "You stood like the portrait until the servant bowed. Your back has asked you not to do it again.",
			},
		],
	},
	{
		id: "nap",
		isReached: ({ run }) => run.lost >= 25_000_000_000,
		title: "Asleep in the garden",
		text: "You sat down in the garden for a moment and woke up at sunset. Somebody had put a blanket over you. Somebody else, who is about four, had built a wall of small stones all the way round you, 'so nothing gets in'. The whole court is watching from the windows.",
		choices: [
			{
				id: "stay",
				icon: "lateSun",
				title: "Close your eyes again",
				detail: "You haven't slept outside since before you were a lord. More of you goes with every ember after that.",
				effects: [{ stat: "emberValue", multiply: 1.1 }],
				suspicion: 0.04,
				message: "You slept until morning. Nothing got in.",
			},
			{
				id: "stamp",
				icon: "demonMask",
				title: "Get up, and stamp on a flower",
				detail: "Step over the wall first. Be careful with the wall.",
				suspicion: -0.06,
				message: "You stamped on a daffodil, and the windows applauded. You went back after dark and put a stick beside it.",
			},
		],
	},
	{
		id: "doctor",
		isReached: ({ run }) => run.unlocks.court !== undefined && run.suspicion >= 0.75,
		title: "They have sent for a doctor",
		text: "The court has clubbed together and sent for a doctor, from very far away, because no doctor from here would come. The doctor has examined you for an hour. 'I've never seen it before,' says the doctor. 'He's getting better.' Omu asks what that means, and the doctor looks at you.",
		choices: [
			{
				id: "nod",
				icon: "book",
				title: "'Tell them,' you say",
				detail: "It won't be long now, after that. But it's a weight off you.",
				emberSeconds: 150,
				suspicion: 0.04,
				message: "The doctor told them. Nobody in the room understood it. You walked the doctor to the gate yourself, and said thank you.",
			},
			{
				id: "growl",
				icon: "paw",
				title: "Offer to eat the doctor",
				detail: "The doctor plays along, and screams very well.",
				suspicion: -0.1,
				message: "The doctor ran the whole way to the gate, screaming, and turned round there to wave.",
			},
		],
	},
	{
		id: "talk",
		isReached: ({ run }) => run.unlocks.court !== undefined && run.suspicion >= 0.88,
		title: "A word, my lord",
		text: "The court would like a word with you. They have practised it. You've heard them through the wall, taking it in turns to be you. They do you as somebody very kind and very tired, and you had to go and stand in the garden for a while. Now they're outside the door, asking which day would suit.",
		choices: [
			{
				id: "soon",
				icon: "openHand",
				title: "'Tomorrow,' you say",
				detail: "You know what they're going to ask. You may as well finish properly, and let everything go today.",
				emberSeconds: 200,
				suspicion: 0.06,
				message: "They thanked you. Somebody patted your arm, and then looked at their own hand in horror.",
			},
			{
				id: "later",
				icon: "hourglass",
				title: "'I'm busy conquering something,' you say",
				detail: "They're so relieved that they don't ask what.",
				suspicion: -0.08,
				message: "They have put up a map in the hall, and are guessing what it is that you're conquering.",
			},
		],
	},
];
