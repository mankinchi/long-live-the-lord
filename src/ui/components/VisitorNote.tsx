import type { VisitorView } from "#/engine/view.ts";
import { InkMeter } from "#/ui/components/InkMeter.tsx";
import { PaperNote } from "#/ui/components/PaperNote.tsx";
import { formatDuration } from "#/ui/lib/format.ts";

export const VisitorNote = ({ visitor }: { visitor: VisitorView }) => (
	<PaperNote size="wide">
		<div className="flex items-baseline justify-between gap-4">
			<h2 className="font-brush text-xl">{visitor.name}</h2>
			<p className="text-sm text-faded tabular-nums">{formatDuration(visitor.secondsLeft)}</p>
		</div>
		<p className="mb-2 text-sm leading-5 text-faded">{visitor.detail}</p>
		<InkMeter label="The climb" level={visitor.progress} />
	</PaperNote>
);
