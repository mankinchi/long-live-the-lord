import type { GiftId } from "#/content/gifts.ts";
import type { HabitId } from "#/content/habits.ts";
import type { IconId } from "#/engine/view.ts";

export type FamilyId = "varo" | "sanni" | "bell";

export type Family = {
	id: FamilyId;
	getVisitorName: (generation: number) => string;
	approach: string;
	advice: string;
	arrival: string;
	first: string;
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
		advice: "Ishe's note: a sword arm gone soft would help them. So would a decent blade.",
		arrival: "kicks the door, which was open, and falls through it with a sword out in front.",
		first: "The first in sixty years. The Varo made swords for you once. They have come to return one.",
		tests: "swordArm",
		favourite: "blade",
	},
	{
		id: "bell",
		getVisitorName: (generation) => `${generation % 2 === 0 ? "Sister" : "Brother"} Number ${41 + generation}`,
		approach: "The Bell are monks, and a family only on paper. They fight with bare hands and enormous patience.",
		advice: "Ishe's note: they need you to feel it. A softer hide would help. So would something to keep them standing.",
		arrival: "bows, removes both sandals, sets them neatly side by side, and hits you.",
		first:
			"Someone else has heard. The monks of the Bell have adopted each other, all ninety of them, so that this can be a matter of family honour.",
		tests: "thickHide",
		favourite: "tonic",
	},
	{
		id: "sanni",
		getVisitorName: getListedName(["Ilo", "Peha", "Nemi", "Suro", "Anwei", "Tolu"], "Sanni"),
		approach: "The Sanni are archers. They can hit a sparrow at four hundred paces and get lost in a corridor.",
		advice: "Ishe's note: they win from where you aren't looking. A dull eye would help. So would a map.",
		arrival: "is already in the rafters. You heard them. You go on not having heard them.",
		first:
			"Word has reached the Sanni, who live a long way off and like it. They don't knock. They send an arrow ahead, with the date on it.",
		tests: "sharpEye",
		favourite: "map",
	},
];

export type StanceId = "terrible" | "gentle" | "clumsy";

export const STANCES: {
	id: StanceId;
	icon: IconId;
	title: string;
	detail: string;
	closeness: number;
	suspicion: number;
	fromFight: number;
}[] = [
	{
		id: "terrible",
		icon: "raisedSword",
		title: "Be what they came for",
		detail: "Over quickly. The court is reassured.",
		closeness: 0.6,
		suspicion: -0.05,
		fromFight: 0,
	},
	{
		id: "gentle",
		icon: "sheathedSword",
		title: "Hold back",
		detail: "Let them reach the good furniture. Someone may notice.",
		closeness: 1,
		suspicion: 0.02,
		fromFight: 0,
	},
	{
		id: "clumsy",
		icon: "stumble",
		title: "Trip on your own robe",
		detail: "Twice, if necessary. Someone will certainly notice.",
		closeness: 1.35,
		suspicion: 0.075,
		fromFight: 2,
	},
];

export const AFTERMATHS: { from: number; title: string; text: string }[] = [
	{
		from: 0,
		title: "It was over before the tea",
		text: "{name} swung once. You moved your hand, the way you'd move a curtain. There is a grave on the hill with a good view. You choose the view yourself. You always have.",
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
