// Odd One Out: find the one tile of a slightly different color. Each level is harder; three misses end the run.
import {css, de2000, lab, oddColor, randomColor, type RGB} from "../color.ts";
import {$, closest, enter, plural} from "../dom.ts";
import {life, persistLife, registerMode, renderAll} from "../shell.ts";
import {snd} from "../sound.ts";

/** The grid's side and the odd tile's CIEDE2000 difference at a level, starting from 1. */
export function oddLevel(level: number):
{
	n: number;
	dE: number;
}
{
	const n = level <= 3 ? 3 : level <= 7 ? 4 : level <= 12 ? 5 : 6;
	return {
		n,
		dE: Math.max(4.5, 22 * 0.92 ** (level - 1)),
	};
}

export function initOdd(): void
{
	const O =
	{
		level: 1,
		lives: 3,
		found: 0,
		streak: 0,
		busy: false,
		over: false,
		odd: 0,
	};
	const grid = $("og");

	function round(): void
	{
		O.busy = false;
		const {n, dE} = oddLevel(O.level);
		// Near-black and near-white bases hide differences, and the odd tile must really reach the target difference.
		let base: RGB = randomColor();
		let odd: RGB = base;
		for (let t = 0; t < 40; t++)
		{
			base = randomColor();
			const L = lab(base)[0];
			if (L < 28 || L > 88) continue;
			odd = oddColor(base, dE);
			if (de2000(base, odd) >= dE * 0.9) break;
		}
		O.odd = Math.floor(Math.random() * n * n);
		grid.style.setProperty("--n", String(n));
		grid.innerHTML = Array.from(
			{
				length: n * n,
			},
			(_, i) =>
				`<button type="button" class="tile" data-i="${i}" aria-label="Tile ${i + 1}" style="background:${css(i === O.odd ? odd : base)}"></button>`,
		).join("");
		$("r-odd").classList.remove("on");
		enter($("m-odd"));
		renderAll();
	}

	function reset(): void
	{
		Object.assign(
			O,
			{
				level: 1,
				lives: 3,
				found: 0,
				streak: 0,
				over: false,
			},
		);
		round();
	}

	grid.addEventListener("click", (e) =>
	{
		const t = closest(e, ".tile");
		if (!t || O.busy || O.over) return;
		O.busy = true;
		const i = Number(t.dataset["i"]);
		if (i === O.odd)
		{
			t.classList.add("ok");
			snd.ok();
			O.found++;
			O.streak++;
			O.level++;
			if (O.level - 1 > life.odd.bestLevel)
			{
				life.odd.bestLevel = O.level - 1;
				persistLife();
			}
			renderAll();
			setTimeout(round, 550);
			return;
		}
		t.classList.add("bad");
		snd.bad();
		grid.children[O.odd]?.classList.add("ok");
		O.lives--;
		O.streak = 0;
		renderAll();
		if (O.lives > 0)
		{
			setTimeout(round, 1200);
			return;
		}
		O.over = true;
		life.odd.runs++;
		persistLife();
		setTimeout(snd.over, 300);
		const r = $("r-odd");
		r.innerHTML = `<div class="score">LEVEL ${O.level}</div><div class="grade" style="color:#ff2d55;text-shadow:0 0 12px #ff2d55">RUN OVER</div><p style="color:var(--dim);margin:0 0 12px">You found ${O.found} odd ${plural(O.found, "tile")}. The green ring shows the one you missed.</p><button type="button" class="next">PLAY AGAIN</button>`;
		r.classList.add("on");
		const next = r.querySelector<HTMLButtonElement>(".next");
		next?.addEventListener("click", reset);
		next?.focus(
			{
				preventScroll: true,
			},
		);
		renderAll();
	});

	registerMode(
		"odd",
		{
			start: round,
			reset,
			enterKey: () =>
			{
				if (!O.over) return false;
				reset();
				return true;
			},
			stats: () => (
			{
				items: [
					["Level", O.level],
					["Lives", O.lives > 0 ? "♥".repeat(O.lives) : "0"],
					["Found", O.found],
					["Streak", O.streak],
					["Best level", life.odd.bestLevel || "-"],
				],
				lifetime: life.odd.runs
					? `All-time on this device: ${life.odd.runs} runs, best level ${life.odd.bestLevel}.`
					: "",
			}),
		},
	);
}
