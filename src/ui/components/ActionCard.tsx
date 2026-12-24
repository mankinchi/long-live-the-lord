import { useEffect, useRef } from "react";
import type { ActionView, GainView } from "#/engine/view.ts";
import { InkFrame } from "#/ui/components/InkFrame.tsx";
import { InkIcon } from "#/ui/components/InkIcon.tsx";
import { InkMeter } from "#/ui/components/InkMeter.tsx";
import { RepeatSwitch } from "#/ui/components/RepeatSwitch.tsx";
import { useGameStore } from "#/ui/GameProvider.tsx";
import { formatAmount, formatDuration, formatGain } from "#/ui/lib/format.ts";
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

const getCount = ({ owned = 0, ownedLabel, limit }: ActionView) => {
	if (limit === undefined && owned === 0) return undefined;
	return [ownedLabel, limit === undefined ? owned : `${owned} of ${limit}`].filter(Boolean).join(" ");
};

type ActionCardProps = { action: ActionView; isNew: boolean; onNewSeen: () => void };

export const ActionCard = ({ action, isNew, onNewSeen }: ActionCardProps) => {
	const store = useGameStore();
	const ref = useRef<HTMLDivElement>(null);

	useEffect(() => {
		if (isNew) ref.current?.scrollIntoView({ block: "center", behavior: "smooth" });
	}, [isNew]);

	return (
		<div ref={ref} className="relative shrink-0" onPointerLeave={isNew ? onNewSeen : undefined}>
			<button
				type="button"
				disabled={!action.isAvailable}
				onClick={() => {
					store.act(action.id, action.buyTimes);
					if (isNew) onNewSeen();
				}}
				className="group relative w-full px-5 pt-3.5 pb-5 text-left transition-transform active:enabled:translate-y-px"
			>
				<InkFrame seed={getSeedForText(action.id)} isAvailable={action.isAvailable} isNew={isNew} />

				<span className={`relative flex gap-4 ${action.isAvailable ? "" : "opacity-75"}`}>
					<InkIcon icon={action.icon} />

					<span className="min-w-0 flex-1">
						<span className="flex items-baseline justify-between gap-4">
							<span className="font-brush text-xl leading-7">
								{isNew && <span className="text-vermilion">New: </span>}
								{action.title}
								{action.buyTimes !== undefined && action.buyTimes > 1 && <span className="text-faded"> ×{action.buyTimes}</span>}
							</span>
							<span className="font-brush text-lg whitespace-nowrap tabular-nums">{getCount(action)}</span>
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
							<span className={`mt-1.5 flex flex-wrap gap-x-4 text-sm leading-5 ${action.repeat ? "pr-32" : ""}`}>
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

				{action.secondsLeft !== undefined && (
					<span className="relative mt-1 mb-1 ml-17 block font-brush text-lg leading-6 tabular-nums">
						{formatDuration(action.secondsLeft)} left
					</span>
				)}

				{action.progress !== undefined && (
					<span className="absolute inset-x-4 bottom-1.5 block">
						<InkMeter label={`${action.title} progress`} level={action.progress} />
					</span>
				)}
			</button>

			{action.repeat && <RepeatSwitch isOn={action.repeat.isOn} onFlip={() => store.act(action.repeat!.actionId)} />}
		</div>
	);
};
