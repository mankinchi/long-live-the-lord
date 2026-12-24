import type Decimal from "break_infinity.js";
import { floorTo, formatAmount } from "#/engine/format.ts";

export { formatAmount, formatDuration, formatGain, formatPower } from "#/engine/format.ts";

export const formatRate = (perSecond: Decimal) => {
	const sign = perSecond.gt(0) ? "+" : perSecond.lt(0) ? "-" : "";
	const size = perSecond.abs();
	if (size.gt(0) && size.lt(0.001)) return `${sign}under 0.001 a second`;

	return `${sign}${size.gt(0) && size.lt(0.1) ? floorTo(size.toNumber(), 3) : formatAmount(size)} a second`;
};

export const formatMoment = (time: number) =>
	new Date(time).toLocaleString(undefined, { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
