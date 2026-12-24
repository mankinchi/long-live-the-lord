import type Decimal from "break_infinity.js";

export type CostView = { resourceId: string; name: string; amount: Decimal; isAffordable: boolean };

// what the picture beside something shows
export type IconId =
	| "flame"
	| "soldier"
	| "ingot"
	| "sprig"
	| "paper"
	| "sword"
	| "bottle"
	| "map"
	| "breath"
	| "deepBreath"
	| "brazier"
	| "tiltedCrown"
	| "crossedSticks"
	| "twoSlashes"
	| "threeSlashes"
	| "fourSlashes"
	| "signpost"
	| "whetstone"
	| "key"
	| "riceBall"
	| "lateSun"
	| "cards"
	| "droppedSword"
	| "stool"
	| "drum"
	| "namePlaque"
	| "teacup"
	| "heavyEye"
	| "bathtub"
	| "pickaxe"
	| "bell"
	| "house"
	| "banner"
	| "hammer"
	| "mortar"
	| "brush"
	| "raisedSword"
	| "sheathedSword"
	| "stumble"
	| "hourglass"
	| "helmet"
	| "abacus"
	| "book"
	| "hammock"
	| "gate"
	| "hush"
	| "sack"
	| "demonMask"
	| "spoon"
	| "lantern"
	| "droplet"
	| "cookingPot"
	| "brokenCircle"
	| "sternFace"
	| "looseBoard"
	| "openHand"
	| "lightning"
	| "scroll"
	| "spikes"
	| "throne"
	| "goose"
	| "shout"
	| "giftBox"
	| "wideHat"
	| "gravestone"
	| "persimmon"
	| "inkBlot"
	| "mirror"
	| "coveredMirror"
	| "button"
	| "paw"
	| "steps"
	| "hills";

// real totals before and after; percent runs from 0 to 100
export type GainView = { label: string; from: Decimal; to: Decimal; unit: "amount" | "perSecond" | "percent" | "seconds" };

export type BuyAmount = 1 | 5 | 10 | "max";

export type ActionView = {
	id: string;
	icon: IconId;
	title: string;
	detail: string;
	effect?: string;
	// what it changes, for the amount about to be bought
	gains?: GainView[];
	// heading this action sits under within its panel
	group?: string;
	costs: CostView[];
	owned?: number;
	// how many times it can ever be done
	limit?: number;
	isAvailable: boolean;
	// why a visible action can't be taken, when it isn't the cost
	blockedReason?: string;
	// 0 to 1 while the action is under way
	progress?: number;
	// how many the chosen buying amount comes to; left out for actions that are done one at a time
	buyTimes?: number;
};

// the part of the painted castle a panel belongs to
export type PlaceId = "keep" | "hall" | "gate" | "barracks" | "workshop" | "stair" | "border";

export type ActivityKind = "drill" | "march" | "craft" | "audience" | "pace" | "climb" | "fight";

// what the figures there are doing now, with an intensity from 0 to 1
export type ActivityView = { kind: ActivityKind; intensity: number };

export type PanelView = {
	id: string;
	title: string;
	intro?: string;
	place: PlaceId;
	activity?: ActivityView;
	visitor?: VisitorView;
	actions: ActionView[];
};

export type ResourceView = { id: string; icon: IconId; name: string; hint: string; amount: Decimal; perSecond: Decimal; limit?: Decimal };

export type MessageView = { id: number; text: string; tone: "calm" | "warning" | "grave" };

// a scene that waits for the player's answer; each choice id is an action id
export type MomentView = {
	id: string;
	kind: "story" | "arrival" | "aftermath" | "reckoning";
	title: string;
	text: string;
	choices: { id: string; icon?: IconId; title: string; detail?: string }[];
};

// someone climbing the stair; progress runs from 0 to 1 at the door
// the id is new for every visit, even by the same person
export type VisitorView = { id: string; name: string; detail: string; progress: number; secondsLeft: number };

export type GameView = {
	power: {
		amount: Decimal;
		perSecond: Decimal;
		// 0 at full power, 1 when weak enough to die
		weakness: number;
		// everything that raises or lowers the power over time
		sources: { label: string; perSecond: Decimal }[];
	};
	suspicion?: { level: number; perSecond: number };
	resources: ResourceView[];
	panels: PanelView[];
	// newest last
	messages: MessageView[];
	moment?: MomentView;
	// a hint that something unknown is near, never what it is
	rumour?: string;
	isOver: boolean;
};
