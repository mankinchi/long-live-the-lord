import { useState } from "react";
import { ChoiceCard } from "#/ui/components/ChoiceCard.tsx";
import { InkButton } from "#/ui/components/InkButton.tsx";
import { InkDialog } from "#/ui/components/InkDialog.tsx";
import { useGameStore } from "#/ui/GameProvider.tsx";

type RefusedSaveDialogProps = { reason: string; code: string };

export const RefusedSaveDialog = ({ reason, code }: RefusedSaveDialogProps) => {
	const store = useGameStore();
	const [isCopied, setIsCopied] = useState(false);
	const [isCopyBlocked, setIsCopyBlocked] = useState(false);

	const [problem, setProblem] = useState<string>();

	const beginNewGame = () => {
		try {
			store.giveUpRefusedSave();
		} catch (error) {
			setProblem(error instanceof Error ? error.message : String(error));
		}
	};

	const copyCode = async () => {
		try {
			await navigator.clipboard.writeText(code);
			setIsCopied(true);
		} catch {
			setIsCopyBlocked(true);
		}
	};

	return (
		<InkDialog title="Your save didn’t load">
			<p className="text-lg leading-8">{reason} It stays untouched until you begin a new game, and this browser keeps a copy after that.</p>
			{isCopyBlocked && (
				<textarea readOnly value={code} rows={3} className="resize-none border border-ink/40 bg-transparent p-3 text-sm break-all" />
			)}
			<div className="-mx-2">
				<ChoiceCard title={isCopied ? "Copied" : "Copy the old save"} onClick={copyCode} />
			</div>
			{problem && <p className="text-vermilion">{problem}</p>}
			<div className="-ml-3">
				<InkButton onClick={beginNewGame}>Begin a new game</InkButton>
			</div>
		</InkDialog>
	);
};
