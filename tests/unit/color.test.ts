import {expect, it} from "vite-plus/test";
import {de2000, gradeOf, lab, lerpC, minSwaps, oddColor, pairAt, type RGB, scoreOf} from "../../src/game/color.ts";

const round2 = (v: number): number => Math.round(v * 100) / 100;

it("converts sRGB to CIELAB and measures CIEDE2000 like the published reference values", () =>
{
	expect(
		{
			white: lab([255, 255, 255]).map(round2),
			black: lab([0, 0, 0]).map(round2),
			red: lab([255, 0, 0]).map(round2),
			blackWhite: round2(de2000([0, 0, 0], [255, 255, 255])),
			redBlue: round2(de2000([255, 0, 0], [0, 0, 255])),
			symmetric: de2000([12, 200, 99], [180, 40, 7]) === de2000([180, 40, 7], [12, 200, 99]),
			same: de2000([77, 88, 99], [77, 88, 99]),
		},
	).toStrictEqual(
		{
			white: [100, 0.01, -0.01],
			black: [0, 0, 0],
			red: [53.23, 80.11, 67.22],
			blackWhite: 100,
			redBlue: 52.88,
			symmetric: true,
			same: 0,
		},
	);
});

it("scores 100 for a perfect mix, loses 2.5 per unit of difference, and grades the result", () =>
{
	expect(
		{
			perfect: scoreOf([10, 20, 30], [10, 20, 30]),
			close: round2(scoreOf([255, 0, 0], [250, 0, 0])),
			floor: scoreOf([0, 0, 0], [255, 255, 255]),
			grades: [100, 97, 90, 80, 65, 45, 44.9].map((s) => gradeOf(s)[0]),
		},
	).toStrictEqual(
		{
			perfect: 100,
			close: 97.38,
			floor: 0,
			grades: ["PERFECT", "PERFECT", "EXCELLENT", "GREAT", "GOOD", "CLOSE-ISH", "MISS"],
		},
	);
});

it("blends gradients and counts the fewest swaps that sort a shuffled one", () =>
{
	expect(
		{
			middle: lerpC([0, 100, 200], [100, 0, 255], 0.5),
			ends: [lerpC([0, 100, 200], [100, 0, 255], 0), lerpC([0, 100, 200], [100, 0, 255], 1)],
			sorted: minSwaps([0, 1, 2, 3]),
			oneSwap: minSwaps([0, 2, 1, 3]),
			threeCycle: minSwaps([0, 2, 3, 1, 4]),
			twoPairs: minSwaps([0, 2, 1, 4, 3, 5]),
		},
	).toStrictEqual(
		{
			middle: [50, 50, 228],
			ends: [
				[0, 100, 200],
				[100, 0, 255],
			],
			sorted: 0,
			oneSwap: 1,
			threeCycle: 2,
			twoPairs: 2,
		},
	);
});

it("makes odd colors near the asked difference and pairs within the asked range, for many random bases", () =>
{
	const bases: RGB[] = Array.from(
		{
			length: 40,
		},
		(_, i) => [40 + ((i * 37) % 170), 50 + ((i * 53) % 160), 30 + ((i * 71) % 190)],
	);
	const misses = bases.filter((b) => Math.abs(de2000(b, oddColor(b, 10)) - 10) > 2);
	const pairs = Array.from(
		{
			length: 20,
		},
		() => pairAt(45, 80),
	).map(([a, b]) => de2000(a, b));
	expect(
		{
			misses,
			pairsInRange: pairs.filter((d) => d >= 44 && d <= 81).length,
		},
	).toStrictEqual(
		{
			misses: [],
			pairsInRange: 20,
		},
	);
});
