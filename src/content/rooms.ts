import type { Effect } from "#/engine/effects.ts";

export type Room = { id: string; needs?: string; damage: string; effects: Effect[] };

export const MAX_ROOM_DAMAGE = 3;

// broken roughly in this order, from the gate inwards
export const ROOMS: Room[] = [
	{
		id: "gatehouse",
		damage: "The gatehouse is wrecked. Without a gate in the way, parties come and go quicker.",
		effects: [{ stat: "roadTime", multiply: 0.85 }],
	},
	{
		id: "barracks",
		needs: "barracks",
		damage: "The barracks are wrecked. The soldiers have to sleep in the yard, and wake up angry.",
		effects: [{ stat: "soldierYield", multiply: 1.15 }],
	},
	{
		id: "kitchens",
		needs: "barracks",
		damage: "The kitchens are wrecked. Everyone eats outside now, from one big pot. There is always room for a few more.",
		effects: [{ stat: "soldierLimit", add: 5 }],
	},
	{
		id: "armoury",
		needs: "workshop",
		damage: "The armoury is wrecked. The good tools are all over the floor, where you can finally find them.",
		effects: [{ stat: "craftTime", multiply: 0.8 }],
	},
	{
		id: "treasury",
		damage: "The treasury is wrecked. The gold melted into one large, useful bowl.",
		effects: [{ stat: "brazierSize", multiply: 1.5 }],
	},
	{
		id: "library",
		damage: "The library is wrecked. All your books on how to be powerful are gone.",
		effects: [{ stat: "emberValue", multiply: 1.07 }],
	},
	{
		id: "greatHall",
		damage: "The great hall is wrecked. The ceiling is gone. The echo is extraordinary.",
		effects: [{ stat: "sighYield", multiply: 1.3 }],
	},
];
