import type { Effect } from "#/engine/effects.ts";

export type Room = { id: string; name: string; depth: 0 | 1 | 2; needs?: string; damage: string; effects: Effect[] };

export const MAX_ROOM_DAMAGE = 3;

export const ROOMS: Room[] = [
	{
		id: "gatehouse",
		name: "The gatehouse",
		depth: 0,
		damage: "There is no longer a gate to be stopped at.",
		effects: [{ stat: "visitorTime", multiply: 0.92 }],
	},
	{
		id: "barracks",
		needs: "barracks",
		name: "The barracks",
		depth: 0,
		damage: "The soldiers sleep in the yard and wake up competitive.",
		effects: [{ stat: "soldierYield", multiply: 1.2 }],
	},
	{
		id: "kitchens",
		needs: "barracks",
		name: "The kitchens",
		depth: 1,
		damage: "Everyone eats outside now, from one pot. Recruits keep turning up for the soup.",
		effects: [{ stat: "soldierCost", multiply: 0.9 }],
	},
	{
		id: "armoury",
		needs: "workshop",
		name: "The armoury",
		depth: 1,
		damage: "The good tools are all over the floor, which turns out to be where you wanted them.",
		effects: [{ stat: "craftTime", multiply: 0.8 }],
	},
	{
		id: "treasury",
		name: "The treasury",
		depth: 1,
		damage: "The gold melted into one large, useful bowl.",
		effects: [{ stat: "brazierSize", multiply: 1.3 }],
	},
	{
		id: "library",
		name: "The library",
		depth: 2,
		damage: "You can no longer look up how you did any of it.",
		effects: [{ stat: "shedValue", multiply: 1.12 }],
	},
	{
		id: "greatHall",
		name: "The great hall",
		depth: 2,
		damage: "The ceiling is gone. The echo is extraordinary.",
		effects: [{ stat: "sighYield", multiply: 2 }],
	},
];
