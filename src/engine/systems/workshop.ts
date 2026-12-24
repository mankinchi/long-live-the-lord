import { GIFTS } from "#/content/gifts.ts";
import type { Panel } from "#/engine/action.ts";
import { addToCount, getMultiplier, hasUnlocked } from "#/engine/formulas.ts";
import type { Game } from "#/engine/state.ts";

export const advanceWorkshop = ({ run }: Game, seconds: number) => {
	if (!run.craft) return;

	run.craft.remaining -= seconds;
	const gift = GIFTS.find(({ id }) => id === run.craft?.giftId);
	if (run.craft.remaining > 0 || !gift) return;

	run.stock[gift.id] += 1;
	addToCount(run.uses, `make:${gift.id}`);
	run.craft = null;
};

export const getWorkshopPanel = (game: Game): Panel | undefined => {
	if (!hasUnlocked(game, "workshop")) return undefined;

	const { craft } = game.run;
	return {
		id: "workshop",
		title: "The Workshop",
		place: "workshop",
		activity: craft ? { kind: "craft", intensity: 1 } : undefined,
		intro: "A small room with one window. You come here when they think you are plotting.",
		actions: GIFTS.filter(({ make }) => hasUnlocked(game, `material:${make.material}`)).map(({ id, make }) => ({
			id: `make:${id}`,
			icon: make.icon,
			title: make.title,
			detail: make.detail,
			owned: game.run.stock[id],
			costs: [{ resourceId: make.material, amount: make.amount }],
			progress: craft?.giftId === id ? 1 - craft.remaining / craft.duration : undefined,
			blockedReason: craft && craft.giftId !== id ? "The bench is in use" : undefined,
			perform: (draft) => {
				const duration = make.seconds * getMultiplier(draft, "craftTime");
				draft.run.craft = { giftId: id, remaining: duration, duration };
			},
		})),
	};
};
