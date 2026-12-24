import Decimal from "break_infinity.js";
import { describe, expect, it } from "vitest";
import { formatAmount, formatDuration, formatRate } from "#/ui/lib/format.ts";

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

describe("formatRate", () => {
	it("returns a plus sign for a gain", () => {
		expect.hasAssertions();

		expect(formatRate(new Decimal(12))).toBe("+12 a second");
	});

	it("returns a minus sign for a loss", () => {
		expect.hasAssertions();

		expect(formatRate(new Decimal(-12))).toBe("-12 a second");
	});

	it("returns three decimals below a tenth", () => {
		expect.hasAssertions();

		expect(formatRate(new Decimal(0.025))).toBe("+0.025 a second");
	});

	it("returns a floor for a rate too small to show", () => {
		expect.hasAssertions();

		expect(formatRate(new Decimal(0.0004))).toBe("+under 0.001 a second");
	});

	it("returns no sign for zero", () => {
		expect.hasAssertions();

		expect(formatRate(new Decimal(0))).toBe("0 a second");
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
