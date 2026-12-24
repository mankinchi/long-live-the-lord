export type RateStat =
	| "sighYield"
	| "soldierYield"
	| "veteranYield"
	| "emberValue"
	| "brazierSize"
	| "storeSize"
	| "roadTime"
	| "roadYield"
	| "craftTime"
	| "visitorTime"
	| "suspicionGrowth"
	| "swordArm"
	| "swordFold"
	| "roundForce"
	| "roomStrength"
	| "lessonsKept"
	| "familyMemory";

export type CountStat = "soldierLimit" | "veteranLimit" | "partyLimit" | "benchLimit" | "arrowsCaught";

export type Stat = RateStat | CountStat;

// each level multiplies the stat, or adds to it, once
export type Effect = { stat: RateStat; multiply: number } | { stat: CountStat; add: number };
