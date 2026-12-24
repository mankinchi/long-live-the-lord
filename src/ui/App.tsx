import { useState } from "react";
import type { MomentView, PanelView } from "#/engine/view.ts";
import { CastleBackdrop } from "#/ui/components/CastleBackdrop.tsx";
import type { Call } from "#/ui/components/InkButton.tsx";
import { LordSheet } from "#/ui/components/LordSheet.tsx";
import { MessageLog } from "#/ui/components/MessageLog.tsx";
import { MomentDialog } from "#/ui/components/MomentDialog.tsx";
import { RefusedSaveDialog } from "#/ui/components/RefusedSaveDialog.tsx";
import { SaveDialog } from "#/ui/components/SaveDialog.tsx";
import { TopStrip } from "#/ui/components/TopStrip.tsx";
import { GameProvider, useGame } from "#/ui/GameProvider.tsx";
import { useSingleTab } from "#/ui/hooks/useSingleTab.ts";

const GameScreen = () => {
	const { view, refusedSave, saveProblem } = useGame();
	const [pickedPanelId, setPickedPanelId] = useState<string>();
	const [isZoomedIn, setIsZoomedIn] = useState(false);
	const [seenVisitId, setSeenVisitId] = useState<string>();
	const [newActionId, setNewActionId] = useState<string>();
	const [isSaveOpen, setIsSaveOpen] = useState(false);

	const panel = view.panels.find(({ id }) => id === pickedPanelId) ?? view.panels[0];
	const visitorPanel = view.panels.find(({ visitor }) => visitor);

	const getCall = ({ id, visitor, isIdle }: PanelView): Call | undefined => {
		if (id === panel?.id) return undefined;
		if (visitor && visitor.id !== seenVisitId) return "visitor";
		return isIdle ? "idle" : undefined;
	};

	const openPanel = (panelId: string) => {
		// a visitor counts as seen on entering their area and on leaving it
		if (visitorPanel && (panelId === visitorPanel.id || panel?.id === visitorPanel.id)) setSeenVisitId(visitorPanel.visitor?.id);
		setPickedPanelId(panelId);
	};

	const pickPanel = (panelId: string) => {
		setIsZoomedIn(panelId !== panel?.id || !isZoomedIn);
		openPanel(panelId);
	};

	const showIntroduced = ({ introduces }: MomentView) => {
		if (!introduces) return;
		openPanel(introduces.panelId);
		setNewActionId(introduces.actionId);
		setIsZoomedIn(true);
	};

	return (
		<>
			<CastleBackdrop place={isZoomedIn && view.panels.length > 1 ? panel?.place : undefined} activity={panel?.activity} />

			<div className="relative flex h-full flex-col">
				<TopStrip view={view} onSaveOpen={() => setIsSaveOpen(true)} />

				<div className="-mt-3 flex min-h-0 flex-1">
					<LordSheet
						view={view}
						panel={panel}
						newActionId={newActionId}
						getCall={getCall}
						onPanelPick={pickPanel}
						onNewSeen={() => setNewActionId(undefined)}
					/>

					<div className="flex min-w-0 flex-1 flex-col gap-2 px-6 pt-8">
						{saveProblem && <p className="bg-paper/85 px-3 text-base leading-6 text-vermilion">{saveProblem}</p>}
						<MessageLog messages={view.messages} isPaused={view.moment !== undefined} />
					</div>
				</div>
			</div>

			{refusedSave && <RefusedSaveDialog {...refusedSave} />}
			{!refusedSave && view.moment && (
				<MomentDialog key={view.moment.id} moment={view.moment} onChosen={() => showIntroduced(view.moment!)} />
			)}
			{isSaveOpen && <SaveDialog onClose={() => setIsSaveOpen(false)} />}
		</>
	);
};

export const App = () => {
	const tab = useSingleTab();

	return (
		<main className="relative h-full overflow-clip">
			{tab === "owner" && (
				<GameProvider>
					<GameScreen />
				</GameProvider>
			)}
			{tab === "duplicate" && <p className="p-12 font-brush text-3xl">The game is already open in another tab. Close it to play here.</p>}
		</main>
	);
};
