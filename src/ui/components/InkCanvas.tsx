import { useEffect, useRef } from "react";
import { observePixels } from "#/lib/observe-pixels.ts";
import type { DrawInk } from "#/ui/ink/draw.ts";

type InkCanvasProps = { draw: DrawInk; className?: string; style?: React.CSSProperties };

// `draw` must keep its identity between renders, or the ink is redrawn each time
export const InkCanvas = ({ draw, className = "", style }: InkCanvasProps) => {
	const ref = useRef<HTMLCanvasElement>(null);

	useEffect(() => {
		const canvas = ref.current!;

		return observePixels(canvas, () => {
			const { clientWidth: width, clientHeight: height } = canvas;
			if (width === 0 || height === 0) return;

			canvas.width = Math.round(width * devicePixelRatio);
			canvas.height = Math.round(height * devicePixelRatio);
			const context = canvas.getContext("2d")!;
			context.scale(devicePixelRatio, devicePixelRatio);
			draw(context, width, height);
		});
	}, [draw]);

	return <canvas ref={ref} aria-hidden className={`pointer-events-none absolute inset-0 size-full ${className}`} style={style} />;
};
