export const OPENING = {
	title: "Long live the lord",
	text: "They say it when you wake, when you sit down, and when you leave a room, and they mean it. You have a trillion power. Nothing alive can kill you, and nothing has come near it for four hundred years.\n\nYou're tired. You would like to lose a fight: just one, properly, to somebody who deserves to win it. That can't happen while you have any power left. So your power has to go, all of it, down to nothing.\n\nThis morning you sighed, and something small and bright fell out of you onto the rug. An ember. It took 10 of your power with it. It was the nicest thing to happen in years.\n\nSo sigh, and collect the embers. Each one leaves you 10 power weaker, and embers will pay for whatever else it takes. At one sigh a second it would be done in about three thousand years, so you are going to need help.",
	choice: "Sigh again",
	after: "That was one ember, and it took 10 power with it. You have 999,999,999,990 left.",
};

export const RECKONING = {
	title: "They have noticed",
	text: "The whole court is kneeling, even the ones with bad knees. Omu speaks for them. 'My lord, you aren't yourself. You've been kind. We're frightened for you.' Omu is crying.\n\nOnly one thing will comfort them. You will have to be terrible again, for a whole year. You'll lose everything you've bought and built, and your power will come back, and five times as much of it, because people will be more afraid of you.\n\nBut you were paying attention on the way down, and nobody can make you forget what you learned. You'll have lessons to spend, and with those you'll be back where you are now in a fraction of the time. What you choose now shapes the time after it. How do you want to be terrible?",
};

export const YEAR_LATER = {
	title: "A year later",
	choice: "Sit down again",
};

export const getYearLaterText = ({
	power,
	earned,
	held,
	hasHelpers,
}: {
	power: string;
	earned: number;
	held: number;
	hasHelpers: boolean;
}) =>
	`'Long live the lord,' they say, so relieved. The castle is mended${hasHelpers ? ", the ones who looked after your errands never stopped" : ""}, and people are more afraid of you than they used to be. That has made you stronger: you have ${power} power.\n\nBut you know how it's done now. You kept ${earned} lessons${held > earned ? `, which makes ${held} with the ones you hadn't spent` : ""}. Spend them at What You Learned. Whatever they buy is yours for good, however many times you have to start again.`;

export const CHANGED_RULES = {
	title: "While you were asleep",
	text: "Somebody has been tidying. A few things in the castle work differently now.\n\nYour power is one long number that counts down, and every ember takes the same amount with it. Spare blades, tonics and maps have been put to use: the soldiers carry the blades, you drank the tonics, and the parties have the maps. Roads and the Workshop can be told to repeat, once you've found somebody to look after them.\n\nEach family of visitors now fights in its own way. The Stair says how, and what would help the one who is climbing. Your bad habits have become sabotage there, one step at a time. How near anyone can get to killing you depends on your power now: every milestone you pass lets them get nearer.",
};
