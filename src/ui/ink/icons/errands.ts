import { createIcon, createRing } from "#/ui/ink/icons/create-icon.ts";

export const ERRANDS = {
	pickaxe: createIcon(({ bend, line }) => {
		bend([8, 42], [40, 0], [94, 26], 15);
		line(
			[
				[48, 20],
				[36, 96],
			],
			10,
			{ even: true },
		);
	}),
	bell: createIcon(({ fill, bend, dab }) => {
		fill([
			[40, 8],
			[60, 8],
			[72, 26],
			[76, 52],
			[88, 64],
			[12, 64],
			[24, 52],
			[28, 26],
		]);
		dab([50, 71], 15, 12);
		bend([6, 84], [28, 74], [50, 85], 7);
		bend([50, 86], [74, 96], [96, 84], 7);
	}),
	house: createIcon(({ line, fill }) => {
		fill([
			[2, 48],
			[24, 24],
			[50, 10],
			[76, 24],
			[98, 48],
			[76, 44],
			[24, 44],
		]);
		line(
			[
				[22, 48],
				[22, 90],
				[78, 90],
				[78, 48],
			],
			7,
			{ even: true },
		);
		fill([
			[42, 60],
			[60, 60],
			[60, 90],
			[42, 90],
		]);
	}),
	banner: createIcon(({ line, fill }) => {
		line(
			[
				[20, 98],
				[22, 4],
			],
			8,
			{ even: true },
		);
		fill([
			[28, 10],
			[90, 16],
			[74, 34],
			[92, 54],
			[28, 60],
		]);
	}),
	hammer: createIcon(({ fill, line }) => {
		fill([
			[20, 24],
			[46, 4],
			[78, 38],
			[54, 58],
		]);
		line(
			[
				[48, 40],
				[92, 92],
			],
			11,
			{ even: true },
		);
		line(
			[
				[8, 58],
				[20, 52],
			],
			6,
		);
		line(
			[
				[16, 78],
				[28, 66],
			],
			6,
		);
	}),
	mortar: createIcon(({ fill, line }) => {
		fill([
			[12, 46],
			[82, 46],
			[74, 74],
			[60, 84],
			[34, 84],
			[20, 74],
		]);
		line(
			[
				[28, 94],
				[68, 94],
			],
			9,
			{ even: true },
		);
		line(
			[
				[50, 42],
				[86, 6],
			],
			13,
			{ even: true },
		);
	}),
	brush: createIcon(({ line, fill, bend }) => {
		line(
			[
				[94, 6],
				[56, 46],
			],
			9,
			{ even: true },
		);
		fill([
			[60, 38],
			[66, 50],
			[52, 68],
			[32, 74],
			[40, 54],
		]);
		bend([6, 90], [40, 74], [78, 92], 9);
	}),
	raisedSword: createIcon(({ fill, line }) => {
		fill([
			[50, 0],
			[62, 14],
			[60, 66],
			[40, 66],
			[38, 14],
		]);
		line(
			[
				[22, 69],
				[78, 69],
			],
			13,
			{ even: true },
		);
		line(
			[
				[50, 74],
				[50, 98],
			],
			14,
			{ even: true },
		);
		line(
			[
				[22, 50],
				[10, 16],
			],
			10,
			{ red: true },
		);
		line(
			[
				[78, 50],
				[90, 16],
			],
			10,
			{ red: true },
		);
	}),
	sheathedSword: createIcon(({ fill, line, bend }) => {
		fill([
			[4, 78],
			[10, 92],
			[40, 78],
			[66, 54],
			[56, 42],
			[32, 64],
		]);
		line(
			[
				[50, 32],
				[74, 60],
			],
			9,
			{ even: true },
		);
		line(
			[
				[68, 40],
				[94, 12],
			],
			13,
			{ even: true },
		);
		bend([42, 74], [62, 80], [58, 98], 6);
	}),
	stumble: createIcon(({ fill, line }) => {
		fill(createRing([80, 44], [12, 12]));
		fill([
			[70, 46],
			[64, 62],
			[30, 52],
			[28, 36],
		]);
		line(
			[
				[32, 42],
				[22, 20],
				[6, 12],
			],
			10,
			{ even: true },
		);
		line(
			[
				[32, 48],
				[12, 54],
				[4, 40],
			],
			10,
			{ even: true },
		);
		line(
			[
				[62, 54],
				[74, 74],
				[92, 74],
			],
			9,
			{ even: true },
		);
		line(
			[
				[4, 92],
				[96, 92],
			],
			8,
			{ even: true },
		);
	}),
};
