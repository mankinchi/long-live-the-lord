import { type Point, VERMILION, createCurve, drawStroke } from "#/render/brush.ts";
import { addPlane, coverPaper, createSheet, drawSoftPatch, drawWash } from "#/render/sheet.ts";
import { drawBeam, drawFloor, drawLattice, drawPillar } from "#/scene/interiors/carpentry.ts";

const VANISHING: Point = [1130, 372];

export const paintHall = (scale: number) => {
	const sheet = createSheet(scale);

	addPlane(sheet, [{ at: [1130, 230], radius: [420, 170], strength: 0.55 }], (plane) => {
		drawWash(
			plane,
			[
				[560, -20],
				[1620, -20],
				[1620, 300],
				[1330, 250],
				[930, 250],
				[560, 300],
			],
			{ alpha: 0.5, wetness: 0.9, seed: 3001, roughness: 18, fade: { from: [1130, -20], to: [1130, 330] } },
		);
		drawLattice(plane, 958, 214, 344, 224, 0.5, 3010);
		drawBeam(plane, [930, 200], [1330, 200], 22, 0.7, 3020);
	});

	addPlane(sheet, [], (plane) => {
		const steps: Point[][] = [
			[
				[985, 470],
				[1275, 470],
				[1300, 500],
				[960, 500],
			],
			[
				[944, 500],
				[1316, 500],
				[1348, 538],
				[912, 538],
			],
		];
		for (const [index, step] of steps.entries()) {
			coverPaper(plane, step);
			drawWash(plane, step, { alpha: 0.18 + index * 0.1, wetness: 0.3, seed: 3030 + index, roughness: 2 });
			drawStroke(plane.ink, [step[3]!, step[2]!], { width: 7, alpha: 0.9, seed: 3040 + index, dryness: 0.45 });
			drawStroke(plane.ink, [step[0]!, step[1]!], { width: 3, alpha: 0.6, seed: 3044 + index, dryness: 0.6 });
		}

		const back: Point[] = [
			[1066, 474],
			[1060, 292],
			[1092, 262],
			[1130, 250],
			[1168, 262],
			[1200, 292],
			[1194, 474],
		];
		coverPaper(plane, back);
		drawWash(plane, back, { alpha: 0.86, wetness: 0.2, seed: 3050, roughness: 3 });
		for (let sweep = 0; sweep < 6; sweep++) {
			drawStroke(plane.ink, createCurve([1074 + sweep * 22, 286], [1072 + sweep * 23, 380], [1072 + sweep * 23, 470], 8), {
				width: 20,
				alpha: 0.9,
				seed: 3060 + sweep,
				dryness: 0.5,
			});
		}
		drawStroke(plane.ink, createCurve([1048, 300], [1130, 214], [1212, 300], 16), { width: 13, alpha: 1, seed: 3070, dryness: 0.3 });
		drawWash(
			plane,
			[
				[1080, 432],
				[1182, 432],
				[1190, 452],
				[1072, 452],
			],
			{ alpha: 0.9, wetness: 0.12, seed: 3075, roughness: 2, colour: VERMILION },
		);
	});

	addPlane(sheet, [{ at: [1130, 560], radius: [190, 60], strength: 0.4 }], (plane) => drawFloor(plane, VANISHING, 548, 1, 3100));

	for (const [offset, base, width, tone] of [
		[238, 520, 34, 0.55],
		[318, 580, 50, 0.78],
		[438, 672, 76, 1],
	] as const) {
		addPlane(sheet, [{ at: [1130, 60], radius: [700, 130], strength: tone < 0.7 ? 0.5 : 0.2 }], (plane) => {
			drawBeam(
				plane,
				[VANISHING[0] - offset - width, base * 0.17],
				[VANISHING[0] + offset + width, base * 0.17 - 4],
				width * 0.55,
				tone * 0.9,
				3200 + offset,
			);
			drawPillar(plane, { x: VANISHING[0] - offset, top: -20, base, width, tone, seed: 3300 + offset });
			drawPillar(plane, { x: VANISHING[0] + offset, top: -20, base, width, tone, seed: 3400 + offset });
		});
	}

	drawSoftPatch(sheet.mist, { at: [1130, 830], radius: [620, 130], strength: 0.9 });
	drawSoftPatch(sheet.mist, { at: [1130, 150], radius: [360, 90], strength: 0.6 });
	return sheet;
};
