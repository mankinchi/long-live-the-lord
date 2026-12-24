import type Decimal from "break_infinity.js";

export type CostView = { resourceId: string; name: string; amount: Decimal; isAffordable: boolean };

export type ActionView = {
	id: string;
	title: string;
	detail: string;
	effect?: string;
	costs: CostView[];
	owned?: number;
	isAvailable: boolean;
	// why a visible action can't be taken, when it isn't the cost
	blockedReason?: string;
	// 0 to 1 while the action is under way
	progress?: number;
	canRepeat: boolean;
};

export type PanelView = { id: string; title: string; intro?: string; actions: ActionView[] };

export type ResourceView = { id: string; name: string; hint: string; amount: Decimal; perSecond: Decimal; limit?: Decimal };

export type MessageView = { id: number; text: string; tone: "calm" | "warning" | "grave" };

// a scene that waits for the player's answer; each choice id is an action id
export type MomentView = { id: string; title: string; text: string; choices: { id: string; title: string; detail?: string }[] };

export type GameView = {
	power: {
		amount: Decimal;
		perSecond: Decimal;
		// 0 at full power, 1 when weak enough to die
		weakness: number;
	};
	suspicion?: { level: number; perSecond: number };
	resources: ResourceView[];
	panels: PanelView[];
	// newest last
	messages: MessageView[];
	moment?: MomentView;
	isOver: boolean;
};
