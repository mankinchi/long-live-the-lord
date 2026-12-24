import type { Effect } from "#/engine/effects.ts";

export type Memory = {
	id: string;
	// how near somebody has to get for it to come back to him
	closeness: number;
	title: string;
	text: string;
};

const RESULT =
	"Something in you has let go, and it won't take hold again: every soldier, every veteran and every sigh gives 1.2 times as many embers from now on, even if you have to start over.";

// what every memory does, for good
export const MEMORY_EFFECTS: Effect[] = [
	{ stat: "soldierYield", multiply: 1.2 },
	{ stat: "sighYield", multiply: 1.2 },
];

export const MEMORIES: Memory[] = [
	{
		id: "memory:road",
		closeness: 0.5,
		title: "A road in the rain",
		text: `Nobody had ever got halfway before. You lay on the floor afterwards and didn't want to get up, and something came back to you: a road, in the rain, and boots that didn't fit. They were your boots. You have no idea where you were going.\n\n${RESULT}`,
	},
	{
		id: "memory:lunch",
		closeness: 0.65,
		title: "Somebody's lunch",
		text: `This time it was a parcel. It was tied up with string, and there was a rice ball in it, and somebody had put in a persimmon, because it was a long way. They were trying not to cry. You said that you'd be back by the end of the week.\n\nIt is quite a thing to remember on the floor, in front of guests. ${RESULT}`,
	},
	{
		id: "memory:steps",
		closeness: 0.8,
		title: "A thousand and one",
		text: `There are a thousand and one steps up to your door. You've always known that. Today, lying at the top of them, it struck you that lords don't walk up their own stairs. Somebody carries them. So when did you count?\n\n${RESULT}`,
	},
];
