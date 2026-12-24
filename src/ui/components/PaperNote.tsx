import type { ReactNode } from "react";
import { InkCanvas } from "#/ui/components/InkCanvas.tsx";
import { drawNote } from "#/ui/ink/draw.ts";

// keeps words readable over any part of the castle
export const PaperNote = ({ children, size = "fitted" }: { children: ReactNode; size?: "fitted" | "wide" }) => (
	<div className={`relative animate-soak ${size === "wide" ? "w-80 px-5 pt-3 pb-4" : "px-2 py-1"}`}>
		<InkCanvas draw={drawNote} />
		<div className="relative">{children}</div>
	</div>
);
