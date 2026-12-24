import { type ReactNode, useId, useMemo } from "react";
import { VERMILION } from "#/render/brush.ts";
import { InkCanvas } from "#/ui/components/InkCanvas.tsx";
import { type DrawInk, createRuleDrawing, drawInkDot, drawRedDot } from "#/ui/ink/draw.ts";
import { getSeedForText } from "#/ui/lib/seed.ts";

// red: someone is waiting there; ink: it could be working
export type Call = "visitor" | "idle";

const DOTS: Record<Call, { draw: DrawInk; title: string }> = {
	visitor: { draw: drawRedDot, title: "Someone is on their way here" },
	idle: { draw: drawInkDot, title: "Nothing is under way here, and something could be" },
};

type InkButtonProps = {
	children: ReactNode;
	onClick: () => void;
	isSelected?: boolean;
	call?: Call;
	tone?: "ink" | "vermilion";
};

export const InkButton = ({ children, onClick, isSelected = false, call, tone = "ink" }: InkButtonProps) => {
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
			{call && (
				<span title={DOTS[call].title} className="absolute top-0.5 -right-0.5 size-3.5">
					<InkCanvas draw={DOTS[call].draw} />
				</span>
			)}
		</button>
	);
};
