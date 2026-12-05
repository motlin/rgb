import {expect, it} from "vite-plus/test";
import {freshLife, parseLife} from "../../src/game/life.ts";
import {closerGap} from "../../src/game/modes/closer.ts";
import {accuracy, distance, type Result, winner} from "../../src/game/modes/duo.ts";
import {gain, randomFilter} from "../../src/game/modes/filter.ts";
import {linkSpread, nextLevel} from "../../src/game/modes/link.ts";
import {memorizeSeconds} from "../../src/game/modes/memory.ts";
import {oddLevel} from "../../src/game/modes/odd.ts";
import {opposite} from "../../src/game/modes/opposite.ts";
import {rushLevel} from "../../src/game/modes/rush.ts";
import {simonLevel} from "../../src/game/modes/simon.ts";
import {shuffledMiddle, sortScore, sortSize} from "../../src/game/modes/sort.ts";

const round2 = (v: number): number => Math.round(v * 100) / 100;
const result = (n: number, acc: number, gaveUp = false): Result => (
{
	n,
	acc,
	gaveUp,
	last: null,
	secret: [0, 0, 0],
});

it("ramps each mode's difficulty from its first level to its floor", () =>
{
	expect(
		{
			odd: [1, 3, 4, 8, 13, 40].map((l) => (
			{
				n: oddLevel(l).n,
				dE: round2(oddLevel(l).dE),
			})),
			sort: [0, 1, 2, 12, 20].map(sortSize),
			link: [0, 10, 50].map((l) => round2(linkSpread(l))),
			closer: [0, 5, 40].map((l) => round2(closerGap(l))),
			rush: [0, 8, 20, 60].map((c) => (
			{
				n: rushLevel(c).n,
				d: round2(rushLevel(c).d),
			})),
			mem: [0, 4, 20].map((r) => round2(memorizeSeconds(r))),
			simon: [1, 5, 10, 20].map(simonLevel),
			levels: [nextLevel(3, true), nextLevel(3, false), nextLevel(1, false)],
		},
	).toStrictEqual(
		{
			odd: [
				{
					n: 3,
					dE: 22,
				},
				{
					n: 3,
					dE: 18.62,
				},
				{
					n: 4,
					dE: 17.13,
				},
				{
					n: 5,
					dE: 12.27,
				},
				{
					n: 6,
					dE: 8.09,
				},
				{
					n: 6,
					dE: 4.5,
				},
			],
			sort: [
				{
					n: 6,
					span: 75,
				},
				{
					n: 6,
					span: 71,
				},
				{
					n: 7,
					span: 67,
				},
				{
					n: 12,
					span: 28,
				},
				{
					n: 12,
					span: 28,
				},
			],
			link: [30, 16.16, 7],
			closer: [10, 5.28, 1],
			rush: [
				{
					n: 3,
					d: 12,
				},
				{
					n: 4,
					d: 6.16,
				},
				{
					n: 5,
					d: 2.26,
				},
				{
					n: 5,
					d: 2,
				},
			],
			mem: [3, 2.4, 1.2],
			simon: [
				{
					n: 4,
					d: 40,
					len: 3,
					step: 930,
				},
				{
					n: 6,
					d: 30,
					len: 7,
					step: 850,
				},
				{
					n: 9,
					d: 17.5,
					len: 12,
					step: 750,
				},
				{
					n: 9,
					d: 10,
					len: 22,
					step: 600,
				},
			],
			levels: [4, 1, 0],
		},
	);
});

it("shuffles a sort puzzle's middle but never its ends, and scores by the fewest swaps", () =>
{
	const shuffles = Array.from(
		{
			length: 50,
		},
		() => shuffledMiddle(8),
	);
	expect(
		{
			endsFixed: shuffles.every((o) => o[0] === 0 && o[7] === 7),
			permutations: shuffles.every((o) => o.toSorted((a, b) => a - b).join() === "0,1,2,3,4,5,6,7"),
			neverSolved: shuffles.every((o) => o.some((v, i) => v !== i)),
			scores: [sortScore(3, 3), sortScore(6, 3), sortScore(4, 1)],
		},
	).toStrictEqual(
		{
			endsFixed: true,
			permutations: true,
			neverSolved: true,
			scores: [100, 50, 25],
		},
	);
});

it("flips colors for Opposite and maps Fix the Filter's sliders to channel gains", () =>
{
	const filters = Array.from(
		{
			length: 50,
		},
		() => randomFilter(0.4),
	);
	expect(
		{
			opposite: opposite([0, 128, 255]),
			gains: [0, 100, 200].map(gain),
			inRange: filters.every((f) => f.every((v) => v >= 0.6 && v <= 1.4)),
			farEnough: filters.every((f) => Math.max(...f.map((v) => Math.abs(v - 1))) >= 0.24),
		},
	).toStrictEqual(
		{
			opposite: [255, 127, 0],
			gains: [0.4, 1, 1.6],
			inRange: true,
			farEnough: true,
		},
	);
});

it("scores 2 Player guesses by channel distance and picks the winner by guesses, then accuracy", () =>
{
	expect(
		{
			distance: distance([10, 20, 30], [15, 10, 30]),
			accuracy: [accuracy(0), round2(accuracy(15)), accuracy(765)],
			fewerGuesses: winner(result(3, 98.1), result(5, 99.9)),
			tieOnGuesses: winner(result(4, 98.1), result(4, 99)),
			tie: winner(result(4, 99), result(4, 99)),
			gaveUp: winner(result(2, 50, true), result(9, 98)),
			bothGaveUp: winner(result(2, 50, true), result(3, 80, true)),
		},
	).toStrictEqual(
		{
			distance: 15,
			accuracy: [100, 98.04, 0],
			fewerGuesses: 0,
			tieOnGuesses: 1,
			tie: -1,
			gaveUp: 1,
			bothGaveUp: -1,
		},
	);
});

it("reads saved all-time stats, carries over the first version's Classic stats, and starts fresh on junk", () =>
{
	const saved = JSON.stringify(
		{
			classic:
			{
				rounds: 7,
				best: 91.5,
				bestStreak: 3,
			},
			rush:
			{
				runs: 2,
				best: 14,
			},
		},
	);
	const old = JSON.stringify(
		{
			rounds: 12,
			bestRound: 88,
			bestStreak: 4,
		},
	);
	const current = parseLife(saved, old);
	const migrated = parseLife(null, old);
	expect(
		{
			classic: current.classic,
			rush: current.rush,
			untouched: current.odd,
			migrated: migrated.classic,
			junk: parseLife("{not json", null),
			nothing: parseLife(null, null),
		},
	).toStrictEqual(
		{
			classic:
			{
				rounds: 7,
				best: 91.5,
				bestStreak: 3,
			},
			rush:
			{
				runs: 2,
				best: 14,
			},
			untouched:
			{
				runs: 0,
				bestLevel: 0,
			},
			migrated:
			{
				rounds: 12,
				best: 88,
				bestStreak: 4,
			},
			junk: freshLife(),
			nothing: freshLife(),
		},
	);
});
