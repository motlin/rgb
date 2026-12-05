// Color Simon: watch a sequence of colors flash, then tap the pads back in order. Each level adds a color and the
// pads get more alike.
import {css, de2000, lab, randomColor, type RGB} from "../color.ts";
import {$, closest, enter} from "../dom.ts";
import {life, persistLife, registerMode, renderAll} from "../shell.ts";
import {snd} from "../sound.ts";

/** The pad count, their minimum CIEDE2000 spacing, and the sequence length at a level, starting from 1. */
export function simonLevel(level: number):
{
	n: number;
	d: number;
	len: number;
	step: number;
}
{
	return {
		n: level <= 4 ? 4 : level <= 9 ? 6 : 9,
		d: Math.max(10, 40 - 2.5 * (level - 1)),
		len: level + 2,
		step: Math.max(600, 950 - 20 * level),
	};
}

/** `n` mid-lightness colors at least `d` apart, padded with any colors if 3000 tries don't find enough. */
function simonPads(n: number, d: number): RGB[]
{
	const out: RGB[] = [];
	for (let t = 0; t < 3000 && out.length < n; t++)
	{
		const c = randomColor();
		const L = lab(c)[0];
		if (L < 22 || L > 90) continue;
		if (out.every((o) => de2000(o, c) >= d)) out.push(c);
	}
	while (out.length < n) out.push(randomColor());
	return out;
}

export function initSimon(): void
{
	const SM:
	{
		level: number;
		seq: number[];
		pads: RGB[];
		i: number;
		phase: "idle" | "show" | "input" | "wait" | "over";
	} =
	{
		level: 1,
		seq: [],
		pads: [],
		i: 0,
		phase: "idle",
	};
	let timers: ReturnType<typeof setTimeout>[] = [];
	const grid = $("smg");
	const watch = $("smT");
	const step = $("smS");

	function clear(): void
	{
		for (const t of timers) clearTimeout(t);
		timers = [];
	}

	function paintPads(enabled: boolean): void
	{
		const n = SM.pads.length;
		grid.style.setProperty("--n", n === 4 ? "2" : "3");
		grid.innerHTML = SM.pads
			.map(
				(c, i) =>
					`<button type="button" class="tile" data-i="${i}" aria-label="Pad ${i + 1}" style="background:${css(c)}"${enabled ? "" : " disabled"}></button>`,
			)
			.join("");
	}

	function level(): void
	{
		enter($("m-simon"));
		clear();
		const {n, d, len, step: ms} = simonLevel(SM.level);
		SM.pads = simonPads(n, d);
		SM.seq = Array.from(
			{
				length: len,
			},
			() => Math.floor(Math.random() * n),
		);
		SM.i = 0;
		SM.phase = "show";
		paintPads(false);
		renderAll();
		watch.textContent = "";
		watch.style.backgroundColor = "#111";
		step.textContent = "WATCH";
		for (const [k, p] of SM.seq.entries())
		{
			timers.push(
				setTimeout(
					() =>
					{
						snd.pad(p);
						watch.style.backgroundColor = css(SM.pads[p]!);
						step.textContent = `${k + 1} / ${len}`;
					},
					400 + k * ms,
				),
				setTimeout(
					() =>
					{
						watch.style.backgroundColor = "#111";
					},
					400 + k * ms + ms * 0.72,
				),
			);
		}
		timers.push(
			setTimeout(
				() =>
				{
					SM.phase = "input";
					paintPads(true);
					watch.style.backgroundColor = "";
					watch.textContent = "?";
					step.textContent = `YOUR TURN 0 / ${len}`;
				},
				400 + len * ms,
			),
		);
	}

	function start(): void
	{
		clear();
		SM.level = 1;
		$("smStartRow").style.display = "none";
		$("r-simon").classList.remove("on");
		level();
	}

	function idle(): void
	{
		clear();
		SM.phase = "idle";
		SM.level = 1;
		SM.seq = [];
		SM.pads = Array.from(
			{
				length: 4,
			},
			(): RGB => [40, 40, 60],
		);
		paintPads(false);
		watch.style.backgroundColor = "";
		watch.textContent = "";
		step.textContent = "-";
		$("smStartRow").style.display = "";
		$("r-simon").classList.remove("on");
		renderAll();
	}

	grid.addEventListener("click", (e) =>
	{
		const t = closest(e, "button.tile");
		if (!(t instanceof HTMLButtonElement) || SM.phase !== "input") return;
		const i = Number(t.dataset["i"]);
		const len = SM.seq.length;
		if (i === SM.seq[SM.i])
		{
			snd.pad(i);
			SM.i++;
			watch.style.backgroundColor = css(SM.pads[i]!);
			watch.textContent = "";
			step.textContent = `YOUR TURN ${SM.i} / ${len}`;
			t.classList.add("ok");
			setTimeout(() =>
			{
				t.classList.remove("ok");
			}, 250);
			if (SM.i === len)
			{
				SM.phase = "wait";
				SM.level++;
				setTimeout(snd.level, 250);
				if (SM.level - 1 > life.simon.best)
				{
					life.simon.best = SM.level - 1;
					persistLife();
				}
				step.textContent = "NICE!";
				renderAll();
				timers.push(setTimeout(level, 900));
			}
			return;
		}
		SM.phase = "over";
		t.classList.add("bad");
		snd.bad();
		setTimeout(snd.over, 350);
		grid.children[SM.seq[SM.i]!]?.classList.add("ok");
		life.simon.runs++;
		persistLife();
		const r = $("r-simon");
		r.innerHTML = `<div class="score">LEVEL ${SM.level}</div><div class="grade" style="color:#ff2d55;text-shadow:0 0 12px #ff2d55">GAME OVER</div><p style="color:var(--dim);margin:0 0 12px">You got ${SM.i} of ${len} colors in this level. The green ring shows the one that came next.</p><button type="button" class="next">PLAY AGAIN</button>`;
		r.classList.add("on");
		const n = r.querySelector<HTMLButtonElement>(".next");
		n?.addEventListener("click", start);
		n?.focus(
			{
				preventScroll: true,
			},
		);
		renderAll();
	});
	$("smStart").addEventListener("click", start);

	registerMode(
		"simon",
		{
			start: idle,
			reset: idle,
			enterKey: () =>
			{
				if (SM.phase !== "idle" && SM.phase !== "over") return false;
				start();
				return true;
			},
			stats: () => (
			{
				items: [
					["Level", SM.level],
					["Colors", SM.seq.length || 3],
					["Best level", life.simon.best || "-"],
					["Runs", life.simon.runs],
				],
				lifetime: life.simon.runs
					? `All-time on this device: ${life.simon.runs} runs, best level ${life.simon.best} completed.`
					: "",
			}),
		},
	);
}
