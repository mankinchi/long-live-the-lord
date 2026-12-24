import type { GameView, PanelView } from "#/engine/view.ts";
import { ActionCard } from "#/ui/components/ActionCard.tsx";
import { BuyAmountPicker } from "#/ui/components/BuyAmountPicker.tsx";
import { type Call, InkButton } from "#/ui/components/InkButton.tsx";
import { InkCanvas } from "#/ui/components/InkCanvas.tsx";
import { InkMeter } from "#/ui/components/InkMeter.tsx";
import { VisitorCard } from "#/ui/components/VisitorCard.tsx";
import { drawSheet } from "#/ui/ink/draw.ts";

type LordSheetProps = {
	view: GameView;
	panel?: PanelView;
	// marked until the player uses it or points at it
	newActionId?: string;
	getCall: (panel: PanelView) => Call | undefined;
	onPanelPick: (panelId: string) => void;
	onNewSeen: () => void;
};

export const LordSheet = ({ view, panel, newActionId, getCall, onPanelPick, onNewSeen }: LordSheetProps) => (
	<section className="relative flex h-full w-5/12 min-w-120 animate-soak flex-col gap-3 pt-5 pr-14 pl-10">
		<InkCanvas draw={drawSheet} />

		<div className="relative grid grid-cols-[1fr_8rem] items-center gap-5">
			<p className="text-base leading-6 font-bold">{view.goal.text}</p>
			<InkMeter label="The goal" level={view.goal.progress} />
		</div>

		{view.panels.length > 1 && (
			<nav className="relative -ml-3 flex flex-wrap gap-x-2">
				{view.panels.map((item) => (
					<InkButton key={item.id} isSelected={item.id === panel?.id} call={getCall(item)} onClick={() => onPanelPick(item.id)}>
						{item.title}
					</InkButton>
				))}
			</nav>
		)}

		{panel && (
			<div key={panel.id} className="relative -mr-4 -ml-3 flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto pt-1 pr-4 pb-8 pl-1">
				{panel.visitor && <VisitorCard visitor={panel.visitor} />}
				{panel.intro && <p className="px-2 text-base leading-6 text-faded">{panel.intro}</p>}

				{panel.actions.some(({ buyTimes }) => buyTimes !== undefined) && <BuyAmountPicker />}

				{[...Map.groupBy(panel.actions, ({ group }) => group)].map(([group, actions]) => (
					<div key={group ?? ""} className="flex flex-col gap-3">
						{group && <h2 className="mt-2 px-2 font-brush text-lg leading-6">{group}</h2>}
						{actions.map((action) => (
							<ActionCard key={action.id} action={action} isNew={action.id === newActionId} onNewSeen={onNewSeen} />
						))}
					</div>
				))}

				{view.rumour && <p className="px-2 pt-2 text-base leading-6 text-faded">{view.rumour}</p>}
			</div>
		)}
	</section>
);
