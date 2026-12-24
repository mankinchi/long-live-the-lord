import type { ActionView, GainView } from "#/engine/view.ts";
import { InkFrame } from "#/ui/components/InkFrame.tsx";
import { InkIcon } from "#/ui/components/InkIcon.tsx";
import { InkMeter } from "#/ui/components/InkMeter.tsx";
import { useGameStore } from "#/ui/GameProvider.tsx";
import { formatAmount, formatGain } from "#/ui/lib/format.ts";
import { getSeedForText } from "#/ui/lib/seed.ts";

const Gain = ({ gain }: { gain: GainView }) => {
	const { before, after } = formatGain(gain);

	return (
		<span className="flex items-baseline gap-2">
			<span className="text-faded">{gain.label}</span>
			<span className="tabular-nums">{before}</span>
			<span className="text-faded">to</span>
			<span className="font-bold tabular-nums">{after}</span>
		</span>
	);
};

const getCount = ({ owned = 0, limit }: ActionView) => {
	if (limit !== undefined) return `${owned} of ${limit}`;
	return owned > 0 ? String(owned) : undefined;
};

export const ActionCard = ({ action }: { action: ActionView }) => {
	const store = useGameStore();

	return (
		<button
			type="button"
			disabled={!action.isAvailable}
			onClick={() => store.act(action.id, action.buyTimes)}
			className="group relative w-full shrink-0 px-5 pt-3.5 pb-5 text-left transition-transform active:enabled:translate-y-px"
		>
			<InkFrame seed={getSeedForText(action.id)} isAvailable={action.isAvailable} />

			<span className={`relative flex gap-4 ${action.isAvailable ? "" : "opacity-75"}`}>
				<InkIcon icon={action.icon} />

				<span className="min-w-0 flex-1">
					<span className="flex items-baseline justify-between gap-4">
						<span className="font-brush text-xl leading-7">
							{action.title}
							{action.buyTimes !== undefined && action.buyTimes > 1 && <span className="text-faded"> ×{action.buyTimes}</span>}
						</span>
						<span className="font-brush text-xl whitespace-nowrap tabular-nums">{getCount(action)}</span>
					</span>
					<span className="block text-sm leading-5 text-faded">{action.detail}</span>

					{(action.effect || action.gains) && (
						<span className="mt-1.5 block text-sm leading-5">
							{action.effect && <span className="block font-bold">{action.effect}</span>}
							{action.gains?.map((gain) => (
								<Gain key={gain.label} gain={gain} />
							))}
						</span>
					)}

					{(action.costs.length > 0 || action.blockedReason) && (
						<span className="mt-1.5 flex flex-wrap gap-x-4 text-sm leading-5">
							{action.costs.length > 0 && <span className="text-faded">Costs</span>}
							{action.costs.map((cost) => (
								<span key={cost.resourceId} className={cost.isAffordable ? "" : "text-vermilion"}>
									{formatAmount(cost.amount)} {cost.name}
								</span>
							))}
							{action.blockedReason && <span className="text-vermilion">{action.blockedReason}</span>}
						</span>
					)}
				</span>
			</span>

			{action.progress !== undefined && (
				<span className="absolute inset-x-4 bottom-1.5 block">
					<InkMeter label={`${action.title} progress`} level={action.progress} />
				</span>
			)}
		</button>
	);
};
