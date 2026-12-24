export const OPENING = {
	title: "Long live the lord",
	text: "They say it when you wake, and when you sit, and when you leave a room. They mean it. You have so much power in you that nothing can kill you, and you have been alive for so long that it has stopped being something you do.\n\nThis morning you sighed, and something fell out of you and lay glowing on the rug. An ember: a splinter of your own power, the size of a plum. For a moment there was slightly less of you. It was the nicest thing to happen in four hundred years.\n\nAn ember makes whoever holds it a little stronger, and leaves you a little weaker. Give away enough of them, and one day somebody could finish you off properly. Sigh to work them loose. The brazier by your chair keeps them until you find someone who can use them.",
	choice: "Sigh again",
	after:
		"Half of your power went with the first ember. The next takes a third of what's left, and the one after that a quarter. They get smaller as there gets to be less of you.",
};

export const RECKONING = {
	title: "They have noticed",
	text: "The whole court is kneeling, even the quartermaster, who has bad knees. Omu, your steward, speaks for them. 'My lord, you are not yourself. You have been kind. We are frightened for you.' He is crying.\n\nOnly one thing will comfort them. You must be terrible again, for a year, and gather back all the power you put down. But you were paying attention on the way down, and nobody can make you forget it: what you learned stays with you, as lessons to spend afterwards. Choose how to be terrible. It will shape the year after.",
};

export const YEAR_LATER = {
	title: "A year later",
	choice: "Sit down again",
	ending: "'Long live the lord,' they say, so relieved. All of it is back, every ounce, and the castle is mended.",
};

export const getLessonsText = (lessons: number) =>
	`You kept ${lessons} lessons. Spend them at What You Learned. Whatever they buy is yours for good, however many times this happens.`;
