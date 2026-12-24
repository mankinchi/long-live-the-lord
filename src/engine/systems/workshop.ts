import { GIFTS } from "#/content/gifts.ts";
import type { Panel } from "#/engine/action.ts";
import { addToCount, getCraftSeconds, hasUnlocked } from "#/engine/formulas.ts";
import type { Game } from "#/engine/state.ts";
import { formatDuration } from "#/engine/format.ts";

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
		actions: GIFTS.filter(({ make }) => hasUnlocked(game, `material:${make.material}`)).map((gift) => ({
			id: `make:${gift.id}`,
			icon: gift.make.icon,
			title: gift.make.title,
			detail: gift.make.detail,
			effect: `Makes one ${gift.name} in ${formatDuration(getCraftSeconds(game, gift))}`,
			owned: game.run.stock[gift.id],
			costs: [{ resourceId: gift.make.material, amount: gift.make.amount }],
			progress: craft?.giftId === gift.id ? 1 - craft.remaining / craft.duration : undefined,
			blockedReason: craft && craft.giftId !== gift.id ? "The bench is in use" : undefined,
			perform: (draft) => {
				const duration = getCraftSeconds(draft, gift);
				draft.run.craft = { giftId: gift.id, remaining: duration, duration };
			},
		})),
	};
};
