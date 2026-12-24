// Usage: node scripts/smoke.ts [seconds]. Plays the built game at random without WebGL, then checks that it saves and reloads.
// Prints counts only, never content.
import { GAME_URL, SAVE_KEY, openBrowser, watchForErrors } from "./open-game.ts";

const seconds = Number(process.argv[2] ?? 20);
const { browser, context } = await openBrowser({ isBare: true });

try {
	const page = await context.newPage();

	const play = async () => {
		await page.clock.install();
		await page.goto(GAME_URL);
		await page.waitForSelector("section");

		let clicks = 0;
		let moments = 0;
		const end = performance.now() + seconds * 1000;
		while (performance.now() < end) {
			await page.clock.runFor(2000);
			const isMoment = (await page.locator("dialog[open]").count()) > 0;
			if (isMoment) moments += 1;
			const buttons = await page.locator(isMoment ? "dialog button:enabled" : "section button:enabled").all();
			const button = buttons[Math.floor(Math.random() * buttons.length)];
			if (!button) continue;
			await button.click({ timeout: 5000 });
			clicks += 1;
		}

		const countPanels = () => page.locator("nav button").count();
		await page.clock.runFor(11_000);
		const savedLength = await page.evaluate((key) => localStorage.getItem(key)?.length ?? 0, SAVE_KEY);
		const panels = await countPanels();
		await page.reload();
		await page.waitForSelector("section");
		await page.clock.runFor(1000);
		const panelsAfterReload = await countPanels();

		const secondTab = await context.newPage();
		await secondTab.goto(GAME_URL);
		await secondTab.getByText("already open in another tab").waitFor({ timeout: 10_000 });
		const secondTabGames = await secondTab.locator("section").count();

		// a window wider than 16:9 crops the castle, and nothing may scroll the page to show the rest
		await secondTab.close();
		await page.setViewportSize({ width: 1920, height: 950 });
		const scrolledBy = await page.evaluate(() => {
			const cards = [...document.querySelectorAll("section button")];
			cards.at(-1)?.scrollIntoView({ block: "center" });
			document.querySelector("main canvas")?.scrollIntoView({ block: "end" });
			return -Math.min(0, document.querySelector("header")!.getBoundingClientRect().top);
		});

		return { scrolledBy, clicks, moments, savedLength, panels, panelsAfterReload, secondTabGames };
	};

	const result = await Promise.race([play(), watchForErrors(page)]);
	console.log(result);
	if (result.savedLength === 0 || result.panels !== result.panelsAfterReload || result.secondTabGames > 0 || result.scrolledBy > 0)
		process.exitCode = 1;
} finally {
	await browser.close();
}
