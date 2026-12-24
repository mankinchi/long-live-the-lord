import type { GiftId } from "#/content/gifts.ts";
import type { HabitId } from "#/content/habits.ts";
import type { IconId } from "#/engine/view.ts";

export type FamilyId = "varo" | "sanni" | "bell";

export type Family = {
	id: FamilyId;
	getVisitorName: (generation: number) => string;
	approach: string;
	arrival: string;
	// said when a visitor who was sent home comes back
	again: string;
	// told when the family first sends someone; the first family arrives with the stair
	story?: { title: string; text: string };
	tests: HabitId;
	favourite: GiftId;
};

const ORDINALS: Record<number, string> = { 2: "second", 3: "third" };

const getListedName = (names: string[], familyName: string) => (generation: number) => {
	const count = Math.floor(generation / names.length) + 1;
	return `${names[generation % names.length]} ${familyName}${count > 1 ? `, the ${ORDINALS[count] ?? `${count}th`} of that name` : ""}`;
};

export const FAMILIES: Family[] = [
	{
		id: "varo",
		getVisitorName: getListedName(["Kesh", "Odai", "Miru", "Tanso", "Hadei", "Ruka"], "Varo"),
		approach: "The Varo are swordsmiths who have run out of good iron. They fight with the arm and hope.",
		arrival: "kicks the door, which was open, and falls through it with a sword out in front.",
		again: "opens the door this time, walks through it, and looks pleased.",
		tests: "swordArm",
		favourite: "blade",
	},
	{
		id: "bell",
		getVisitorName: (generation) => `${generation % 2 === 0 ? "Sister" : "Brother"} Number ${41 + generation}`,
		approach: "The Bell are monks, and a family only on paper. They fight with bare hands and enormous patience.",
		arrival: "bows, removes both sandals, sets them neatly side by side, and hits you.",
		again: "bows, a little stiffly, takes off both sandals, and hits you somewhere new.",
		story: {
			title: "The Bell",
			text: "The next one carries no sword. The Bell are monks, ninety of them, who have all adopted each other so that killing you can be a matter of family honour. They have numbers instead of names. It saves time at dinner.\n\nThey fight with their fists, and with enormous patience.",
		},
		tests: "thickHide",
		favourite: "tonic",
	},
	{
		id: "sanni",
		getVisitorName: getListedName(["Ilo", "Peha", "Nemi", "Suro", "Anwei", "Tolu"], "Sanni"),
		approach: "The Sanni are archers. They can hit a sparrow at four hundred paces and get lost in a corridor.",
		arrival: "is already in the rafters. You heard them. You go on not having heard them.",
		again: "is in different rafters. They wave. You pretend not to see.",
		story: {
			title: "The Sanni",
			text: "Word has reached the Sanni, who live a long way off and like it. They are archers. They can hit a sparrow at four hundred paces, and get lost in a corridor. They don't knock. They have sent an arrow ahead, with the date on it.\n\nThey win from wherever you aren't looking.",
		},
		tests: "sharpEye",
		favourite: "map",
	},
];

export type StanceId = "terrible" | "gentle" | "mercy";

// learned is what the family keeps from the fight, before how close it was
export const STANCES: { id: StanceId; icon: IconId; title: string; suspicion: number; learned: number }[] = [
	{ id: "terrible", icon: "raisedSword", title: "End it quickly", suspicion: -0.05, learned: 0 },
	{ id: "gentle", icon: "sheathedSword", title: "Let them wreck the place", suspicion: 0.02, learned: 1.5 },
	{ id: "mercy", icon: "openHand", title: "Lose the sword, and send them home", suspicion: 0.06, learned: 6 },
];

export const FIRST_FIGHT =
	"You can't lose this one. There is still far too much of you. What you can choose is what it leaves behind, and the court is watching to see.";

export const QUICK_END = {
	title: "It was over before the tea",
	text: "{name} swung once. You moved your hand, the way you'd move a curtain. The court cheered. There is a grave on the hill with a good view. You choose the view yourself. You always have.",
};

export const SENT_HOME = {
	title: "They walked out",
	text: "You dropped your sword, said something about your back, and told {name} to come again when they'd practised. They stood there for a while. Then they went down the stair, slowly, looking over their shoulder. You watched until they were small.",
};

export const AFTERMATHS: { from: number; title: string; text: string }[] = [
	{
		from: 0,
		title: "They did their best",
		text: "You stood quite still and gave {name} every chance. They broke a vase. You said it was a good vase, to be polite, and then it was over. There is another stone on the hill.",
	},
	{
		from: 0.1,
		title: "A scratch",
		text: "{name} marked your sleeve. You kept talking to give them time, and ran out of things to say. The hill has another stone. The sleeve you don't mend.",
	},
	{
		from: 0.25,
		title: "Something broke that wasn't them",
		text: "{name} put you through a wall. For a moment you lay in the plaster and thought: go on. They stopped to see if you were all right. That was the mistake. It was a kind one.",
	},
	{
		from: 0.42,
		title: "You bled",
		text: "Only a little, and it surprised you both. {name} stared at it as if the sun had spoken. You remember the colour now. The court will want the floor cleaned before anyone sees.",
	},
	{
		from: 0.6,
		title: "Nearly",
		text: "You were on one knee, and {name} was standing over you, and it was so quiet. Then your hand moved. You didn't tell it to. It has been doing this without you for a very long time.",
	},
];
