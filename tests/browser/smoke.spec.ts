import {expect, test} from "@playwright/test";

const TABS = [
	["classic", "Classic"],
	["hunt", "Color Hunt"],
	["odd", "Odd One Out"],
	["sort", "Color Sort"],
	["link", "Missing Link"],
	["closer", "Closer Call"],
	["rush", "Speed Rush"],
	["mem", "Memory Mix"],
	["opp", "Opposite"],
	["filter", "Fix the Filter"],
	["simon", "Color Simon"],
	["duo", "2 Player"],
] as const;

test("every mode opens from its tab, shows its own screen and address, and reports no errors", async ({page}) =>
{
	const errors: string[] = [];
	page.on("pageerror", (error) => errors.push(error.message));
	await page.goto("/");
	await expect(page.locator("h1")).toHaveText("RGB COLORS");
	const seen: [string, string, string[]][] = [];
	for (const [mode, label] of TABS)
	{
		await page
			.getByRole(
				"tab",
				{
					name: label,
					exact: true,
				},
			)
			.click();
		await expect(page.locator(`#m-${mode}`)).toBeVisible();
		seen.push([
			mode,
			new URL(page.url()).hash,
			await page.locator(".mode.on").evaluateAll((els) => els.map((el) => el.id)),
		]);
	}
	expect(seen).toStrictEqual(TABS.map(([mode]) => [mode, `#${mode}`, [`m-${mode}`]]));
	expect(errors).toStrictEqual([]);
});

test("an address naming a mode opens that mode", async ({page}) =>
{
	await page.goto("/#simon");
	await expect(
		page.getByRole(
			"tab",
			{
				name: "Color Simon",
			},
		),
	).toHaveAttribute("aria-selected", "true");
	await expect(page.locator("#smStart")).toBeVisible();
});
