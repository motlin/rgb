// Missing Link: a gradient is missing one tile; pick the color that fills the gap.
import {css, lerpC, oddColor, pairAt, type RGB, shuffle} from "../color.ts";
import {$, closest, enter} from "../dom.ts";
import {currentMode, pushRun, registerMode, renderAll, restartOnReturn, S, scoredHooks} from "../shell.ts";
import {snd} from "../sound.ts";

/** How far the wrong options sit from the right one: 30 at first, closer with each level, never under 7. */
export const linkSpread = (level: number): number => Math.max(7, 30 * 0.94 ** level);

/** After a round, the level climbs one when right and drops two when wrong. */
export const nextLevel = (level: number, ok: boolean): number => (ok ? level + 1 : Math.max(0, level - 2));

export function initLink(): void
{
	const st = S.link;
	const LK:
	{
		level: number;
		busy: boolean;
		ans: number;
		opts: RGB[];
		correct: RGB;
	} =
	{
		level: 0,
		busy: false,
		ans: 0,
		opts: [],
		correct: [0, 0, 0],
	};
	const opts = $("lOpts");

	function round(): void
	{
		enter($("m-link"));
		st.locked = false;
		LK.busy = false;
		const n = 7;
		const gap = 1 + Math.floor(Math.random() * (n - 2));
		const [a, b] = pairAt(45, 80);
		const cols = Array.from(
			{
				length: n,
			},
			(_, i) => lerpC(a, b, i / (n - 1)),
		);
		LK.correct = cols[gap]!;
		const d = linkSpread(LK.level);
		LK.opts = shuffle([
			LK.correct,
			oddColor(LK.correct, d),
			oddColor(LK.correct, d * 1.4),
			oddColor(LK.correct, d * 1.8),
		]);
		LK.ans = LK.opts.indexOf(LK.correct);
		const strip = $("lStrip");
		strip.style.setProperty("--n", String(n));
		strip.innerHTML = cols
			.map((c, i) =>
				i === gap
					? '<div class="st gap" id="lGap">?</div>'
					: `<div class="st" style="background:${css(c)}"></div>`,
			)
			.join("");
		opts.innerHTML = LK.opts
			.map(
				(c, i) =>
					`<button type="button" class="tile" data-i="${i}" aria-label="Option ${i + 1}" style="background:${css(c)}"></button>`,
			)
			.join("");
		$("lMsg").textContent = "";
		renderAll();
	}

	opts.addEventListener("click", (e) =>
	{
		const t = closest(e, ".tile");
		if (!t || LK.busy) return;
		LK.busy = true;
		const i = Number(t.dataset["i"]);
		const ok = i === LK.ans;
		opts.children[LK.ans]?.classList.add("ok");
		if (ok) snd.ok();
		else
		{
			t.classList.add("bad");
			snd.bad();
		}
		const gp = $("lGap");
		gp.classList.remove("gap");
		gp.textContent = "";
		gp.style.background = css(LK.correct);
		LK.level = nextLevel(LK.level, ok);
		$("lMsg").innerHTML = ok
			? '<span style="color:var(--g)">Correct! The next one will be a little trickier.</span>'
			: '<span style="color:var(--r)">Not quite. The green tile was the missing link.</span>';
		pushRun(
			"link",
			{
				t: LK.correct,
				m: LK.opts[i]!,
				s: ok ? 100 : 0,
			},
		);
		setTimeout(
			() =>
			{
				if (currentMode() === "link") round();
				else restartOnReturn("link");
			},
			ok ? 900 : 1600,
		);
	});

	registerMode(
		"link",
		{
			...scoredHooks("link", round, () => {}),
			reset: () =>
			{
				LK.level = 0;
				st.run = [];
				st.streak = 0;
				round();
			},
			enterKey: () => false,
		},
	);
}
