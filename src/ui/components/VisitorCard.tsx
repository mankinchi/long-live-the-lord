import type { VisitorView } from "#/engine/view.ts";
import { InkMeter } from "#/ui/components/InkMeter.tsx";
import { formatDuration } from "#/ui/lib/format.ts";

export const VisitorCard = ({ visitor }: { visitor: VisitorView }) => (
	<section className="px-2">
		<div className="flex items-baseline justify-between gap-4">
			<h2 className="font-brush text-2xl text-vermilion">{visitor.name}</h2>
			<p className="text-base tabular-nums">
				{visitor.secondsLeft > 0 ? `at the door in ${formatDuration(visitor.secondsLeft)}` : "at the door"}
			</p>
		</div>
		<p className="mb-2 text-base leading-6 text-faded">{visitor.detail}</p>
		<InkMeter label="The climb" level={visitor.progress} tone="vermilion" />
		<div className="mt-2 grid grid-cols-[auto_1fr] items-center gap-4">
			<span className="text-base">How close to killing you</span>
			<InkMeter label="How close to killing you" level={visitor.closeness} limit={visitor.reach} />
		</div>
	</section>
);
