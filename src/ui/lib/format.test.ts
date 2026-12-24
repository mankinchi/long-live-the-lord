import Decimal from "break_infinity.js";
import { describe, expect, it } from "vitest";
import { formatRate } from "#/ui/lib/format.ts";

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
