// Usage: node scripts/shoot.ts <output folder> [seconds...]. Needs a build; no server is started.
import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { chromium } from "playwright";

const [folder, ...requested] = process.argv.slice(2);
if (!folder) throw new Error("Give an output folder");
const moments = requested.length > 0 ? requested : ["30"];

const TYPES: Record<string, string> = { html: "text/html", js: "text/javascript", css: "text/css" };

const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });

try {
	const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
	page.setDefaultTimeout(60_000);
	page.on("console", (message) => console.log(`[${message.type()}] ${message.text()}`));
	const pageError = new Promise<never>((_, reject) => {
		page.on("pageerror", reject);
	});
	await page.route("http://game.test/**", async (route) => {
		const { pathname } = new URL(route.request().url());
		const file = pathname === "/" ? "index.html" : pathname.slice(1);
		const contentType = TYPES[file.split(".").at(-1)!] ?? "application/octet-stream";
		try {
			await route.fulfill({ body: await readFile(join("dist", file)), contentType });
		} catch {
			await route.fulfill({ status: 404 });
		}
	});

	const capture = async () => {
		await page.goto(`http://game.test/#at=${moments[0]}`);
		for (const moment of moments) {
			await page.evaluate((time) => {
				location.hash = `at=${time}`;
			}, moment);
			await page.waitForSelector(`body[data-frozen-at="${moment}"]`);
			const image = await page.evaluate(() => document.querySelector("canvas")!.toDataURL("image/png"));
			await writeFile(join(folder, `castle-${moment}.png`), Buffer.from(image.split(",")[1]!, "base64"));
			console.log(`castle-${moment}.png after ${Math.round(performance.now() / 1000)} s`);
		}
	};
	await Promise.race([capture(), pageError]);
} finally {
	await browser.close();
}
