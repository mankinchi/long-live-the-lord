import type { MessageView } from "#/engine/view.ts";

const MOST_SHOWN = 3;
const TONES: Record<MessageView["tone"], string> = { calm: "", warning: "font-bold", grave: "font-bold text-vermilion" };

// each line fades by itself some seconds after it appears
export const MessageLog = ({ messages, isPaused }: { messages: MessageView[]; isPaused: boolean }) => (
	<ol className="flex flex-col items-start gap-1 text-lg leading-7">
		{messages
			.slice(-MOST_SHOWN)
			.toReversed()
			.map(({ id, text, tone }) => (
				<li
					key={id}
					className={`animate-linger ${isPaused ? "paused" : ""} rounded-sm bg-paper/85 px-3 shadow-lg shadow-paper/80 ${TONES[tone]}`}
				>
					{text}
				</li>
			))}
	</ol>
);
