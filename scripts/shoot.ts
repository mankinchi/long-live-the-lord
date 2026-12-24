// Usage: node scripts/shoot.ts <output folder> [seconds...] [--save=<save file>] [--build=<folder>] [--bare] [--click=<button name>]...
// The castle is painted once, frozen at each moment, and captured again after each click, in order.
// --bare turns WebGL off: much faster, and shows the game without its castle.
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { GAME_URL, SAVE_KEY, openBrowser, watchForErrors } from "./open-game.ts";

const { values, positionals } = parseArgs({
	allowPositionals: true,
	options: {
		build: { type: "string" },
		save: { type: "string" },
		bare: { type: "boolean", default: false },
		click: { type: "string", multiple: true, default: [] },
	},
});
const [folder, ...requested] = positionals;
if (!folder) throw new Error("Give an output folder");
const moments = requested.length > 0 ? requested : ["30"];

const { browser, context } = await openBrowser({ build: values.build, isBare: values.bare });

try {
	const page = await context.newPage();
	if (values.save) {
		const save = JSON.stringify({ savedAt: Date.now(), game: await readFile(values.save, "utf8") });
		await page.addInitScript(([key, text]) => localStorage.setItem(key!, text!), [SAVE_KEY, save]);
	}

	const freezeAt = async (moment: string) => {
		await page.evaluate((time) => {
			location.hash = `at=${time}`;
		}, moment);
		if (!values.bare) await page.waitForSelector(`body[data-frozen-at="${moment}"]`);
	};

	const capture = async () => {
		await page.goto(`${GAME_URL}#at=0`);
		for (const button of ["", ...values.click]) {
			if (button) await page.getByRole("button", { name: button }).first().click();
			for (const moment of moments) {
				await freezeAt(moment);
				await page.waitForTimeout(700);
				const name = ["game", moment, button].filter(Boolean).join("-").replaceAll(" ", "-");
				await page.screenshot({ path: join(folder, `${name}.png`) });
				console.log(`${name}.png after ${Math.round(performance.now() / 1000)} s`);
				await freezeAt("0");
			}
		}
	};
	await Promise.race([capture(), watchForErrors(page)]);
} finally {
	await browser.close();
}
