import type Decimal from "break_infinity.js";
import type { GainView } from "#/engine/view.ts";

const SUFFIXES = ["", "K", "M", "B", "T"];
const MOST_EXTRA_DECIMALS = 4;

// never rounds up: 4.96 beside a cost of 5 must not read as 5
export const floorTo = (value: number, decimals: number) => (Math.floor(value * 10 ** decimals + 1e-9) / 10 ** decimals).toFixed(decimals);

const toThreeDigits = (value: number, extraDecimals: number) => floorTo(value, (value < 10 ? 2 : value < 100 ? 1 : 0) + extraDecimals);

const formatPositive = (amount: Decimal, extraDecimals: number) => {
	if (amount.lt(10)) return floorTo(amount.toNumber(), 1 + extraDecimals).replace(/\.?0+$/, "");
	if (amount.lt(1000)) return floorTo(amount.toNumber(), extraDecimals);

	const group = Math.floor(amount.exponent / 3);
	const suffix = SUFFIXES[group];
	if (suffix === undefined) return `${toThreeDigits(amount.mantissa, extraDecimals)}e${amount.exponent}`;

	return `${toThreeDigits(amount.mantissa * 10 ** (amount.exponent % 3), extraDecimals)}${suffix}`;
};

export const formatAmount = (amount: Decimal, extraDecimals = 0) =>
	amount.lt(0) ? `-${formatPositive(amount.neg(), extraDecimals)}` : formatPositive(amount, extraDecimals);

// a large number object is a hair off a whole number, so this rounds
export const formatPower = (power: Decimal) => Math.round(power.toNumber()).toLocaleString("en-US");

export const formatDuration = (seconds: number) => {
	const wholeSeconds = Math.ceil(seconds);
	if (wholeSeconds < 60) return `${wholeSeconds} s`;
	return `${Math.floor(wholeSeconds / 60)} min ${wholeSeconds % 60} s`;
};

const formatGainValue = (value: Decimal, unit: GainView["unit"], extraDecimals: number) => {
	switch (unit) {
		// the label says it is a rate
		case "amount":
			return formatAmount(value, extraDecimals);
		// small rates are multiplied by many people, so a second decimal shows
		case "perSecond":
			return formatAmount(value, extraDecimals + (value.lt(10) ? 1 : 0));
		case "power":
			return formatPower(value);
		case "percent":
			return `${Number(value.toNumber().toFixed((value.lt(10) ? 1 : 0) + extraDecimals))}%`;
		case "seconds":
			return extraDecimals > 0 && value.lt(60) ? `${floorTo(value.toNumber(), extraDecimals)} s` : formatDuration(value.toNumber());
	}
};

// shows as many decimals as it takes to tell the two apart
export const formatGain = ({ from, to, unit }: GainView) => {
	for (let extraDecimals = 0; extraDecimals < MOST_EXTRA_DECIMALS; extraDecimals++) {
		const before = formatGainValue(from, unit, extraDecimals);
		const after = formatGainValue(to, unit, extraDecimals);
		if (before !== after) return { before, after };
	}
	return { before: formatGainValue(from, unit, MOST_EXTRA_DECIMALS), after: formatGainValue(to, unit, MOST_EXTRA_DECIMALS) };
};
