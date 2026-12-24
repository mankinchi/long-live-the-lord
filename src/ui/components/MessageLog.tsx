import type { MessageView } from "#/engine/view.ts";

const FADES = ["", "opacity-65", "opacity-40"];
const TONES: Record<MessageView["tone"], string> = { calm: "", warning: "font-bold", grave: "font-bold text-vermilion" };

export const MessageLog = ({ messages }: { messages: MessageView[] }) => (
	<ol className="flex flex-col gap-1 text-lg leading-7">
		{messages
			.slice(-FADES.length)
			.toReversed()
			.map(({ id, text, tone }, age) => (
				<li key={id} className={`${FADES[age]} ${TONES[tone]} transition-opacity duration-700 ${age === 0 ? "animate-soak" : ""}`}>
					{text}
				</li>
			))}
	</ol>
);
