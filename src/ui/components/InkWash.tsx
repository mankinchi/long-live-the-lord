import { useMemo } from "react";
import type { Rgb } from "#/render/brush.ts";
import { InkCanvas } from "#/ui/components/InkCanvas.tsx";
import { createWashDrawing } from "#/ui/ink/draw.ts";

// soaks in while its `group` parent is hovered and enabled
export const InkWash = ({ seed, colour }: { seed: number; colour?: Rgb }) => {
	const draw = useMemo(() => createWashDrawing(seed, colour), [seed, colour]);

	return <InkCanvas draw={draw} className="opacity-0 transition-opacity duration-300 group-enabled:group-hover:opacity-100" />;
};
