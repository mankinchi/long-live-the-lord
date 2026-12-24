import Decimal from "break_infinity.js";
import { formatAmount, formatGain, formatPower } from "#/engine/format.ts";
import type { Game } from "#/engine/state.ts";
import type { GainView } from "#/engine/view.ts";

export const formatNumber = (value: number) => formatAmount(new Decimal(value));

export const formatWholePower = (value: number) => formatPower(new Decimal(value));

export const formatPercent = (share: number) => `${Number((share * 100).toFixed(share < 0.1 ? 1 : 0))}%`;

export const describeGain = (gain: GainView) => {
	const { before, after } = formatGain(gain);
	return `${gain.label}: from ${before} to ${after}.`;
};

export const describeSuspicion = ({ run }: Game, change: number) => {
	if (change === 0) return "Nobody gets suspicious.";

	const next = Math.min(1, Math.max(0, run.suspicion + change));
	if (next === run.suspicion) return change < 0 ? "Suspicion can't fall any lower." : "Suspicion is already at 100%.";

	const { before, after } = formatGain({
		label: "Suspicion",
		from: new Decimal(run.suspicion * 100),
		to: new Decimal(next * 100),
		unit: "percent",
	});
	return `Suspicion ${change < 0 ? "falls" : "rises"} from ${before} to ${after}.`;
};

export const lowerFirst = (text: string) => text.charAt(0).toLowerCase() + text.slice(1);
