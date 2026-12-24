import { useMemo } from "react";
import { InkCanvas } from "#/ui/components/InkCanvas.tsx";
import { createMeterDrawing } from "#/ui/ink/draw.ts";
import { getSeedForText } from "#/ui/lib/seed.ts";

// limit marks the furthest the level can go for now, 0 to 1
type InkMeterProps = { label: string; level: number; tone?: "ink" | "vermilion"; size?: "small" | "large"; limit?: number };

export const InkMeter = ({ label, level, tone = "ink", size = "small", limit }: InkMeterProps) => {
	const seed = getSeedForText(label);
	const drawGhost = useMemo(() => createMeterDrawing(seed, "ghost"), [seed]);
	const drawInk = useMemo(() => createMeterDrawing(seed, tone), [seed, tone]);
	const percent = Math.min(100, Math.max(0, level * 100));

	return (
		<div
			role="meter"
			aria-label={label}
			aria-valuemin={0}
			aria-valuemax={100}
			aria-valuenow={Math.round(percent)}
			className={`relative ${size === "large" ? "h-7" : "h-3"}`}
		>
			<InkCanvas draw={drawGhost} />
			<InkCanvas
				draw={drawInk}
				style={{ maskImage: `linear-gradient(to right, black calc(${percent}% - 10px), transparent ${percent}%)` }}
			/>
			{limit !== undefined && limit < 1 && (
				<span
					className="absolute -inset-y-1 w-0.5 bg-vermilion"
					style={{ left: `${limit * 100}%` }}
					title="The most anyone can reach for now"
				/>
			)}
		</div>
	);
};
