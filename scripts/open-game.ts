import { readFile } from "node:fs/promises";
import { extname, join } from "node:path";
import { type Page, chromium } from "playwright";

// secure, because browsers only offer locks and the clipboard to secure pages
export const GAME_URL = "https://game.test/";
export const SAVE_KEY = "long-live-the-lord/save";

const TYPES: Record<string, string> = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".woff2": "font/woff2" };

type OpenOptions = { build?: string; isBare: boolean };

// Serves a build to a headless browser without starting a server. A bare browser has no WebGL.
export const openBrowser = async ({ build = "dist", isBare }: OpenOptions) => {
	const browser = await chromium.launch({
		args: isBare ? ["--disable-3d-apis"] : ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
	});
	const context = await browser.newContext({ viewport: { width: 1600, height: 900 } });
	context.setDefaultTimeout(75_000);
	await context.route(`${GAME_URL}**`, async (route) => {
		const { pathname } = new URL(route.request().url());
		const file = pathname === "/" ? "index.html" : pathname.slice(1);
		try {
			await route.fulfill({ body: await readFile(join(build, file)), contentType: TYPES[extname(file)] ?? "application/octet-stream" });
		} catch {
			await route.fulfill({ status: 404 });
		}
	});
	return { browser, context };
};

export const watchForErrors = (page: Page) =>
	new Promise<never>((_, reject) => {
		page.on("pageerror", reject);
	});
