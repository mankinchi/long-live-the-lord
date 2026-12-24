import type { GameView } from "#/engine/view.ts";
import { formatRate } from "#/ui/lib/format.ts";

// keeps two lines free, so that the cards stay put as influences come and go
export const PowerSources = ({ sources }: { sources: GameView["power"]["sources"] }) => (
	<ul className="mt-2 flex min-h-10 flex-wrap content-start gap-x-5 text-sm leading-5">
		{sources.map(({ label, perSecond }) => (
			<li key={label}>
				<span className="text-faded">{label}</span> <span className="tabular-nums">{formatRate(perSecond)}</span>
			</li>
		))}
	</ul>
);
