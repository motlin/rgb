// Color Sort: swap tiles until a shuffled gradient blends smoothly. The two ends stay put.
import {clamp, css, lerpC, minSwaps, pairAt, type RGB, sameRGB, shuffle} from "../color.ts";
import {$, closest, enter, plural} from "../dom.ts";
import {gradeHTML, pushRun, registerMode, renderAll, S, scoredHooks, showRes} from "../shell.ts";
import {snd} from "../sound.ts";

/** The tile count and the gradient's CIEDE2000 span for puzzle `k`, counting from 0. */
export const sortSize = (
	k: number,
):
{
	n: number;
	span: number;
} => (
{
	n: Math.min(12, 6 + Math.floor(k / 2)),
	span: Math.max(28, 75 - 4 * k),
});

/** A shuffle of 0..n-1 that keeps both ends in place and moves at least one middle tile. */
export function shuffledMiddle(n: number): number[]
{
	const mid = Array.from(
		{
			length: n - 2,
		},
		(_, i) => i + 1,
	);
	do shuffle(mid);
	while (mid.every((v, i) => v === i + 1));
	return [0, ...mid, n - 1];
}

export const sortScore = (moves: number, min: number): number => clamp((100 * min) / moves, 0, 100);

export function initSort(): void
{
	const st = S.sort;
	const SO:
	{
		cols: RGB[];
		order: number[];
		sel: number | null;
		moves: number;
		min: number;
	} =
	{
		cols: [],
		order: [],
		sel: null,
		moves: 0,
		min: 1,
	};
	const strip = $("sStrip");

	function paint(done = false): void
	{
		const n = SO.cols.length;
		strip.style.setProperty("--n", String(n));
		strip.innerHTML = SO.order
			.map(
				(c, i) =>
					`<button type="button" class="st${i === 0 || i === n - 1 ? " lock" : ""}${SO.sel === i ? " pick" : ""}${done ? " done" : ""}" data-i="${i}" aria-label="Tile ${i + 1}" style="background:${css(SO.cols[c]!)}"></button>`,
			)
			.join("");
		$("sMsg").innerHTML = `<span class="maxs">Swaps: ${SO.moves} &nbsp; Best possible: ${SO.min}</span>`;
	}

	function round(): void
	{
		st.locked = false;
		const {n, span} = sortSize(st.run.length);
		const [a, b] = pairAt(span - 8, span + 8);
		SO.cols = Array.from(
			{
				length: n,
			},
			(_, i) => lerpC(a, b, i / (n - 1)),
		);
		SO.order = shuffledMiddle(n);
		SO.sel = null;
		SO.moves = 0;
		SO.min = Math.max(1, minSwaps(SO.order));
		$("r-sort").classList.remove("on");
		enter($("m-sort"));
		paint();
		renderAll();
	}

	strip.addEventListener("click", (e) =>
	{
		const b = closest(e, ".st");
		if (!b || st.locked) return;
		const i = Number(b.dataset["i"]);
		const n = SO.cols.length;
		if (i === 0 || i === n - 1) return;
		if (SO.sel === null)
		{
			SO.sel = i;
			snd.tap();
		}
		else if (SO.sel === i) SO.sel = null;
		else
		{
			const o = SO.order;
			[o[SO.sel], o[i]] = [o[i]!, o[SO.sel]!];
			SO.sel = null;
			SO.moves++;
			snd.swap();
		}
		// Two tiles can share a color, so solved means the colors line up, not the indices.
		const solved = SO.order.every((c, j) => sameRGB(SO.cols[c]!, SO.cols[j]!));
		paint(solved);
		if (!solved) return;
		const s = sortScore(SO.moves, SO.min);
		pushRun(
			"sort",
			{
				t: SO.cols[0]!,
				m: SO.cols[n - 1]!,
				s,
				thumb: SO.cols.slice(),
			},
		);
		showRes(
			"sort",
			`${gradeHTML(s)}<p style="color:var(--dim);margin:0 0 12px">Solved in ${SO.moves} ${plural(SO.moves, "swap")}. The fewest possible was ${SO.min}.</p><button type="button" class="next">NEXT PUZZLE</button>`,
			round,
		);
	});

	registerMode(
		"sort",
		scoredHooks(
			"sort",
			round,
			() => {},
			{
				enterKey: () =>
				{
					if (!st.locked) return false;
					round();
					return true;
				},
			},
		),
	);
}
