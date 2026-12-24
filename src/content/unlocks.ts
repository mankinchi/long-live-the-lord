import type { Game } from "#/engine/state.ts";

export type Unlock = {
	id: string;
	isReached: (game: Game) => boolean;
	// shown while this is the next thing to find
	rumour?: string;
	message?: string;
};

const hasReset = ({ legacy }: Game) => legacy.resets > 0;
const hasTravelled = ({ run }: Game, roadId: string) => (run.uses[`road:${roadId}`] ?? 0) > 0;

// in the order they are expected
export const UNLOCKS: Unlock[] = [
	{ id: "surrenders", isReached: ({ run }) => run.gathered >= 8, rumour: "It would be easier if you weren't sitting up so straight." },
	{
		id: "barracks",
		isReached: ({ run, legacy }) => legacy.resets > 0 || run.gathered >= 40,
		rumour: "Below the window, forty people are standing in rows with nothing to do.",
		message: "Embers are no use on the floor. The soldiers in the yard look as if they could use one each.",
	},
	{
		id: "brazier",
		isReached: ({ run }) => run.gathered >= 120,
		message: "Someone has put a brazier beside you, to keep the embers off the rug. Nobody asks where they come from.",
	},
	{
		id: "roads",
		isReached: ({ run }) => run.trained >= 15 || run.stock.soldiers >= 15,
		rumour: "Fifteen soldiers would be enough to send some of them somewhere.",
		message: "There are enough soldiers now that some could be lost on the way to a quarry.",
	},
	{ id: "material:iron", isReached: (game) => hasTravelled(game, "quarry") },
	{
		id: "workshop",
		isReached: (game) => hasTravelled(game, "quarry"),
		rumour: "There is an old workshop under the east stair. All it lacks is iron.",
		message: "You unlock the old workshop yourself. The key was in your pocket. It has always been in your pocket.",
	},
	{
		id: "stair",
		isReached: ({ run, legacy }) => (run.uses["make:blade"] ?? 0) > 1 || run.seconds >= (legacy.resets > 0 ? 240 : 720),
		rumour: "Two good blades, and nobody to be stabbed by.",
	},
	{ id: "suspicion", isReached: ({ run }) => run.fights >= 1, rumour: "Someone is on the stair." },
	{
		id: "habits",
		isReached: ({ run }) => run.fights >= 1,
		message: "They had one chance, and you were too good. You could stop being so good.",
	},
	{
		id: "court",
		isReached: ({ run }) => run.fights >= 1 && run.shed >= 500,
		rumour: "Omu has been standing outside the door with a timetable.",
		message: "The court would like to help. This is the most dangerous thing that has happened all year.",
	},
	{
		id: "monastery",
		isReached: ({ run }) => run.fights >= 1,
		message: "The visitor was out of breath. There is a herb for that, and a lake it grows beside.",
	},
	{ id: "material:moonwort", isReached: (game) => hasTravelled(game, "monastery") },
	{
		id: "appearances",
		isReached: ({ run }) => run.suspicion >= 0.12,
		rumour: "The servants have started to whisper kindly.",
		message: "A servant asked if you were feeling well. You will have to do something about that.",
	},
	{
		id: "village",
		isReached: ({ run }) => run.fights >= 2,
		rumour: "One more visitor, and someone will need a map.",
		message: "The last one got lost twice on the way up and apologised to a broom cupboard. You will need paper.",
	},
	{ id: "material:paper", isReached: (game) => hasTravelled(game, "village") },
	{
		id: "laws",
		isReached: ({ run }) => (run.uses["road:village"] ?? 0) > 1,
		rumour: "With enough paper, a person could make a law.",
		message: "You find you can still make laws. People follow them. You had meant to test that more carefully.",
	},
	{
		id: "border",
		isReached: ({ run }) => run.suspicion >= 0.3,
		message: "Ruda suggests a march along the border, with drums. Nothing calms people like a threat.",
	},
	{
		id: "slip",
		isReached: ({ run }) => run.suspicion >= 0.5,
		rumour: "They watch you now. Lovingly.",
		message: "They know something is wrong. You could go on hiding it. You could also not.",
	},
	{ id: "end", isReached: (game) => hasReset(game), rumour: "It is only a matter of time before somebody says something." },
];
