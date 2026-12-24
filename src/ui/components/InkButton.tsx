import { type ReactNode, useId, useMemo } from "react";
import { VERMILION } from "#/render/brush.ts";
import { InkCanvas } from "#/ui/components/InkCanvas.tsx";
import { createRuleDrawing, drawDot } from "#/ui/ink/draw.ts";
import { getSeedForText } from "#/ui/lib/seed.ts";

type InkButtonProps = {
	children: ReactNode;
	onClick: () => void;
	isSelected?: boolean;
	hasNews?: boolean;
	tone?: "ink" | "vermilion";
};

export const InkButton = ({ children, onClick, isSelected = false, hasNews = false, tone = "ink" }: InkButtonProps) => {
	const seed = getSeedForText(useId());
	const colour = tone === "vermilion" ? VERMILION : undefined;
	const drawRule = useMemo(() => createRuleDrawing(seed, colour), [seed, colour]);

	return (
		<button
			type="button"
			onClick={onClick}
			className={`group relative px-3 pt-1 pb-2 font-brush text-xl leading-7 ${tone === "vermilion" ? "text-vermilion" : isSelected ? "" : "text-ink/75 hover:text-ink"}`}
		>
			{children}
			<span
				className={`absolute inset-x-1 bottom-0 h-2 transition-opacity duration-150 ${isSelected ? "" : "opacity-0 group-hover:opacity-50"}`}
			>
				<InkCanvas draw={drawRule} />
			</span>
			{hasNews && (
				<span className="absolute top-0.5 -right-0.5 size-3.5">
					<InkCanvas draw={drawDot} />
				</span>
			)}
		</button>
	);
};
