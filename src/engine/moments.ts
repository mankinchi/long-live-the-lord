import type { Game, Moment } from "#/engine/state.ts";

// a fight and what follows it count as one moment
const LEAST_GAP_SECONDS = 75;
const OPENING_TIME = 0;
const GAP_AFTER_OPENING_SECONDS = 25;
const WINDOW_SECONDS = 185;
const MOST_IN_WINDOW = 2;

export const openMoment = (game: Game, moment: Moment) => {
	game.moments.push(moment);
	game.momentTimes = [...game.momentTimes, game.legacy.seconds].slice(-MOST_IN_WINDOW);
};

// keeps any three minutes down to two moments, counting the visitor who is due
export const hasRoomForMoment = ({ moments, momentTimes, legacy, run }: Game) => {
	if (moments.length > 0) return false;

	const sinceLast = legacy.seconds - (momentTimes.at(-1) ?? Number.NEGATIVE_INFINITY);
	if (sinceLast < (momentTimes.at(-1) === OPENING_TIME ? GAP_AFTER_OPENING_SECONDS : LEAST_GAP_SECONDS)) return false;

	const recent = momentTimes.filter((time) => legacy.seconds - time < WINDOW_SECONDS).length;
	if (recent >= MOST_IN_WINDOW) return false;

	const untilVisit = run.visitor?.remaining ?? Number.POSITIVE_INFINITY;
	if (untilVisit < LEAST_GAP_SECONDS) return false;
	return recent === 0 || sinceLast + untilVisit >= WINDOW_SECONDS;
};
