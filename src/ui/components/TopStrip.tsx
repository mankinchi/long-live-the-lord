import type { GameView } from "#/engine/view.ts";
import { InkButton } from "#/ui/components/InkButton.tsx";
import { InkCanvas } from "#/ui/components/InkCanvas.tsx";
import { InkIcon } from "#/ui/components/InkIcon.tsx";
import { InkMeter } from "#/ui/components/InkMeter.tsx";
import { drawStrip } from "#/ui/ink/draw.ts";
import { formatAmount, formatPower, formatRate } from "#/ui/lib/format.ts";

export const TopStrip = ({ view, onSaveOpen }: { view: GameView; onSaveOpen: () => void }) => (
	<header className="relative z-10 flex animate-soak items-start gap-x-9 pt-3 pr-6 pb-5 pl-10">
		<InkCanvas draw={drawStrip} />

		<div className="relative min-w-96 shrink-0">
			<div className="flex items-baseline gap-3">
				<h1 className="font-brush text-lg">Power</h1>
				<p className="font-brush text-3xl leading-9 whitespace-nowrap tabular-nums">{formatPower(view.power.amount)}</p>
			</div>
			{view.power.milestone && (
				<div title={view.power.milestone.detail}>
					<InkMeter label="Way to the next milestone" level={view.power.milestone.progress} />
				</div>
			)}
			<p className="flex justify-between gap-4 text-xs leading-4 text-faded">
				<span className="tabular-nums">{formatRate(view.power.perSecond)}</span>
				{view.power.milestone && <span className="truncate">Next: {view.power.milestone.title}</span>}
			</p>
		</div>

		{view.suspicion && (
			<div className="relative w-36 shrink-0 pt-1">
				<p className="font-brush text-lg leading-7 text-vermilion">Suspicion</p>
				<InkMeter label="Suspicion" level={view.suspicion.level} tone="vermilion" />
			</div>
		)}

		<dl className="relative flex min-w-0 flex-1 flex-wrap gap-x-6 gap-y-1">
			{view.resources.map((resource) => (
				<div key={resource.id} title={resource.hint}>
					<dd className="flex items-center gap-1 font-brush text-2xl leading-8 whitespace-nowrap tabular-nums">
						<InkIcon icon={resource.icon} size="small" />
						<span>
							{formatAmount(resource.amount)}
							{resource.limit && <span className="text-base text-faded"> / {formatAmount(resource.limit)}</span>}
						</span>
					</dd>
					<dt className="text-sm leading-4 text-faded">{resource.name}</dt>
					{!resource.perSecond.eq(0) && <dd className="text-xs leading-4 text-faded">{formatRate(resource.perSecond)}</dd>}
				</div>
			))}
		</dl>

		<div className="relative shrink-0">
			<InkButton onClick={onSaveOpen}>Save</InkButton>
		</div>
	</header>
);
