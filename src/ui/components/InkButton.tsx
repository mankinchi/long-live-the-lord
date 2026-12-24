import { type ReactNode, useId, useMemo } from "react";
import { VERMILION } from "#/render/brush.ts";
import { InkCanvas } from "#/ui/components/InkCanvas.tsx";
import { InkWash } from "#/ui/components/InkWash.tsx";
import { createRuleDrawing } from "#/ui/ink/draw.ts";
import { getSeedForText } from "#/ui/lib/seed.ts";

type InkButtonProps = {
	children: ReactNode;
	onClick: () => void;
	isSelected?: boolean;
	tone?: "ink" | "vermilion";
};

export const InkButton = ({ children, onClick, isSelected = false, tone = "ink" }: InkButtonProps) => {
	const seed = getSeedForText(useId());
	const colour = tone === "vermilion" ? VERMILION : undefined;
	const drawRule = useMemo(() => createRuleDrawing(seed + 1, colour), [seed, colour]);

	return (
		<button
			type="button"
			onClick={onClick}
			className={`group relative px-3 pt-1 pb-2 font-brush text-xl leading-7 ${tone === "vermilion" ? "text-vermilion" : isSelected ? "" : "text-ink/75 hover:text-ink"}`}
		>
			<InkWash seed={seed} colour={colour} />
			<span className="relative">{children}</span>
			<span className={`absolute inset-x-1 bottom-0 h-2 transition-opacity duration-300 ${isSelected ? "" : "opacity-0"}`}>
				<InkCanvas draw={drawRule} />
			</span>
		</button>
	);
};
