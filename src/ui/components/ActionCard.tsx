import { type MouseEvent, useMemo } from "react";
import type { ActionView } from "#/engine/view.ts";
import { InkCanvas } from "#/ui/components/InkCanvas.tsx";
import { InkIcon } from "#/ui/components/InkIcon.tsx";
import { InkMeter } from "#/ui/components/InkMeter.tsx";
import { InkWash } from "#/ui/components/InkWash.tsx";
import { useGameStore } from "#/ui/GameProvider.tsx";
import { createCardDrawing } from "#/ui/ink/draw.ts";
import { formatAmount } from "#/ui/lib/format.ts";
import { getSeedForText } from "#/ui/lib/seed.ts";

export const REPEAT_COUNT = 10;

export const ActionCard = ({ action }: { action: ActionView }) => {
	const store = useGameStore();
	const seed = getSeedForText(action.id);
	const drawFrame = useMemo(() => createCardDrawing(seed, action.isAvailable), [seed, action.isAvailable]);

	const act = (event: MouseEvent) => store.act(action.id, event.shiftKey && action.canRepeat ? REPEAT_COUNT : 1);

	return (
		<button
			type="button"
			disabled={!action.isAvailable}
			onClick={act}
			className="group relative w-full shrink-0 px-5 pt-3.5 pb-5 text-left transition-transform active:enabled:translate-y-px"
		>
			<InkCanvas draw={drawFrame} />
			<InkWash seed={seed} />

			<span className={`relative flex gap-4 ${action.isAvailable ? "" : "opacity-75"}`}>
				<InkIcon icon={action.icon} />

				<span className="min-w-0 flex-1">
					<span className="flex items-baseline justify-between gap-4">
						<span className="font-brush text-xl leading-7">{action.title}</span>
						{action.owned !== undefined && action.owned > 0 && <span className="font-brush text-xl tabular-nums">{action.owned}</span>}
					</span>
					<span className="block text-sm leading-5 text-faded">{action.detail}</span>
					{action.effect && <span className="mt-1 block text-sm leading-5 font-bold">{action.effect}</span>}

					{(action.costs.length > 0 || action.blockedReason) && (
						<span className="mt-1.5 flex flex-wrap gap-x-4 text-sm leading-5">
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
