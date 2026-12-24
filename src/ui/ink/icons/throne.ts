import type { Point } from "#/render/brush.ts";
import { createIcon, createRing } from "#/ui/ink/icons/create-icon.ts";

// one cut for each form; a fading form loses its last cut halfway
const createForm = (cuts: number, isFading = false) =>
	createIcon(({ line }) => {
		const gap = cuts > 3 ? 21 : 26;
		for (let cut = 0; cut < cuts; cut++) {
			const x = 50 + (cut - (cuts - 1) / 2) * gap;
			if (isFading && cut === cuts - 1) {
				line(
					[
						[x + 11, 12],
						[x + 5, 34],
					],
					12,
				);
				line(
					[
						[x - 3, 62],
						[x - 8, 80],
					],
					7,
				);
				line(
					[
						[x + 6, 84],
						[x + 4, 92],
					],
					6,
				);
			} else {
				line(
					[
						[x + 12, 8],
						[x - 12, 92],
					],
					cuts > 3 ? 14 : 17,
					{ dryness: 0.12 },
				);
			}
		}
	});

const SPIRAL: Point[] = Array.from({ length: 40 }, (_, step): Point => {
	const turn = step * 0.24;
	const radius = 5 + step * 0.72;
	return [60 + Math.cos(turn) * radius, 42 + Math.sin(turn) * radius];
});

export const THRONE = {
	breath: createIcon(({ line, bend }) => {
		line([[6, 38], [58, 38], ...createRing([60, 24], [15, 14], 1.5, -2.6)], 9);
		line([[14, 58], [74, 58], ...createRing([76, 73], [15, 15], -1.5, 2.6)], 9);
		bend([4, 78], [24, 74], [44, 79], 8);
	}),
	deepBreath: createIcon(({ line, bend }) => {
		line(SPIRAL.toReversed(), 10);
		bend([4, 84], [40, 98], [92, 80], 9);
	}),
	brazier: createIcon(({ fill, line }) => {
		fill([
			[50, 2],
			[60, 20],
			[68, 34],
			[60, 46],
			[40, 46],
			[32, 34],
			[42, 24],
		]);
		fill([
			[8, 52],
			[92, 52],
			[74, 78],
			[26, 78],
		]);
		line(
			[
				[32, 76],
				[18, 97],
			],
			8,
		);
		line(
			[
				[68, 76],
				[82, 97],
			],
			8,
		);
	}),
	tiltedCrown: createIcon(({ fill, line }) => {
		fill([
			[6, 34],
			[30, 46],
			[38, 12],
			[58, 42],
			[84, 20],
			[88, 66],
			[22, 84],
		]);
		line(
			[
				[26, 97],
				[94, 78],
			],
			9,
			{ even: true },
		);
	}),
	crossedSticks: createIcon(({ line }) => {
		line(
			[
				[12, 88],
				[84, 8],
			],
			12,
		);
		line(
			[
				[88, 88],
				[16, 8],
			],
			12,
		);
		line(
			[
				[12, 66],
				[34, 86],
			],
			7,
		);
		line(
			[
				[88, 66],
				[66, 86],
			],
			7,
		);
	}),
	twoSlashes: createForm(2),
	threeSlashes: createForm(3),
	fourSlashes: createForm(4, true),
	signpost: createIcon(({ line, fill }) => {
		line(
			[
				[48, 6],
				[50, 97],
			],
			9,
			{ even: true },
		);
		fill([
			[18, 14],
			[76, 14],
			[94, 26],
			[76, 38],
			[18, 38],
		]);
		fill([
			[84, 48],
			[26, 48],
			[8, 59],
			[26, 70],
			[84, 70],
		]);
	}),
	whetstone: createIcon(({ fill, line }) => {
		fill([
			[8, 66],
			[92, 66],
			[96, 92],
			[4, 92],
		]);
		fill([
			[2, 54],
			[20, 44],
			[66, 40],
			[66, 56],
		]);
		line(
			[
				[70, 34],
				[70, 62],
			],
			8,
			{ even: true },
		);
		line(
			[
				[74, 48],
				[97, 48],
			],
			11,
			{ even: true },
		);
		line(
			[
				[26, 30],
				[20, 12],
			],
			6,
		);
		line(
			[
				[44, 28],
				[46, 8],
			],
			6,
		);
	}),
	key: createIcon(({ line }) => {
		line(createRing([28, 32], [19, 19]), 10, { even: true });
		line(
			[
				[42, 46],
				[90, 90],
			],
			10,
			{ even: true },
		);
		line(
			[
				[72, 74],
				[86, 60],
			],
			9,
		);
		line(
			[
				[84, 86],
				[97, 73],
			],
			9,
		);
	}),
	riceBall: createIcon(({ line, fill }) => {
		line(
			[
				[50, 10],
				[72, 40],
				[92, 74],
				[84, 88],
				[16, 88],
				[8, 74],
				[28, 40],
				[50, 10],
			],
			8,
			{ even: true },
		);
		fill([
			[36, 56],
			[64, 56],
			[66, 90],
			[34, 90],
		]);
	}),
	lateSun: createIcon(({ fill, line }) => {
		fill(createRing([50, 66], [27, 27], Math.PI, Math.PI * 2));
		line(
			[
				[4, 74],
				[96, 74],
			],
			8,
		);
		line(
			[
				[22, 90],
				[74, 90],
			],
			7,
		);
		line(
			[
				[50, 28],
				[50, 8],
			],
			7,
		);
		line(
			[
				[22, 38],
				[10, 24],
			],
			7,
		);
		line(
			[
				[78, 38],
				[90, 24],
			],
			7,
		);
	}),
	cards: createIcon(({ line, fill, dab }) => {
		fill([
			[8, 30],
			[42, 14],
			[66, 72],
			[32, 88],
		]);
		line(
			[
				[56, 14],
				[92, 24],
				[78, 84],
				[70, 82],
			],
			6,
			{ even: true },
		);
		line(
			[
				[56, 14],
				[52, 26],
			],
			6,
			{ even: true },
		);
		dab([74, 42], 15, 19, 0.3);
	}),
	droppedSword: createIcon(({ fill, line, bend }) => {
		fill([
			[46, 38],
			[60, 34],
			[70, 82],
			[62, 82],
		]);
		line(
			[
				[32, 42],
				[74, 30],
			],
			9,
			{ even: true },
		);
		line(
			[
				[51, 34],
				[44, 8],
			],
			11,
			{ even: true },
		);
		bend([30, 90], [66, 76], [96, 90], 9);
		bend([14, 26], [6, 44], [16, 60], 5);
	}),
	stool: createIcon(({ line }) => {
		line(
			[
				[14, 40],
				[86, 40],
			],
			17,
			{ even: true },
		);
		line(
			[
				[28, 48],
				[18, 90],
			],
			9,
		);
		line(
			[
				[72, 48],
				[82, 90],
			],
			9,
		);
		line(
			[
				[26, 70],
				[74, 70],
			],
			6,
		);
	}),
	drum: createIcon(({ line, fill, dab }) => {
		line(createRing([50, 30], [36, 14]), 7, { even: true });
		fill([
			[14, 36],
			[32, 46],
			[68, 46],
			[86, 36],
			[80, 78],
			[62, 90],
			[38, 90],
			[20, 78],
		]);
		line(
			[
				[60, 28],
				[92, 4],
			],
			6,
		);
		dab([57, 29], 12, 11);
	}),
	namePlaque: createIcon(({ line }) => {
		line(
			[
				[50, 4],
				[26, 24],
			],
			5,
		);
		line(
			[
				[50, 4],
				[74, 24],
			],
			5,
		);
		line(
			[
				[20, 26],
				[80, 26],
				[80, 94],
				[20, 94],
				[20, 26],
			],
			9,
			{ even: true },
		);
		line(
			[
				[40, 48],
				[50, 41],
				[60, 49],
				[50, 62],
				[50, 68],
			],
			7,
		);
		line(
			[
				[49, 79],
				[51, 83],
			],
			8,
			{ even: true },
		);
	}),
	teacup: createIcon(({ fill, bend }) => {
		fill([
			[14, 46],
			[86, 46],
			[78, 76],
			[62, 90],
			[38, 90],
			[22, 76],
		]);
		bend([38, 36], [26, 24], [40, 6], 7);
		bend([60, 36], [48, 24], [62, 6], 7);
	}),
	heavyEye: createIcon(({ bend, fill, line }) => {
		bend([4, 46], [50, 16], [96, 46], 15);
		fill([
			[32, 42],
			[68, 42],
			[64, 60],
			[50, 66],
			[36, 60],
		]);
		bend([12, 58], [50, 88], [88, 58], 6);
		line(
			[
				[30, 86],
				[70, 88],
			],
			5,
		);
	}),
	bathtub: createIcon(({ fill, dab, bend }) => {
		fill([
			[8, 58],
			[92, 58],
			[84, 94],
			[16, 94],
		]);
		dab([36, 43], 23, 25);
		bend([64, 48], [54, 36], [66, 24], 6);
		bend([82, 46], [72, 32], [84, 16], 6);
	}),
};
