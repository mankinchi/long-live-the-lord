import { useState } from "react";
import { CastleBackdrop } from "#/ui/components/CastleBackdrop.tsx";
import { InkButton } from "#/ui/components/InkButton.tsx";
import { LordSheet } from "#/ui/components/LordSheet.tsx";
import { MessageLog } from "#/ui/components/MessageLog.tsx";
import { MomentDialog } from "#/ui/components/MomentDialog.tsx";
import { RefusedSaveDialog } from "#/ui/components/RefusedSaveDialog.tsx";
import { SaveDialog } from "#/ui/components/SaveDialog.tsx";
import { GameProvider, useGame } from "#/ui/GameProvider.tsx";
import { useSingleTab } from "#/ui/hooks/useSingleTab.ts";

const GameScreen = () => {
	const { view, refusedSave, saveProblem } = useGame();
	const [pickedPanelId, setPickedPanelId] = useState<string>();
	const [isZoomedIn, setIsZoomedIn] = useState(false);
	const [seenVisitId, setSeenVisitId] = useState<string>();
	const [isSaveOpen, setIsSaveOpen] = useState(false);

	const panel = view.panels.find(({ id }) => id === pickedPanelId) ?? view.panels[0];
	const visitorPanel = view.panels.find(({ visitor }) => visitor);
	const isVisitorSeen = visitorPanel?.id === panel?.id || seenVisitId === visitorPanel?.visitor?.id;

	const pickPanel = (panelId: string) => {
		if (visitorPanel && (panelId === visitorPanel.id || panel?.id === visitorPanel.id)) setSeenVisitId(visitorPanel.visitor?.id);
		setIsZoomedIn(panelId !== panel?.id || !isZoomedIn);
		setPickedPanelId(panelId);
	};

	return (
		<>
			<CastleBackdrop place={isZoomedIn && view.panels.length > 1 ? panel?.place : undefined} activity={panel?.activity} />

			<div className="relative flex h-full">
				<LordSheet view={view} panel={panel} newsPanelId={isVisitorSeen ? undefined : visitorPanel?.id} onPanelPick={pickPanel} />

				<div className="-ml-12 h-fit min-w-0 flex-1 bg-linear-to-b from-paper via-paper/85 to-transparent pt-5 pr-6 pb-16 pl-22">
					<div className="flex items-start justify-between gap-10">
						<div className="flex min-w-0 flex-col gap-2">
							{saveProblem && <p className="text-base leading-6 text-vermilion">{saveProblem}</p>}
							<MessageLog messages={view.messages} />
						</div>
						<InkButton onClick={() => setIsSaveOpen(true)}>Save</InkButton>
					</div>
				</div>
			</div>

			{refusedSave && <RefusedSaveDialog {...refusedSave} />}
			{!refusedSave && view.moment && <MomentDialog key={view.moment.id} moment={view.moment} />}
			{isSaveOpen && <SaveDialog onClose={() => setIsSaveOpen(false)} />}
		</>
	);
};

export const App = () => {
	const tab = useSingleTab();

	return (
		<main className="relative h-full overflow-hidden">
			{tab === "owner" && (
				<GameProvider>
					<GameScreen />
				</GameProvider>
			)}
			{tab === "duplicate" && <p className="p-12 font-brush text-3xl">The game is already open in another tab. Close it to play here.</p>}
		</main>
	);
};
