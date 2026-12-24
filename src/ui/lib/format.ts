import type Decimal from "break_infinity.js";

const SUFFIXES = ["", "K", "M", "B", "T"];

export const formatAmount = (amount: Decimal) => {
	if (amount.lt(0)) return `-${formatPositive(amount.neg())}`;
	return formatPositive(amount);
};

const formatPositive = (amount: Decimal) => {
	if (amount.lt(10)) return floorTo(amount.toNumber(), 1).replace(/\.0$/, "");
	if (amount.lt(1000)) return Math.floor(amount.toNumber()).toString();

	const group = Math.floor(amount.exponent / 3);
	const suffix = SUFFIXES[group];
	if (suffix === undefined) return `${toThreeDigits(amount.mantissa)}e${amount.exponent}`;

	return `${toThreeDigits(amount.mantissa * 10 ** (amount.exponent % 3))}${suffix}`;
};

const toThreeDigits = (value: number) => floorTo(value, value < 10 ? 2 : value < 100 ? 1 : 0);

// never rounds up: 4.96 beside a cost of 5 must not read as 5
const floorTo = (value: number, decimals: number) => (Math.floor(value * 10 ** decimals + 1e-9) / 10 ** decimals).toFixed(decimals);

export const formatRate = (perSecond: Decimal) => {
	const sign = perSecond.gt(0) ? "+" : perSecond.lt(0) ? "-" : "";
	const size = perSecond.abs();
	if (size.gt(0) && size.lt(0.001)) return `${sign}under 0.001 a second`;

	const amount = size.gt(0) && size.lt(0.1) ? floorTo(size.toNumber(), 3) : formatAmount(size);
	return `${sign}${amount} a second`;
};

export const formatDuration = (seconds: number) => {
	const wholeSeconds = Math.ceil(seconds);
	if (wholeSeconds < 60) return `${wholeSeconds} s`;
	return `${Math.floor(wholeSeconds / 60)} min ${wholeSeconds % 60} s`;
};

export const formatMoment = (time: number) =>
	new Date(time).toLocaleString(undefined, { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
