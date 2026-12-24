import { describe, expect, it } from "vitest";
import { createRandom, getLayeredNoise, getNoise } from "./random.ts";

describe("createRandom", () => {
	it("returns the same sequence for the same seed", () => {
		expect.hasAssertions();
		const first = createRandom(1);
		const second = createRandom(1);

		expect(Array.from({ length: 100 }, first)).toStrictEqual(Array.from({ length: 100 }, second));
	});

	it("returns different sequences for different seeds", () => {
		expect.hasAssertions();
		const first = createRandom(1);
		const second = createRandom(2);

		expect(Array.from({ length: 100 }, first)).not.toStrictEqual(Array.from({ length: 100 }, second));
	});

	it("returns values from 0 up to but not including 1", () => {
		expect.hasAssertions();
		const values = Array.from({ length: 10_000 }, createRandom(1));

		expect(values.filter((value) => !(value >= 0 && value < 1))).toStrictEqual([]);
	});
});

describe("getNoise", () => {
	it("returns the same value for the same seed and position", () => {
		expect.hasAssertions();

		expect(getNoise(1, 2.5)).toBe(getNoise(1, 2.5));
	});

	it("returns nearly equal values on both sides of a whole position", () => {
		expect.hasAssertions();

		expect(getNoise(1, 3 - 1e-6)).toBeCloseTo(getNoise(1, 3 + 1e-6), 5);
	});

	it("returns different values for different seeds", () => {
		expect.hasAssertions();

		expect(getNoise(1, 2.5)).not.toBe(getNoise(2, 2.5));
	});
});

describe("getLayeredNoise", () => {
	it("returns the same value for the same seed and position", () => {
		expect.hasAssertions();

		expect(getLayeredNoise(1, 2.5)).toBe(getLayeredNoise(1, 2.5));
	});

	it("returns nearly equal values on both sides of a whole position", () => {
		expect.hasAssertions();

		expect(getLayeredNoise(1, 3 - 1e-6)).toBeCloseTo(getLayeredNoise(1, 3 + 1e-6), 4);
	});
});
