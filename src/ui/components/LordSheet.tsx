import type { GameView, PanelView } from "#/engine/view.ts";
import { ActionCard } from "#/ui/components/ActionCard.tsx";
import { BuyAmountPicker } from "#/ui/components/BuyAmountPicker.tsx";
import { InkButton } from "#/ui/components/InkButton.tsx";
import { InkCanvas } from "#/ui/components/InkCanvas.tsx";
import { InkIcon } from "#/ui/components/InkIcon.tsx";
import { InkMeter } from "#/ui/components/InkMeter.tsx";
import { PowerSources } from "#/ui/components/PowerSources.tsx";
import { VisitorCard } from "#/ui/components/VisitorCard.tsx";
import { drawSheet } from "#/ui/ink/draw.ts";
import { formatAmount, formatRate } from "#/ui/lib/format.ts";

type LordSheetProps = { view: GameView; panel?: PanelView; newsPanelId?: string; onPanelPick: (panelId: string) => void };

export const LordSheet = ({ view, panel, newsPanelId, onPanelPick }: LordSheetProps) => (
	<section className="relative flex h-full w-5/12 min-w-120 animate-soak flex-col gap-5 pt-7 pr-14 pl-10 short:gap-3 short:pt-4">
		<InkCanvas draw={drawSheet} />

		<header className="relative">
			<div className="grid grid-cols-[1fr_auto] items-baseline gap-x-6 short:grid-cols-[auto_1fr_auto] short:gap-x-4">
				<h1 className="font-brush text-2xl">Power</h1>
				<p className="order-last col-span-2 font-brush text-6xl leading-none tabular-nums short:order-none short:col-span-1 short:text-5xl">
					{formatAmount(view.power.amount)}
				</p>
				<p className="text-sm text-faded">{formatRate(view.power.perSecond)}</p>
			</div>
			<div className="mt-3 short:mt-1.5">
				<InkMeter label="Power left" level={1 - view.power.weakness} size="large" />
			</div>
			{view.power.sources.length > 0 && <PowerSources sources={view.power.sources} />}
			{view.suspicion && (
				<div className="mt-2 grid grid-cols-[auto_1fr] items-center gap-4">
					<span className="font-brush text-lg text-vermilion">Suspicion</span>
					<InkMeter label="Suspicion" level={view.suspicion.level} tone="vermilion" />
				</div>
			)}
		</header>

		{view.resources.length > 0 && (
			<dl className="relative grid grid-cols-4 gap-x-5 gap-y-2 short:flex short:flex-wrap short:gap-x-4 short:gap-y-1">
				{view.resources.map((resource) => (
					<div key={resource.id} title={`${resource.hint} ${formatRate(resource.perSecond)}.`}>
						<dd className="flex items-center gap-1.5 font-brush text-2xl leading-7 whitespace-nowrap short:gap-1 short:text-xl tabular-nums">
							<InkIcon icon={resource.icon} size="small" />
							<span>
								{formatAmount(resource.amount)}
								{resource.limit && <span className="text-base text-faded short:text-sm"> / {formatAmount(resource.limit)}</span>}
							</span>
						</dd>
						<dt className="truncate text-sm leading-5 text-faded">{resource.name}</dt>
						<dd className="text-xs text-faded short:hidden">{resource.perSecond.eq(0) ? "\u00A0" : formatRate(resource.perSecond)}</dd>
					</div>
				))}
			</dl>
		)}

		{view.panels.length > 1 && (
			<nav className="relative -ml-3 flex flex-wrap gap-x-2">
				{view.panels.map(({ id, title }) => (
					<InkButton key={id} isSelected={id === panel?.id} hasNews={id === newsPanelId} onClick={() => onPanelPick(id)}>
						{title}
					</InkButton>
				))}
			</nav>
		)}

		{panel && (
			<div key={panel.id} className="relative -mr-4 -ml-3 flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto pr-4 pb-8 pl-1">
				{panel.visitor && <VisitorCard visitor={panel.visitor} />}
				{panel.intro && <p className="px-2 text-base leading-6 text-faded">{panel.intro}</p>}

				{panel.actions.some(({ buyTimes }) => buyTimes !== undefined) && <BuyAmountPicker />}

				{[...Map.groupBy(panel.actions, ({ group }) => group)].map(([group, actions]) => (
					<div key={group ?? ""} className="flex flex-col gap-3">
						{group && <h2 className="mt-2 px-2 font-brush text-lg leading-6">{group}</h2>}
						{actions.map((action) => (
							<ActionCard key={action.id} action={action} />
						))}
					</div>
				))}

				{view.rumour && <p className="px-2 pt-2 text-base leading-6 text-faded">{view.rumour}</p>}
			</div>
		)}
	</section>
);
