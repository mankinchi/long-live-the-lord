import { MEMORIES } from "#/content/memories.ts";
import { PAPER_FOR_A_REPLY } from "#/content/moods.ts";
import { MILESTONES, MOST_REACH, REACH_PER_MILESTONE } from "#/content/power.ts";
import { countTrips, getMilestoneLoss, getPower, getReach, getSoldierCost, hasUnlocked } from "#/engine/formulas.ts";
import type { Game } from "#/engine/state.ts";
import { formatPercent, formatWholePower } from "#/engine/text.ts";
import type { IconId, MomentView } from "#/engine/view.ts";

export type Story = {
	icon: IconId;
	title: string;
	text: string | ((game: Game) => string);
	// where the player should look next
	introduces?: MomentView["introduces"];
};

export type Unlock = {
	id: string;
	isReached: (game: Game) => boolean;
	// shown while this is the next thing to find
	rumour?: string;
	isRumoured?: (game: Game) => boolean;
	// told in a window of its own, the first time in a whole game
	story?: Story;
	// nothing he did brings it on, so it can keep a little distance from the story before it
	canWait?: boolean;
};

const hasReset = ({ legacy }: Game) => legacy.resets > 0;

const hasPassed = (game: Game, milestoneId: string) =>
	game.run.lost >=
	getMilestoneLoss(
		game,
		MILESTONES.find(({ id }) => id === milestoneId)!,
	);

const isClimbing = ({ run }: Game, familyId: string) => run.visitor?.familyId === familyId && run.visitor.remaining > 0;

// in the order they should be told when several are ready
export const UNLOCKS: Unlock[] = [
	{
		id: "barracks",
		isReached: (game) => hasReset(game) || hasPassed(game, "bruise"),
		story: {
			icon: "soldier",
			title: "The first bruise",
			text: (game) =>
				`You walked through the yard this morning, and a soldier's practice sword caught you on the elbow. It hurt. Nothing has hurt for four hundred years. An ember fell out of your sleeve.\n\nThe soldier has gone white. You have announced that from now on they will all practise on you. They think it's a punishment.\n\nTrain soldiers in the Barracks, for ${getSoldierCost(game)} embers to begin with. Every soldier knocks embers loose from you, every second, whether you sigh or not.`,
			introduces: { panelId: "barracks", actionId: "train" },
		},
	},
	{
		id: "sabotage",
		isReached: (game) => hasPassed(game, "badHabits"),
		story: {
			icon: "tiltedCrown",
			title: "An inside job",
			text: "Your back hurts, from sitting badly. You used to be strong enough to sit however you liked.\n\nIt gives you an idea. Four hundred years of good habits are holding you together: good posture, good footwork, a good night's sleep. Nobody else is close enough to spoil them. It will have to be you.\n\nCall it sabotage. At the Throne you can ruin the way you sit, so that every sigh gives more embers. In the Barracks you can ruin the way you fight, so that every soldier knocks more of them loose.",
			introduces: { panelId: "throne", actionId: "upgrade:slouch" },
		},
	},
	{
		id: "roads",
		isReached: (game) => hasPassed(game, "stillGround"),
		story: {
			icon: "signpost",
			title: "Carts on the road",
			text: "The ground used to shake whenever you walked, so for miles around people stayed indoors. It has stopped. This morning there were carts on the road, and somebody was whistling.\n\nTwo valleys away is an old quarry with good iron in it. Some of your soldiers could fetch it. Now and then one of them will meet somebody and stay there, and you wouldn't dream of stopping it.\n\nSend a party out from the Roads. The others practise harder while they're gone, so just as many embers come loose.",
			introduces: { panelId: "roads", actionId: "road:quarry" },
		},
	},
	{ id: "material:iron", isReached: (game) => countTrips(game, "quarry") > 0 },
	{
		id: "workshop",
		isReached: (game) => countTrips(game, "quarry") > 0,
		story: {
			icon: "key",
			title: "The key in your pocket",
			text: "The party is back, with a cart full of iron. You know what to do with iron. You were a smith once, before you were a lord. Your workshop is still there, under the east stair, and the key has been in your pocket the whole time.\n\nThe soldiers have only ever had wooden swords. Forge real ones for them in the Workshop, and every blow in the yard will knock more embers loose.",
			introduces: { panelId: "workshop", actionId: "make:arms" },
		},
	},
	{
		id: "stair",
		isReached: (game) => hasPassed(game, "rumour"),
		story: {
			icon: "raisedSword",
			title: "Someone is coming to kill you",
			text: (game) =>
				`People have started to say that the lord can be hurt. Most of them only say it. One of them has packed a bag.\n\nThe name is Kesh Varo, of a family that used to make swords, and right now Kesh is walking up the long stair to your door, to kill you. The court calls these people visitors. You've put on a clean robe.\n\nKesh will do whatever Kesh can, but the more power you have, the less anyone can do. As you are now, nobody could get more than ${formatPercent(getReach(game))} of the way to killing you. Every milestone you pass adds ${formatPercent(REACH_PER_MILESTONE)}, up to ${formatPercent(MOST_REACH)}. The last step is only possible once your power is 0. Then you lose, and that's what you are here for.\n\nUntil then, every fight knocks embers out of you, and a closer one knocks out far more. The Stair shows how close they would get, and what would help them.`,
			introduces: { panelId: "stair" },
		},
	},
	{
		id: "suspicion",
		isReached: ({ run }) => run.fights >= 1 || (run.visitor !== null && run.visitor.remaining < run.visitor.duration * 0.6),
		story: {
			icon: "heavyEye",
			title: "Are you feeling well, my lord?",
			text: "The court loves you. That's the difficulty. If they knew that you wanted to lose, they would stop you, kindly, with soup. So they mustn't know. But they notice when you're gentle, and they notice when you're weak.\n\nThat is suspicion. It creeps up by itself, and faster the weaker you get. At 100% they will beg you to be your old self again, and you'll have to gather all your power back and start over.",
		},
	},
	{
		id: "family:bell",
		isReached: (game) => isClimbing(game, "bell"),
		story: {
			icon: "fist",
			title: "A monk on the stair",
			text: (game) =>
				`The next visitor has no sword. The Bell are monks, and they fight with their bare hands. A monk goes on hitting you for as long as they can breathe, and every bruise makes the soldiers' blows hurt more afterwards.\n\nBut the soldiers in the yard stop every stranger on the stair and ask them questions, all the way up. By the top, a monk has no breath left. So give the soldiers the day off, in the Barracks, while the monk is climbing.${hasUnlocked(game, "workshop") ? "\n\nThere is also a herb for breath, called moonwort. It grows beside the drowned monastery, and the Roads now go there." : ""}`,
			introduces: { panelId: "barracks", actionId: "rest" },
		},
	},
	{
		id: "family:sanni",
		isReached: (game) => isClimbing(game, "sanni"),
		story: {
			icon: "bow",
			title: "Twelve arrows",
			text: (game) =>
				`The Sanni come as far as your door and no further. They are archers. They climb the big tree outside it, shoot twelve arrows through the window, and go home. Every arrow that hits you leaves a small hole, and after that you leak a little with every sigh.\n\nYou would sit still for it. ${hasUnlocked(game, "court") ? "The trouble is your officers, who love you, and who will each jump in front of two of them. Send them on leave, in the Court, so that they're away when the archer arrives." : "The trouble is finding you."}${hasUnlocked(game, "workshop") ? "\n\nThe castle also has four hundred windows, and the archer doesn't know which is yours. You could draw them a map, if you had paper. There is a village that makes nothing but paper, and the Roads now go there." : ""}`,
			introduces: { panelId: "roads", actionId: "road:village" },
		},
	},
	{
		id: "habits",
		isReached: (game) => hasUnlocked(game, "stair") && (game.run.fights >= 2 || hasReset(game)),
		story: {
			icon: "teacup",
			title: "It wasn't you",
			text: "You've been thinking about both of those fights. You wanted to lose. But when the sword came, your arm knocked it away. When the fists came, your skin was as thick as a door. You never told them to. Your body has been winning without you.\n\nSo sabotage your body as well. At the Stair you can now get worse with a sword and worse against fists. Each step is bought once, and helps every visitor of that kind from then on.",
			introduces: { panelId: "stair", actionId: "upgrade:skipPractice" },
		},
	},
	{
		id: "court",
		isReached: (game) => hasPassed(game, "tired"),
		story: {
			icon: "hourglass",
			title: "They would like to help",
			text: (game) =>
				`You fell asleep at breakfast, in front of everybody. By lunch there were four people waiting outside your door, each wanting to take some work off your hands. They're good at their jobs. They'd do anything for you.\n\nThat's the trouble with them. ${hasUnlocked(game, "suspicion") ? "Each officer you appoint works for you all day, and is also one more person close enough to notice things, so suspicion rises faster while they're here. You can send them on leave." : "Each officer you appoint works for you all day, and is also one more person close enough to notice things."}\n\nAppoint them in the Court. The first is Omu, your steward, who has noticed all the sighing and would like to put it on a timetable.`,
			introduces: { panelId: "court", actionId: "officer:omu" },
		},
	},
	{
		id: "veterans",
		isReached: (game) => hasPassed(game, "unafraid"),
		story: {
			icon: "veteran",
			title: "One who isn't afraid",
			text: "This morning one of the soldiers looked you up and down before the drill, worked out which foot you lean on, and hit you so hard that six embers came out at once. Then said good morning.\n\nThere are a few like that by now. With some teaching they would be veterans, and a veteran is worth six ordinary soldiers.\n\nTurn soldiers into veterans in the Barracks. Each one costs embers, and leaves a bed free for somebody new.",
			introduces: { panelId: "barracks", actionId: "veteran" },
		},
	},
	{
		id: "material:moonwort",
		isReached: (game) => hasUnlocked(game, "workshop") && countTrips(game, "monastery") > 0,
		story: {
			icon: "sprig",
			title: "Moonwort",
			text: "It smells like a wet library. You tried a cup, to be sure that it was safe, and breathed out further than you have in a century. Several embers came with it.\n\nIt has three uses, all in the Workshop. Brew it as tea for yourself, and every sigh gives more. Burn it in the great hall, and the court gets sleepy and less suspicious. Or bottle it for a monk on the stair, who will need the breath.",
			introduces: { panelId: "workshop", actionId: "make:tea" },
		},
	},
	{
		id: "material:paper",
		isReached: (game) => hasUnlocked(game, "workshop") && countTrips(game, "village") > 0,
		story: {
			icon: "paper",
			title: "Good paper",
			text: "It came tied up with string, and you had forgotten the sound it makes. You sat and folded a small boat before you did anything else.\n\nPaper has three uses in the Workshop. Draw maps for your parties, and they get home sooner. Fold screens to put between the beds, and more soldiers fit in the bunkhouses. Or draw the castle for an archer, with your window marked.",
			introduces: { panelId: "workshop", actionId: "make:roadMaps" },
		},
	},
	{
		id: "appearances",
		canWait: true,
		isReached: (game) => hasUnlocked(game, "court") && hasUnlocked(game, "suspicion") && game.run.suspicion >= 0.15,
		rumour: "The servants have started to whisper about you, kindly.",
		isRumoured: (game) => hasUnlocked(game, "court") && hasUnlocked(game, "suspicion"),
		story: {
			icon: "demonMask",
			title: "Soup",
			text: "A servant has brought you soup. You hadn't asked for soup. Nobody brings soup to somebody they're properly afraid of.\n\nSo it has begun, and you'll have to be frightening at someone. In the Court you can now put on a show. Each kind of show brings suspicion down at once, and works a little less well every time you repeat it.",
			introduces: { panelId: "court", actionId: "appear:roar" },
		},
	},
	{
		id: "laws",
		canWait: true,
		isReached: (game) => hasUnlocked(game, "material:paper") && countTrips(game, "village") > 2,
		rumour: "With a little more paper, you could write something down and make everybody do it.",
		isRumoured: (game) => hasUnlocked(game, "material:paper"),
		story: {
			icon: "scroll",
			title: "More tea",
			text: "You wrote 'more tea' on a sheet of the new paper, and by noon it was the law. You had forgotten that you can do that. The whole castle is very full of tea.\n\nMake laws at the Law, for paper. Only one can stand at a time, and each of them gives you something and costs you something else.",
			introduces: { panelId: "laws", actionId: "law:idleDays" },
		},
	},
	...MEMORIES.map(({ id, closeness, title, text }): Unlock => ({
		id,
		isReached: ({ run }) => run.bestCloseness >= closeness - 1e-9,
		story: { icon: "mirror", title, text },
	})),
	{
		id: "horn",
		canWait: true,
		isReached: (game) => hasUnlocked(game, "stair") && (game.run.fights >= 3 || hasReset(game)),
		story: {
			icon: "horn",
			title: "A horn",
			text: "You've been at the window with a spyglass, watching the stair. It takes a visitor most of a morning to climb. Then it came to you that you own a horn.\n\nBlow it from the Stair, and whoever is climbing will run. If nobody is, the next one sets out at once. It does make the court wonder what the hurry is, so each blast raises suspicion a little, and leaves you out of breath for two minutes. You enjoy that part.",
			introduces: { panelId: "stair", actionId: "hurry" },
		},
	},
	{
		id: "letters",
		isReached: (game) =>
			hasUnlocked(game, "stair") &&
			hasUnlocked(game, "material:paper") &&
			game.run.visitor === null &&
			(game.run.fights >= 5 || hasReset(game)),
		story: {
			icon: "scroll",
			title: "Three letters",
			text: `There is a queue. People who would like to kill you have started writing first, to ask which day would suit.\n\nThree letters came this morning, one from each family, and each of them wants something different. One is bringing an audience. One only wants to learn. One is frightened to death. What they want changes which answer at the door is worth giving.\n\nFrom now on you choose who comes next, at the Stair. A reply takes ${PAPER_FOR_A_REPLY} paper. If you don't write back, the one on top of the pile comes anyway.`,
			introduces: { panelId: "stair", actionId: "letter:0" },
		},
	},
	{
		id: "name",
		isReached: ({ run }) => (run.levels.firstName ?? 0) > 0,
		story: {
			icon: "namePlaque",
			title: "Nobody knows",
			text: "You asked at breakfast what your name was. The table went quiet. It isn't written down anywhere. The oldest servant said that her grandmother had once asked your last cook, and that the cook had said it was better not to.\n\nThen a maid came down from the attic with a helmet. It's small and dented, and nobody has ever seen you wear it. There is a name scratched inside. Most of it has been worn away, by somebody's hair.\n\nYou've put it beside your chair. Every ember that leaves you now takes more power with it.",
		},
	},
	{
		id: "border",
		canWait: true,
		isReached: (game) => hasUnlocked(game, "roads") && game.run.suspicion >= 0.3,
		story: {
			icon: "banner",
			title: "Flags and drums",
			text: "One of the soldiers has suggested a march along the border, with flags and drums. It won't achieve anything. But while the court is admiring a march, it isn't looking at you.\n\nThe Roads now include a border march. It brings nothing home. When it returns, suspicion falls.",
			introduces: { panelId: "roads", actionId: "road:border" },
		},
	},
	{
		id: "slip",
		canWait: true,
		isReached: (game) => hasUnlocked(game, "court") && (game.run.suspicion >= 0.55 || getReach(game) >= MOST_REACH),
		story: {
			icon: "droplet",
			title: "You could just let them see",
			text: "Everybody is being so careful with you. Doors are held. Voices drop when you come in. You could go on hiding it. Or you could stop, and let them find out.\n\nAt 100% suspicion you take all your power back and start over. But you keep what you learned, so the next time goes faster. In the Court you can now stop hiding it for a moment, which raises suspicion, for when you'd rather start again than go on. It also says how many lessons you would keep.",
			introduces: { panelId: "court", actionId: "slip" },
		},
	},
	{
		id: "ceiling",
		canWait: true,
		isReached: (game) => hasUnlocked(game, "slip") && getReach(game) >= MOST_REACH,
		story: {
			icon: "steps",
			title: "The last step",
			text: (game) =>
				`You lay awake and worked it out. As long as there's any power left in you, even a spoonful, your hand will move by itself. So ${formatPercent(MOST_REACH)} is as near as anyone can get. The last step isn't there until your power is 0.\n\nYou have ${formatWholePower(getPower(game))} left. The court will notice long before that's gone, and you will have to start over. That's all right. It goes far faster when you know how.\n\nThere is nothing you have to wait for. In the Court you can stop hiding it whenever you like.`,
			introduces: { panelId: "court", actionId: "slip" },
		},
	},
];
