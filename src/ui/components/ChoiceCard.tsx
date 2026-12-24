import { useMemo } from "react";
import type { IconId } from "#/engine/view.ts";
import { InkCanvas } from "#/ui/components/InkCanvas.tsx";
import { InkIcon } from "#/ui/components/InkIcon.tsx";
import { InkWash } from "#/ui/components/InkWash.tsx";
import { createCardDrawing } from "#/ui/ink/draw.ts";
import { getSeedForText } from "#/ui/lib/seed.ts";

type ChoiceCardProps = { title: string; detail?: string; icon?: IconId; onClick: () => void };

export const ChoiceCard = ({ title, detail, icon, onClick }: ChoiceCardProps) => {
	const seed = getSeedForText(title);
	const drawFrame = useMemo(() => createCardDrawing(seed, true), [seed]);

	return (
		<button type="button" onClick={onClick} className="group relative w-full px-6 py-4 text-left">
			<InkCanvas draw={drawFrame} />
			<InkWash seed={seed} />
			<span className="relative flex items-center gap-4">
				{icon && <InkIcon icon={icon} />}
				<span>
					<span className="block font-brush text-xl leading-7">{title}</span>
					{detail && <span className="block text-sm leading-5 text-faded">{detail}</span>}
				</span>
			</span>
		</button>
	);
};
