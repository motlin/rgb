// The cabinet around the modes: which mode is showing, its tab and blurb, the stats strip, the run reel, the
// all-time line, the result panel, and the keys and buttons shared by every mode. Each mode registers its hooks here.
import {css, gradeOf, type RGB, scoreOf} from "./color.ts";
import {$, enter, reducedMotion} from "./dom.ts";
import {type Life, loadLife, saveLife} from "./life.ts";
import {snd, tone} from "./sound.ts";

const MODES =
{
	classic:
	{
		sub: "Mix red, green and blue by eye to match the target. No numbers until you lock in.",
		mine: "your mix",
	},
	hunt:
	{
		sub: "The target color is a real patch somewhere in the picture. Zoom in, find where it is, tap it, then lock in. Scoring is strict, so the closer you get to the exact spot, the better.",
		mine: "your pick",
	},
	odd:
	{
		sub: "One tile is a slightly different color. Find it. Each level gets harder, and three misses ends the run.",
		mine: "",
	},
	sort:
	{
		sub: "Tap tiles to swap them until the colors blend in a smooth line. Fewer swaps scores higher, and each puzzle gets longer and subtler.",
		mine: "the gradient",
	},
	link:
	{
		sub: "A gradient is missing one tile. Pick the color that fits the gap. Gets harder as your streak grows.",
		mine: "your pick",
	},
	closer:
	{
		sub: "Which side is closer to the target in the middle? The difference shrinks as you get them right.",
		mine: "your choice",
	},
	rush:
	{
		sub: "Find the exact match as many times as you can. You start with 60 seconds, every correct tap adds 2 more, and every miss costs 3.",
		mine: "",
	},
	mem:
	{
		sub: "The target shows for a few seconds, then hides. Mix it from memory. The memorize time gets shorter each round.",
		mine: "your mix",
	},
	opp:
	{
		sub: "Mix the exact opposite of the target color. Every channel flips: 255 minus red, 255 minus green, 255 minus blue.",
		mine: "your opposite",
	},
	filter:
	{
		sub: "A colored filter is covering the picture. Use the red, green and blue sliders to cancel it out so it matches the original.",
		mine: "your fix",
	},
	simon:
	{
		sub: "Watch a sequence of colors, then tap them back in order. Each level adds a color and the pads get more alike.",
		mine: "",
	},
	duo:
	{
		sub: "Two players, one device. Each player picks a secret color, then each tries to find the other one with numbered sliders. Every guess shows how far off it is. Reach 98% accuracy in the fewest guesses to win.",
		mine: "",
	},
} as const;

type ModeId = keyof typeof MODES;
const isMode = (m: string): m is ModeId => Object.hasOwn(MODES, m);

/** Modes scored round by round, whose rounds line up in the reel. */
type ScoredId = "classic" | "hunt" | "sort" | "link" | "closer" | "mem" | "opp" | "filter";
/** Scored modes where each round is simply right or wrong. */
const BINARY = new Set<ModeId>(["link", "closer"]);

type Round =
{
	t: RGB;
	m: RGB;
	s: number;
	thumb?: RGB[];
};
type RunState =
{
	run: Round[];
	streak: number;
	locked: boolean;
	target: RGB;
	started: boolean;
};

const freshRun = (): RunState => (
{
	run: [],
	streak: 0,
	locked: false,
	target: [0, 0, 0],
	started: false,
});
export const S: Record<ScoredId, RunState> =
{
	classic: freshRun(),
	hunt: freshRun(),
	sort: freshRun(),
	link: freshRun(),
	closer: freshRun(),
	mem: freshRun(),
	opp: freshRun(),
	filter: freshRun(),
};

const isScored = (m: ModeId): m is ScoredId => Object.hasOwn(S, m);

export const life: Life = loadLife();
export function persistLife(): void
{
	saveLife(life);
}

type Stat = [string, string | number];

type ModeHooks =
{
	/** The first time the mode shows. */
	start: () => void;
	/** Each later time the mode shows. Defaults to redrawing the stats. */
	resume?: () => void;
	/** The "Start a new run" button. */
	reset: () => void;
	/** Enter pressed outside a button; returns true when the mode used it. */
	enterKey?: () => boolean;
	/** The stats strip and all-time line, for modes without a reel. */
	stats?: () =>
	{
		items: Stat[];
		lifetime: string;
	};
};

const HOOKS = new Map<ModeId, ModeHooks>();
const started = new Set<ModeId>();
let mode: ModeId = "classic";

export const currentMode = (): ModeId => mode;
export const registerMode = (m: ModeId, hooks: ModeHooks): void => void HOOKS.set(m, hooks);

const PERCENT = /^([\d.]+)%$/;

function countUp(el: Element | null): void
{
	const m = el?.textContent ? PERCENT.exec(el.textContent) : null;
	if (!el || !m || reducedMotion()) return;
	const v = Number(m[1]);
	const t0 = performance.now();
	const dur = 750;
	let lt = 0;
	const step = (t: number): void =>
	{
		const p = Math.min(1, (t - t0) / dur);
		const e = 1 - (1 - p) ** 3;
		el.textContent = `${(v * e).toFixed(1)}%`;
		if (t - lt > 65 && p < 1)
		{
			lt = t;
			tone(300 + e * v * 9, 0.02, "square", 0.018);
		}
		if (p < 1) requestAnimationFrame(step);
	};
	el.textContent = "0.0%";
	requestAnimationFrame(step);
}

export const gradeHTML = (s: number): string =>
{
	const [g, col] = gradeOf(s);
	return `<div class="score">${s.toFixed(1)}%</div><div class="grade" style="color:${col};text-shadow:0 0 12px ${col}">${g}</div>`;
};

function resultHTML(t: RGB, m: RGB, s: number, mineLabel: string, note = ""): string
{
	const names = ["R", "G", "B"];
	const cols = ["var(--r)", "var(--g)", "var(--b)"];
	let h = gradeHTML(s);
	if (note) h += `<p style="color:var(--dim);margin:0 0 10px">${note}</p>`;
	h += '<div class="cmp"><div class="h"></div>';
	h += names.map((n, i) => `<div class="h" style="color:${cols[i]}">${n}</div>`).join("");
	h += `<div class="k">Target</div>${t.map((v) => `<div>${v}</div>`).join("")}`;
	h += `<div class="k">${mineLabel}</div>${m.map((v) => `<div>${v}</div>`).join("")}`;
	h += `<div class="k">Off by</div>${m
		.map((v, i) =>
		{
			const d = v - t[i]!;
			return `<div>${d > 0 ? "+" : ""}${d}</div>`;
		})
		.join("")}`;
	return `${h}</div><button type="button" class="next">NEXT COLOR</button>`;
}

export function pushRun(m: ScoredId, e: Round): void
{
	const st = S[m];
	const L = life[m];
	if (BINARY.has(m) && e.s === 100) L.correct = (L.correct ?? 0) + 1;
	st.locked = true;
	st.run.push(e);
	st.streak = e.s >= 80 ? st.streak + 1 : 0;
	L.rounds++;
	if (e.s > L.best) L.best = e.s;
	if (st.streak > L.bestStreak) L.bestStreak = st.streak;
	persistLife();
	renderAll();
}

/** Shows a result panel whose button starts the next round. */
export function showRes(m: ScoredId, html: string, next: () => void): void
{
	const r = $(`r-${m}`);
	r.innerHTML = html;
	r.classList.add("on");
	const score = r.querySelector(".score");
	const sm = score?.textContent ?? "";
	countUp(score);
	snd.lock();
	const v = Number.parseFloat(sm);
	if (!Number.isNaN(v) && sm.includes("%"))
		setTimeout(
			() =>
			{
				snd.grade(v);
			},
			reducedMotion() ? 0 : 720,
		);
	for (const c of document.querySelectorAll(`#m-${m} .chip`)) enter(c, "flash");
	const n = r.querySelector<HTMLButtonElement>(".next");
	n?.addEventListener("click", next);
	n?.focus(
		{
			preventScroll: true,
		},
	);
}

const LABELS: Partial<Record<ScoredId, string>> =
{
	classic: "Yours",
	hunt: "Your pick",
	mem: "Yours",
	opp: "Yours",
	filter: "Your fix",
};

/** Scores a round against its target, adds it to the run and shows the result. */
export function record(m: ScoredId, t: RGB, mine: RGB, next: () => void, score?: number, note = ""): void
{
	const s = score ?? scoreOf(t, mine);
	pushRun(
		m,
		{
			t,
			m: mine,
			s,
		},
	);
	showRes(m, resultHTML(t, mine, s, LABELS[m] ?? "Your guess", note), next);
}

function scoredStats(m: ScoredId): Stat[]
{
	const st = S[m];
	const round = st.run.length + (st.locked ? 0 : 1);
	if (BINARY.has(m))
	{
		const ok = st.run.filter((r) => r.s === 100).length;
		return [
			["Round", round],
			["✓ Right", ok],
			["✗ Wrong", st.run.length - ok],
			["Streak", st.streak],
		];
	}
	const tot = st.run.reduce((a, r) => a + r.s, 0);
	return [
		["Round", round],
		["Average", st.run.length ? `${(tot / st.run.length).toFixed(1)}%` : "-"],
		["Streak 80%+", st.streak],
		["Best round", st.run.length ? `${Math.max(...st.run.map((r) => r.s)).toFixed(1)}%` : "-"],
	];
}

function reelHTML(m: ScoredId): string
{
	const run = S[m].run;
	if (!run.length)
		return `<div class="empty">${m === "sort" ? "Each solved gradient will line up here." : `Your rounds will line up here: target on the left, ${MODES[m].mine} on the right.`}</div>`;
	return run
		.toReversed()
		.map((r, i) =>
		{
			const swatch = r.thumb
				? `<div class="thumb" style="background:linear-gradient(90deg,${r.thumb.map(css).join(",")})"></div>`
				: `<div class="pair"><div style="background:${css(r.t)}"></div><div style="background:${css(r.m)}"></div></div>`;
			const score = BINARY.has(m)
				? r.s === 100
					? '<span style="color:var(--g)">✓</span>'
					: '<span style="color:var(--r)">✗</span>'
				: `${r.s.toFixed(1)}%`;
			return `<div class="it">${swatch}<div class="pc">${score}</div>Round ${run.length - i}</div>`;
		})
		.join("");
}

function scoredLifetime(m: ScoredId): string
{
	const L = life[m];
	if (!L.rounds) return "";
	if (BINARY.has(m))
		return `All-time in this mode on this device: ${L.rounds} rounds, ${L.correct ?? 0} right, longest streak ${L.bestStreak}.`;
	return `All-time in this mode on this device: ${L.rounds} rounds, best round ${L.best.toFixed(1)}%, longest 80%+ streak ${L.bestStreak}.`;
}

/** Redraws the stats strip, the reel and the all-time line for the mode showing. */
export function renderAll(): void
{
	const custom = HOOKS.get(mode)?.stats;
	const scored = !custom && isScored(mode) ? mode : null;
	const {items, lifetime} = scored
		?
			{
				items: scoredStats(scored),
				lifetime: scoredLifetime(scored),
			}
		: (custom?.() ??
			{
				items: [],
				lifetime: "",
			});
	const box = $("stats");
	box.style.gridTemplateColumns = innerWidth > 600 ? `repeat(${items.length},minmax(0,1fr))` : "";
	box.innerHTML = items.map(([k, v]) => `<div class="stat"><b>${v}</b><span>${k}</span></div>`).join("");
	$("reelWrap").style.display = scored ? "" : "none";
	if (scored)
	{
		const reel = $("reel");
		reel.innerHTML = reelHTML(scored);
		reel.scrollLeft = 0;
	}
	$("lifetime").textContent = lifetime;
}

function setMode(want: string): void
{
	const m = isMode(want) ? want : "classic";
	mode = m;
	for (const b of document.querySelectorAll<HTMLElement>(".tabs button"))
		b.setAttribute("aria-selected", String(b.dataset["m"] === m));
	for (const s of document.querySelectorAll(".mode")) s.classList.toggle("on", s.id === `m-${m}`);
	$("sub").textContent = MODES[m].sub;
	const hooks = HOOKS.get(m);
	if (!started.has(m))
	{
		started.add(m);
		hooks?.start();
	}
	else if (hooks?.resume) hooks.resume();
	else renderAll();
	if (location.hash !== `#${m}`) history.replaceState(null, "", `#${m}`);
}

/** Lets a mode start fresh the next time it shows, as when it leaves mid-round. */
export const restartOnReturn = (m: ModeId): void => void started.delete(m);

export function initShell(): void
{
	for (const b of document.querySelectorAll<HTMLElement>(".tabs button"))
		b.addEventListener("click", () =>
		{
			setMode(b.dataset["m"] ?? "classic");
		});
	addEventListener("hashchange", () =>
	{
		setMode(location.hash.slice(1));
	});
	$("reset").addEventListener("click", () =>
	{
		HOOKS.get(mode)?.reset();
	});
	document.addEventListener("keydown", (e) =>
	{
		if (e.key !== "Enter" || e.target instanceof HTMLButtonElement) return;
		if (HOOKS.get(mode)?.enterKey?.()) e.preventDefault();
	});
	setMode(location.hash.slice(1) || "classic");
}

/** Hooks for a mode that plays round after round: `round` deals a new one and `lock` scores it. */
export function scoredHooks(
	m: ScoredId,
	round: () => void,
	lock: () => void,
	extra: Partial<ModeHooks> = {},
): ModeHooks
{
	return {
		start: round,
		reset: () =>
		{
			S[m].run = [];
			S[m].streak = 0;
			round();
		},
		enterKey: () =>
		{
			if (S[m].locked) round();
			else lock();
			return true;
		},
		...extra,
	};
}
