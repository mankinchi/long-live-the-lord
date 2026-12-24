export type Stat =
	| "sighYield"
	| "soldierYield"
	| "soldierCost"
	| "brazierSize"
	| "shedValue"
	| "roadTime"
	| "roadYield"
	| "craftTime"
	| "visitorTime"
	| "suspicionGrowth"
	| "roomStrength"
	| "lessonsKept"
	| "familyMemory";

// each level multiplies the stat once
export type Effect = { stat: Stat; multiply: number };
