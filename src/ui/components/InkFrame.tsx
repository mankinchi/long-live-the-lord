import { useMemo } from "react";
import { VERMILION } from "#/render/brush.ts";
import { InkCanvas } from "#/ui/components/InkCanvas.tsx";
import { createCardDrawing } from "#/ui/ink/draw.ts";

type InkFrameProps = { seed: number; isAvailable?: boolean; isNew?: boolean };

// thickens while its `group` parent is hovered and enabled
export const InkFrame = ({ seed, isAvailable = true, isNew = false }: InkFrameProps) => {
	const drawFrame = useMemo(() => createCardDrawing(seed, isAvailable ? "plain" : "faint"), [seed, isAvailable]);
	const drawNewFrame = useMemo(() => createCardDrawing(seed + 80, "bold", VERMILION), [seed]);
	const drawBoldFrame = useMemo(() => createCardDrawing(seed + 40, "bold"), [seed]);

	return (
		<>
			<InkCanvas draw={isNew ? drawNewFrame : drawFrame} />
			<InkCanvas draw={drawBoldFrame} className="opacity-0 transition-opacity duration-150 group-enabled:group-hover:opacity-100" />
		</>
	);
};
