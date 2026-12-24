import { useState } from "react";
import { ChoiceCard } from "#/ui/components/ChoiceCard.tsx";
import { InkButton } from "#/ui/components/InkButton.tsx";
import { InkDialog } from "#/ui/components/InkDialog.tsx";
import { useGameStore } from "#/ui/GameProvider.tsx";
import { formatMoment } from "#/ui/lib/format.ts";

type Notice = { text: string; isProblem: boolean };

export const SaveDialog = ({ onClose }: { onClose: () => void }) => {
	const store = useGameStore();
	const [code, setCode] = useState("");
	const [notice, setNotice] = useState<Notice>();
	const [isStartingOver, setIsStartingOver] = useState(false);
	const [replacedGames] = useState(store.listReplacedGames);
	const [refusedSaves] = useState(store.listRefusedSaves);

	const copyCode = async (copiedCode: string) => {
		try {
			await navigator.clipboard.writeText(copiedCode);
			setNotice({ text: "Copied.", isProblem: false });
		} catch {
			setCode(copiedCode);
			setNotice({ text: "The browser blocked copying. The code is in the box below.", isProblem: true });
		}
	};

	const replaceGame = (replace: () => void) => {
		try {
			replace();
			onClose();
		} catch (error) {
			setIsStartingOver(false);
			setNotice({ text: error instanceof Error ? error.message : String(error), isProblem: true });
		}
	};

	if (isStartingOver) {
		return (
			<InkDialog title="Start over?" onClose={onClose}>
				<p className="text-lg leading-8">This game ends here and a new one begins. You can bring this one back from the save screen.</p>
				<div className="-mx-2 flex flex-col gap-3">
					<ChoiceCard title="No, keep playing" onClick={onClose} />
					<ChoiceCard title="Yes, start over" onClick={() => replaceGame(store.startOver)} />
				</div>
			</InkDialog>
		);
	}

	return (
		<InkDialog title="Your save" onClose={onClose}>
			<p className="text-base leading-7">The game saves itself in this browser. A save code carries it to another one.</p>
			<div className="-mx-2 flex flex-col gap-3">
				<ChoiceCard title="Copy my save code" onClick={() => copyCode(store.exportCode())} />
				{replacedGames.map(({ keptAt, code: replacedCode }) => (
					<ChoiceCard
						key={keptAt}
						title={`Bring back the game from ${formatMoment(keptAt)}`}
						detail="Swaps it with this one."
						onClick={() => replaceGame(() => store.importCode(replacedCode))}
					/>
				))}
				{refusedSaves.map(({ keptAt, code: refusedCode }) => (
					<ChoiceCard
						key={keptAt}
						title={`Copy the save that didn’t load on ${formatMoment(keptAt)}`}
						onClick={() => copyCode(refusedCode)}
					/>
				))}
			</div>

			<label className="flex flex-col gap-2 text-base">
				Paste a save code to replace this game
				<textarea
					value={code}
					onChange={(event) => setCode(event.target.value)}
					rows={3}
					spellCheck={false}
					className="resize-none border border-ink/40 bg-transparent p-3 text-sm break-all"
				/>
			</label>

			{notice && <p className={notice.isProblem ? "text-vermilion" : ""}>{notice.text}</p>}

			<div className="-mx-3 flex justify-between">
				<div className="flex gap-3">
					{code.trim() !== "" && <InkButton onClick={() => replaceGame(() => store.importCode(code))}>Load this code</InkButton>}
					<InkButton onClick={onClose}>Close</InkButton>
				</div>
				<InkButton tone="vermilion" onClick={() => setIsStartingOver(true)}>
					Start over
				</InkButton>
			</div>
		</InkDialog>
	);
};
