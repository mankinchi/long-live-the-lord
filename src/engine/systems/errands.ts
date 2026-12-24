import type { Action } from "#/engine/action.ts";
import type { Errand, Game } from "#/engine/state.ts";

export const startErrand = (errands: Errand[], id: string, duration: number) => {
	errands.push({ id, remaining: duration, duration });
};

export const advanceErrands = (errands: Errand[], seconds: number) => {
	for (const errand of errands) errand.remaining -= seconds;
	return errands.filter(({ remaining }) => remaining <= 0);
};

export const getErrandProgress = (errands: Errand[], id: string): Pick<Action, "progress" | "secondsLeft"> => {
	const errand = errands.find((item) => item.id === id);
	return errand ? { progress: Math.min(1, 1 - errand.remaining / errand.duration), secondsLeft: Math.max(0, errand.remaining) } : {};
};

// whoever looks after the errands keeps all of them going, except where the player has said not to
const isRepeating = ({ run }: Game, actionId: string) => run.repeats[actionId] ?? true;

export const getRepeat = (game: Game, actionId: string): NonNullable<Action["repeat"]> => {
	const isOn = isRepeating(game, actionId);
	return {
		isOn,
		perform: (draft) => {
			draft.run.repeats[actionId] = !isOn;
		},
	};
};

// takes turns: whichever has waited longest goes first
export const listRepeating = <Item extends { id: string }>(game: Game, prefix: string, items: Item[]) =>
	items
		.filter(({ id }) => isRepeating(game, `${prefix}${id}`))
		.toSorted((first, second) => (game.run.starts[`${prefix}${first.id}`] ?? -1) - (game.run.starts[`${prefix}${second.id}`] ?? -1));
