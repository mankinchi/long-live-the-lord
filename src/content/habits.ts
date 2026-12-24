import type { Effect } from "#/engine/effects.ts";
import type { IconId } from "#/engine/view.ts";

export type HabitId = "swordArm" | "sharpEye" | "thickHide";

export const HABITS: { id: HabitId; icon: IconId; title: string; detail: string; weapon: string; effects: Effect[] }[] = [
	{
		id: "swordArm",
		weapon: "swords",
		icon: "teacup",
		title: "Neglect the sword arm",
		detail: "Skip practice. Carry the tea instead. Carry it slowly.",
		effects: [{ stat: "soldierYield", multiply: 1.06 }],
	},
	{
		id: "sharpEye",
		weapon: "bows",
		icon: "heavyEye",
		title: "Neglect the sharp eye",
		detail: "Read in bad light. Mistake a coat for an ambassador. Be gracious to the coat.",
		effects: [{ stat: "roadYield", multiply: 1.06 }],
	},
	{
		id: "thickHide",
		weapon: "fists",
		icon: "bathtub",
		title: "Neglect the thick hide",
		detail: "Take a warm bath. Notice, for the first time in a century, that it is warm.",
		effects: [{ stat: "shedValue", multiply: 1.04 }],
	},
];
