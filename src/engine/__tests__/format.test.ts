import Decimal from "break_infinity.js";
import { describe, expect, it } from "vitest";
import { formatAmount, formatDuration, formatGain, formatPower } from "#/engine/format.ts";

describe("formatAmount", () => {
	it("returns one decimal rounded down below ten, without a trailing zero", () => {
		expect.hasAssertions();

		expect(formatAmount(new Decimal(0))).toBe("0");
		expect(formatAmount(new Decimal(3))).toBe("3");
		expect(formatAmount(new Decimal(4.96))).toBe("4.9");
	});

	it("returns whole numbers rounded down from ten to a thousand", () => {
		expect.hasAssertions();

		expect(formatAmount(new Decimal(10))).toBe("10");
		expect(formatAmount(new Decimal(999.9))).toBe("999");
	});

	it("returns three digits and a suffix from a thousand", () => {
		expect.hasAssertions();

		expect(formatAmount(new Decimal(1000))).toBe("1.00K");
		expect(formatAmount(new Decimal(45_678))).toBe("45.6K");
		expect(formatAmount(new Decimal(999_999))).toBe("999K");
		expect(formatAmount(new Decimal(2.5e12))).toBe("2.50T");
	});

	it("returns scientific notation past trillions", () => {
		expect.hasAssertions();

		expect(formatAmount(new Decimal("1.234e100"))).toBe("1.23e100");
	});

	it("returns a minus sign before a negative amount", () => {
		expect.hasAssertions();

		expect(formatAmount(new Decimal(-1500))).toBe("-1.50K");
	});
});

describe("formatDuration", () => {
	it("returns seconds rounded up below a minute", () => {
		expect.hasAssertions();

		expect(formatDuration(12.2)).toBe("13 s");
	});

	it("returns minutes and seconds from a minute", () => {
		expect.hasAssertions();

		expect(formatDuration(59.5)).toBe("1 min 0 s");
		expect(formatDuration(125)).toBe("2 min 5 s");
	});
});

describe("formatGain", () => {
	it("returns bare numbers for a perSecond gain", () => {
		expect.hasAssertions();

		expect(formatGain({ label: "label-1", from: new Decimal(12), to: new Decimal(15), unit: "perSecond" })).toStrictEqual({
			before: "12",
			after: "15",
		});
	});

	it("returns extra decimals until the two numbers differ", () => {
		expect.hasAssertions();

		expect(formatGain({ label: "label-1", from: new Decimal(10), to: new Decimal(10.25), unit: "perSecond" })).toStrictEqual({
			before: "10.0",
			after: "10.2",
		});
		expect(formatGain({ label: "label-1", from: new Decimal(1520), to: new Decimal(1521), unit: "amount" })).toStrictEqual({
			before: "1.520K",
			after: "1.521K",
		});
	});

	it("returns percent signs for a percent gain", () => {
		expect.hasAssertions();

		expect(formatGain({ label: "label-1", from: new Decimal(20), to: new Decimal(25), unit: "percent" })).toStrictEqual({
			before: "20%",
			after: "25%",
		});
	});

	it("returns durations for a seconds gain", () => {
		expect.hasAssertions();

		expect(formatGain({ label: "label-1", from: new Decimal(75), to: new Decimal(50), unit: "seconds" })).toStrictEqual({
			before: "1 min 15 s",
			after: "50 s",
		});
	});

	it("returns percentages rounded to the nearest whole one from ten up, and to a tenth below", () => {
		expect.hasAssertions();

		expect(formatGain({ label: "label-1", unit: "percent", from: new Decimal(9.6), to: new Decimal(11.6) })).toStrictEqual({
			before: "9.6%",
			after: "12%",
		});
	});

	it("returns part seconds for two short times that round to the same second", () => {
		expect.hasAssertions();

		expect(formatGain({ label: "label-1", unit: "seconds", from: new Decimal(3.9), to: new Decimal(3.2) })).toStrictEqual({
			before: "3.9 s",
			after: "3.2 s",
		});
	});
});

describe("formatPower", () => {
	it("returns every digit of a number that a large number object holds a hair too low", () => {
		expect.hasAssertions();

		expect(formatPower(new Decimal(999_999_975_000))).toBe("999,999,975,000");
		expect(formatPower(new Decimal(999_999_999_900))).toBe("999,999,999,900");
	});
});
