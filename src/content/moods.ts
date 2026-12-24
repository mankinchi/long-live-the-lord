import type { IconId } from "#/engine/view.ts";

// what a visitor who has written ahead wants; each makes a different answer worth giving
export type Mood = {
	id: string;
	icon: IconId;
	// what their letters say, one line each time, and then only the rule
	letters: string[];
	// the plain rule, said on the letter, on the stair and at the door
	rule: string;
	// times the usual: embers, what they leave behind, calm, what they learn, time to climb
	embers?: number;
	marks?: number;
	calm?: number;
	learned?: number;
	climb?: number;
	// suspicion that replaces the usual, by answer
	suspicion?: { gentle?: number; mercy?: number };
	// share of a store they bring, of what their family's present is made from
	brings?: number;
};

export const MOODS: Mood[] = [
	{
		id: "audience",
		icon: "drum",
		letters: [
			"'My whole village is coming to watch. Is there somewhere to sit?'",
			"'I have told everyone I know. Please don't make me look silly.'",
			"'There will be forty of us. The others only want to see your curtains.'",
			"'My sister has made a banner. I have asked her not to wave it.'",
		],
		rule: "Their worst is worth twice the embers, and raises suspicion by 6%, three times the usual",
		embers: 2,
		suspicion: { gentle: 0.06 },
	},
	{
		id: "student",
		icon: "book",
		letters: [
			"'I don't expect to win. I would like to see how it's done.'",
			"'I have written down my questions. There are sixty.'",
			"'My teacher says that nobody can explain it. I thought I would ask you.'",
			"'I learn best by being thrown.'",
		],
		rule: "Showing them how to beat you teaches their family twice as much, and nobody gets suspicious",
		learned: 2,
		suspicion: { mercy: 0 },
	},
	{
		id: "frightened",
		icon: "stumble",
		letters: [
			"'Please ignore my last letter.' There was no last letter. The handwriting shakes.",
			"'It's my turn. We drew straws.'",
			"'Is it all right if I only come as far as the door?'",
			"The page is blank, apart from a tear.",
		],
		rule: "If you end it quickly they run home alive, and the court is twice as reassured",
		calm: 2,
	},
	{
		id: "hurried",
		icon: "hourglass",
		letters: [
			"'It would have to be soon. I'm needed at home for the harvest.'",
			"'I can give you the morning. I'm getting married at four.'",
			"'Don't lay a place for me, I can't stay.'",
			"'I've left something in the oven.'",
		],
		rule: "Climbs in half the time. Their worst leaves twice as much behind, and gives half the embers",
		climb: 0.5,
		marks: 2,
		embers: 0.5,
	},
	{
		id: "guest",
		icon: "giftBox",
		letters: [
			"'My mother says that it's rude to come with nothing.'",
			"'It isn't much, but we grew it ourselves.'",
			"'Please have the box back when you're done with it.'",
			"'I didn't know your size, so it's only useful.'",
		],
		rule: "Brings half a store of {material} for you, however you answer the door",
		brings: 0.5,
	},
];

export const PAPER_FOR_A_REPLY = 8;
