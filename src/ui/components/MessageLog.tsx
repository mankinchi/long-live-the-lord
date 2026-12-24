import type { MessageView } from "#/engine/view.ts";

const SHOWN_MESSAGES = 5;
const FADES = ["opacity-100", "opacity-80", "opacity-60", "opacity-45", "opacity-30"];
const TONES: Record<MessageView["tone"], string> = { calm: "", warning: "font-bold", grave: "font-bold text-vermilion" };

export const MessageLog = ({ messages }: { messages: MessageView[] }) => {
	const shownMessages = messages.slice(-SHOWN_MESSAGES);

	return (
		<ol className="flex flex-col gap-1 text-lg leading-7">
			{shownMessages.map(({ id, text, tone }, index) => {
				const age = shownMessages.length - 1 - index;
				return (
					<li key={id} className={`${FADES[age]} ${TONES[tone]} transition-opacity duration-700 ${age === 0 ? "animate-soak" : ""}`}>
						{text}
					</li>
				);
			})}
		</ol>
	);
};
