import type { Effect } from "#/engine/effects.ts";
import type { IconId } from "#/engine/view.ts";

export type HabitId = "swordArm" | "sharpEye" | "thickHide";

export const HABITS: { id: HabitId; icon: IconId; title: string; detail: string; effect: string; effects: Effect[] }[] = [
	{
		id: "swordArm",
		icon: "teacup",
		title: "Neglect the sword arm",
		detail: "Skip practice. Carry the tea instead. Carry it slowly.",
		effect: "Weaker against swords. Soldiers wear you out 6% faster",
		effects: [{ stat: "soldierYield", multiply: 1.06 }],
	},
	{
		id: "sharpEye",
		icon: "heavyEye",
		title: "Neglect the sharp eye",
		detail: "Read in bad light. Mistake a coat for an ambassador. Be gracious to the coat.",
		effect: "Weaker against bows. Parties bring back 6% more",
		effects: [{ stat: "roadYield", multiply: 1.06 }],
	},
	{
		id: "thickHide",
		icon: "bathtub",
		title: "Neglect the thick hide",
		detail: "Take a warm bath. Notice, for the first time in a century, that it is warm.",
		effect: "Weaker against fists. What you give away counts for 4% more",
		effects: [{ stat: "shedValue", multiply: 1.04 }],
	},
];
