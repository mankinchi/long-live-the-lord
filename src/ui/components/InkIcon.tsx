import type { IconId } from "#/engine/view.ts";
import { InkCanvas } from "#/ui/components/InkCanvas.tsx";
import { ICONS } from "#/ui/ink/icons.ts";

type InkIconProps = { icon: IconId; size?: "small" | "large" };

export const InkIcon = ({ icon, size = "large" }: InkIconProps) => (
	<span className={`relative block shrink-0 ${size === "large" ? "size-13" : "size-6.5"}`}>
		<InkCanvas draw={ICONS[icon]} />
	</span>
);
