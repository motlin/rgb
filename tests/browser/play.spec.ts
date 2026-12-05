import {expect, type Page, test} from "@playwright/test";

const statsText = async (page: Page): Promise<string[]> =>
	page
		.locator("#stats .stat")
		.evaluateAll((els) => els.map((el) => (el as HTMLElement).innerText.replace(/\s+/g, " ")));

test("Classic: a mix locks in with Enter, scores against the target, lands in the reel and is remembered", async ({
	page,
}) =>
{
	await page.goto("/#classic");
	await page.locator("#fr").focus();
	await page.keyboard.press("Enter");
	await expect(page.locator("#r-classic .score")).toHaveText(/^\d+\.\d%$/);
	await expect(page.locator("#reel .it")).toHaveCount(1);
	expect((await statsText(page))[0]).toBe("1 Round");
	const saved = await page.evaluate(() => localStorage.getItem("rgbColorsLife2"));
	expect(JSON.parse(saved ?? "null")).toMatchObject(
		{
			classic:
			{
				rounds: 1,
			},
		},
	);

	await page.locator("#r-classic .next").click();
	await expect(page.locator("#r-classic")).toBeHidden();
	expect((await statsText(page))[0]).toBe("2 Round");

	await page.reload();
	await expect(page.locator("#lifetime")).toContainText("All-time in this mode on this device: 1 rounds");
});

test("Odd One Out: tapping the odd tile moves up a level, and three misses end the run", async ({page}) =>
{
	await page.goto("/#odd");
	const oddIndex = async (): Promise<number> =>
		page.locator("#og .tile").evaluateAll((tiles) =>
		{
			const colors = tiles.map((t) => getComputedStyle(t).backgroundColor);
			return colors.findIndex((c) => colors.filter((d) => d === c).length === 1);
		});
	await page
		.locator("#og .tile")
		.nth(await oddIndex())
		.click();
	await expect.poll(async () => (await statsText(page))[0]).toBe("2 Level");

	for (let miss = 0; miss < 3; miss++)
	{
		await expect(page.locator("#og .tile.ok, #og .tile.bad")).toHaveCount(0);
		const odd = await oddIndex();
		await page
			.locator("#og .tile")
			.nth(odd === 0 ? 1 : 0)
			.click();
	}
	await expect(page.locator("#r-odd .grade")).toHaveText("RUN OVER");
	expect(await statsText(page)).toStrictEqual(["2 Level", "0 Lives", "1 Found", "0 Streak", "1 Best level"]);
});

test("2 Player: both secrets are picked, a guess reports its distance, and giving up reveals the secret", async ({
	page,
}) =>
{
	await page.goto("/#duo");
	await page.locator("#duN1").fill("Alice");
	await page.locator("#duN2").fill("<Bob>");
	await page.locator("#duStart").click();
	await expect(page.locator("#duPickMsg")).toHaveText(
		"Alice, pick a secret color for <Bob> to find. Don't let them see!",
	);
	await page.locator("#duLockSecret").click();
	await expect(page.locator("#duGo")).toHaveText("I'M <BOB>, PICK MY COLOR");
	await page.locator("#duGo").click();
	await page.locator("#duLockSecret").click();
	await page.locator("#duGo").click();
	await expect(page.locator("#duGuessMsg")).toHaveText("Alice, find <Bob>'s secret color. Get to 98% accuracy.");
	await page.locator("#duGuess").click();
	await expect(page.locator("#duFeed")).toContainText("Guess 1: distance");
	await expect(page.locator("#duHist .hrow")).toHaveCount(1);
	await page.locator("#duGiveUp").click();
	await expect(page.locator("#duWGrade")).toHaveText("GAVE UP");
	await expect(page.locator("#duNext")).toHaveText("PASS TO <BOB>");
	expect((await statsText(page)).slice(0, 2)).toStrictEqual(["gave up Alice", "- <Bob>"]);
});
