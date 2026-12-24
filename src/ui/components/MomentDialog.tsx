import { useState } from "react";
import type { MomentView } from "#/engine/view.ts";
import { ChoiceCard } from "#/ui/components/ChoiceCard.tsx";
import { InkDialog } from "#/ui/components/InkDialog.tsx";
import { useGameStore } from "#/ui/GameProvider.tsx";

const SETTLE_MS = 400;

type MomentDialogProps = { moment: MomentView; onChosen: () => void };

export const MomentDialog = ({ moment, onChosen }: MomentDialogProps) => {
	const store = useGameStore();
	const [openedAt] = useState(() => performance.now());

	const choose = (choiceId: string) => {
		// a double-click on one moment must not answer the next
		if (performance.now() - openedAt < SETTLE_MS) return;
		store.act(choiceId);
		onChosen();
	};

	return (
		<InkDialog title={moment.title}>
			<p className="text-lg leading-8 whitespace-pre-line">{moment.text}</p>
			<div className="-mx-2 flex flex-col gap-3">
				{moment.choices.map(({ id, title, detail, icon }) => (
					<ChoiceCard key={id} title={title} detail={detail} icon={icon} onClick={() => choose(id)} />
				))}
			</div>
		</InkDialog>
	);
};
