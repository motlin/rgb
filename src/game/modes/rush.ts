// Speed Rush: tap the exact match as often as possible. 60 seconds to start, +2 for a match, -3 for a miss.
import {css, oddColor, rand, randomColor, type RGB} from "../color.ts";
import {$, closest, enter, plural} from "../dom.ts";
import {currentMode, life, persistLife, registerMode, renderAll} from "../shell.ts";
import {snd} from "../sound.ts";

/** The grid's side and how far the decoys sit from the target, after `count` matches. */
export function rushLevel(count: number):
{
	n: number;
	d: number;
}
{
	return {
		n: count < 8 ? 3 : count < 20 ? 4 : 5,
		d: Math.max(2, 12 * 0.92 ** count),
	};
}

export function initRush(): void
{
	const R:
	{
		running: boolean;
		time: number;
		count: number;
		miss: number;
		target: RGB;
		ans: number;
		last: number;
		lock: boolean;
		flash: boolean;
	} =
	{
		running: false,
		time: 60,
		count: 0,
		miss: 0,
		target: [0, 0, 0],
		ans: 0,
		last: 0,
		lock: false,
		flash: false,
	};
	let timer: ReturnType<typeof setInterval> | undefined;
	let flashTimer: ReturnType<typeof setTimeout> | undefined;
	const grid = $("rg");
	const time = $("rTime");

	function deal(): void
	{
		enter(grid, "quick");
		const {n, d} = rushLevel(R.count);
		R.target = randomColor();
		R.ans = Math.floor(Math.random() * n * n);
		$("rT").style.backgroundColor = css(R.target);
		$("rT").textContent = "";
		grid.style.setProperty("--n", String(n));
		grid.innerHTML = Array.from(
			{
				length: n * n,
			},
			(_, i) =>
				`<button type="button" class="tile" data-i="${i}" aria-label="Tile ${i + 1}" style="background:${css(i === R.ans ? R.target : oddColor(R.target, d * rand(0.8, 1.6)))}"></button>`,
		).join("");
		R.lock = false;
	}

	function idle(): void
	{
		R.running = false;
		clearInterval(timer);
		$("rT").style.backgroundColor = "";
		$("rT").textContent = "?";
		time.textContent = "60";
		grid.style.setProperty("--n", "3");
		grid.innerHTML = Array.from(
			{
				length: 9,
			},
			() => '<div class="tile" style="background:#1a1a2a"></div>',
		).join("");
		$("rStartRow").style.display = "";
		$("r-rush").classList.remove("on");
		renderAll();
	}

	function start(): void
	{
		Object.assign(
			R,
			{
				running: true,
				time: 60,
				count: 0,
				miss: 0,
			},
		);
		$("rStartRow").style.display = "none";
		$("r-rush").classList.remove("on");
		deal();
		R.last = performance.now();
		clearInterval(timer);
		timer = setInterval(tick, 100);
		renderAll();
	}

	function tick(): void
	{
		const now = performance.now();
		const dt = (now - R.last) / 1000;
		R.last = now;
		if (currentMode() !== "rush") return;
		const before = Math.ceil(R.time);
		R.time = Math.max(0, R.time - dt);
		if (!R.flash) time.textContent = String(Math.ceil(R.time));
		if (Math.ceil(R.time) < before && R.time > 0 && R.time <= 5) snd.count();
		const tb = document.querySelector("#stats .stat b");
		if (tb) tb.textContent = `${Math.ceil(R.time)}s`;
		if (R.time <= 0) end();
	}

	function flash(txt: string, col: string): void
	{
		time.textContent = txt;
		time.style.color = col;
		time.style.textShadow = `0 0 14px ${col}`;
		clearTimeout(flashTimer);
		R.flash = true;
		flashTimer = setTimeout(() =>
		{
			R.flash = false;
			time.style.color = "#fff";
			time.style.textShadow = "";
			time.textContent = String(Math.ceil(R.time));
		}, 450);
	}

	function end(): void
	{
		const best = R.count > life.rush.best;
		setTimeout(best ? snd.level : snd.over, 100);
		R.running = false;
		clearInterval(timer);
		life.rush.runs++;
		if (best) life.rush.best = R.count;
		persistLife();
		const r = $("r-rush");
		r.innerHTML = `<div class="score">${R.count}</div><div class="grade" style="color:#7affd9;text-shadow:0 0 12px #7affd9">${best ? "NEW BEST!" : "TIME UP"}</div><p style="color:var(--dim);margin:0 0 12px">${R.count} ${plural(R.count, "match", "matches")} and ${R.miss} ${plural(R.miss, "miss", "misses")}.</p><button type="button" class="next">PLAY AGAIN</button>`;
		r.classList.add("on");
		const n = r.querySelector<HTMLButtonElement>(".next");
		n?.addEventListener("click", start);
		n?.focus(
			{
				preventScroll: true,
			},
		);
		for (const t of grid.querySelectorAll<HTMLButtonElement>(".tile")) t.disabled = true;
		renderAll();
	}

	grid.addEventListener("click", (e) =>
	{
		const t = closest(e, "button.tile");
		if (!(t instanceof HTMLButtonElement) || !R.running || R.lock) return;
		if (Number(t.dataset["i"]) === R.ans)
		{
			R.count++;
			R.lock = true;
			R.time += 2;
			snd.ok();
			flash("+2s", "#2dff7a");
			t.classList.add("ok");
			renderAll();
			setTimeout(() =>
			{
				if (R.running) deal();
			}, 180);
			return;
		}
		R.miss++;
		snd.bad();
		R.time = Math.max(0, R.time - 3);
		flash("-3s", "#ff2d55");
		t.classList.add("bad");
		t.disabled = true;
		renderAll();
		if (R.time <= 0) end();
	});
	$("rStart").addEventListener("click", start);

	registerMode(
		"rush",
		{
			start: idle,
			resume: () =>
			{
				if (R.running) R.last = performance.now();
				renderAll();
			},
			reset: idle,
			enterKey: () =>
			{
				if (R.running) return false;
				start();
				return true;
			},
			stats: () => (
			{
				items: [
					["Time", `${Math.ceil(R.time)}s`],
					["Matches", R.count],
					["Misses", R.miss],
					["Best", life.rush.best || "-"],
					["Runs", life.rush.runs],
				],
				lifetime: life.rush.runs
					? `All-time on this device: ${life.rush.runs} runs, best ${life.rush.best} matches in one run.`
					: "",
			}),
		},
	);
}
