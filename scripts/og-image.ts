import {readFileSync} from "node:fs";
import {chromium} from "@playwright/test";

// Renders scripts/icons/og.svg to public/og.jpg in Chromium. Tektur and Orbitron come from the same Fontsource files
// the game serves, so it needs no network. Run it with `just og-image` after changing the SVG.
const OUT = "public/og.jpg";
const svg = readFileSync("scripts/icons/og.svg", "utf8");
const FONTS = [
	["Tektur", 900, "node_modules/@fontsource/tektur/files/tektur-latin-900-normal.woff2"],
	["Orbitron", 700, "node_modules/@fontsource/orbitron/files/orbitron-latin-700-normal.woff2"],
] as const;
const fontFaces = FONTS.map(
	([family, weight, path]) =>
		`@font-face{font-family:${family};font-weight:${weight};font-display:block;src:url(data:font/woff2;base64,${readFileSync(path).toString("base64")}) format("woff2")}`,
).join("");
const browser = await chromium.launch();
try
{
	const page = await browser.newPage(
		{
			viewport:
			{
				width: 1200,
				height: 630,
			},
		},
	);
	await page.setContent(
		`<style>${fontFaces}body{margin:0}svg{display:block}</style>${svg}`,
		{
			waitUntil: "networkidle",
		},
	);
	const loaded = await page.evaluate(async () =>
	{
		const faces = await Promise.all(
			["900 40px Tektur", "700 40px Orbitron"].map(async (font) => document.fonts.load(font, "RGB COLORS")),
		);
		return faces.every((face) => face.length > 0);
	});
	if (!loaded) throw new Error("Tektur or Orbitron did not load, so the card would show a fallback font");
	await page.screenshot(
		{
			path: OUT,
			type: "jpeg",
			quality: 85,
		},
	);
	console.log(`wrote ${OUT}`);
}
finally
{
	await browser.close();
}
