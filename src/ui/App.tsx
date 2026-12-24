import { useState } from "react";
import { CastleBackdrop } from "#/ui/components/CastleBackdrop.tsx";
import { InkButton } from "#/ui/components/InkButton.tsx";
import { LordSheet } from "#/ui/components/LordSheet.tsx";
import { MessageLog } from "#/ui/components/MessageLog.tsx";
import { MomentDialog } from "#/ui/components/MomentDialog.tsx";
import { PaperNote } from "#/ui/components/PaperNote.tsx";
import { RefusedSaveDialog } from "#/ui/components/RefusedSaveDialog.tsx";
import { SaveDialog } from "#/ui/components/SaveDialog.tsx";
import { VisitorNote } from "#/ui/components/VisitorNote.tsx";
import { GameProvider, useGame } from "#/ui/GameProvider.tsx";
import { useSingleTab } from "#/ui/hooks/useSingleTab.ts";

const GameScreen = () => {
	const { view, refusedSave, saveProblem } = useGame();
	const [pickedPanelId, setPickedPanelId] = useState<string>();
	const [isZoomedIn, setIsZoomedIn] = useState(false);
	const [isSaveOpen, setIsSaveOpen] = useState(false);

	const panel = view.panels.find(({ id }) => id === pickedPanelId) ?? view.panels[0];
	const pickPanel = (panelId: string) => {
		setIsZoomedIn(panelId !== panel?.id || !isZoomedIn);
		setPickedPanelId(panelId);
	};

	return (
		<>
			<CastleBackdrop place={isZoomedIn && view.panels.length > 1 ? panel?.place : undefined} activity={panel?.activity} />

			<div className="relative flex h-full">
				<LordSheet view={view} panel={panel} onPanelPick={pickPanel} />

				<div className="flex min-w-0 flex-1 flex-col justify-between">
					<div className="flex items-start justify-between gap-6 pt-4 pr-6 pl-8">
						<div className="flex flex-col gap-3">
							{view.visitor && <VisitorNote visitor={view.visitor} />}
							{saveProblem && (
								<PaperNote size="wide">
									<p className="text-sm leading-5 text-vermilion">{saveProblem}</p>
								</PaperNote>
							)}
						</div>
						<PaperNote>
							<InkButton onClick={() => setIsSaveOpen(true)}>Save</InkButton>
						</PaperNote>
					</div>

					<div className="-ml-12 bg-linear-to-t from-paper via-paper/85 to-transparent pt-16 pr-14 pb-7 pl-30">
						<MessageLog messages={view.messages} />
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
