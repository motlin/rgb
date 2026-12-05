// 2 Player: each player picks a secret color on one device, then each hunts the other's with numbered sliders.
// Reaching 98% accuracy in fewer guesses wins; a tie on guesses goes to the higher final accuracy.
import {css, randomColor, type RGB} from "../color.ts";
import {$, $as, enter, esc, plural} from "../dom.ts";
import {sliders} from "../sliders.ts";
import {currentMode, registerMode, renderAll} from "../shell.ts";
import {setQuiet, snd} from "../sound.ts";

type Phase = "setup" | "pick" | "pass" | "guess" | "win" | "final";
type Guess =
{
	g: RGB;
	d: number;
	acc: number;
};
export type Result =
{
	n: number;
	gaveUp: boolean;
	acc: number;
	last: RGB | null;
	secret: RGB;
};

/** The sum of the channel differences, 0 to 765. */
export const distance = (a: RGB, b: RGB): number =>
	Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]);
export const accuracy = (d: number): number => 100 * (1 - d / 765);
const WIN_ACCURACY = 98;

/** The winner's index, or -1 for a tie: fewer guesses, then higher accuracy; giving up loses to any finish. */
export function winner(a: Result, b: Result): -1 | 0 | 1
{
	const score = (r: Result): number => (r.gaveUp ? Infinity : r.n);
	if (score(a) < score(b)) return 0;
	if (score(b) < score(a)) return 1;
	if (a.acc !== b.acc && !(a.gaveUp && b.gaveUp)) return a.acc > b.acc ? 0 : 1;
	return -1;
}

const other = (i: 0 | 1): 0 | 1 => (i === 0 ? 1 : 0);

export function initDuo(): void
{
	const DU:
	{
		names: [string, string];
		secrets: [RGB, RGB];
		res: [Result | null, Result | null];
		hist: Guess[];
		cur: 0 | 1;
		phase: Phase;
		after: (() => void) | null;
	} =
	{
		names: ["Player 1", "Player 2"],
		secrets: [
			[0, 0, 0],
			[0, 0, 0],
		],
		res: [null, null],
		hist: [],
		cur: 0,
		phase: "setup",
		after: null,
	};
	setQuiet(() => currentMode() === "duo" && DU.phase === "pick");
	const pick = sliders("dp", (c) => void ($("duPC").style.backgroundColor = css(c)), true);
	const guess = sliders("dg", (c) => void ($("duG").style.backgroundColor = css(c)), true);
	const name = (i: 0 | 1): string => DU.names[i];

	function show(ph: Phase): void
	{
		DU.phase = ph;
		for (const d of document.querySelectorAll("#m-duo .duo")) d.classList.toggle("on", d.id === `du-${ph}`);
		renderAll();
	}

	function pickSecret(i: 0 | 1): void
	{
		DU.cur = i;
		$("duPickMsg").textContent =
			`${name(i)}, pick a secret color for ${name(other(i))} to find. Don't let them see!`;
		pick.set(randomColor());
		show("pick");
	}

	function pass(i: 0 | 1, then: () => void, label: "pick" | "guess"): void
	{
		DU.cur = i;
		DU.after = then;
		$("duPassMsg").textContent =
			`Hand the device to ${name(i)}.${label === "pick" ? "" : " The secret color is hidden."}`;
		$("duGo").textContent =
			`I'M ${name(i).toUpperCase()}, ${label === "pick" ? "PICK MY COLOR" : "START GUESSING"}`;
		show("pass");
	}

	function startGuessing(i: 0 | 1): void
	{
		DU.cur = i;
		DU.hist = [];
		guess.set([128, 128, 128]);
		$("duGuessMsg").textContent = `${name(i)}, find ${name(other(i))}'s secret color. Get to 98% accuracy.`;
		$("duFeed").innerHTML =
			'<span class="maxs">Distance = how far off red + green + blue are, added up. 0 is perfect.</span>';
		$("duHist").innerHTML = "";
		show("guess");
	}

	function begin(): void
	{
		DU.res = [null, null];
		DU.hist = [];
		pickSecret(0);
	}

	function done(gaveUp: boolean): void
	{
		const i = DU.cur;
		const secret = DU.secrets[other(i)];
		const last = DU.hist.at(-1) ?? null;
		const n = DU.hist.length;
		DU.res[i] =
		{
			n,
			gaveUp,
			acc: last ? last.acc : 0,
			last: last ? last.g : null,
			secret,
		};
		$("duWS").style.backgroundColor = css(secret);
		$("duWG").style.backgroundColor = last ? css(last.g) : "#333";
		$("duWScore").textContent = gaveUp ? "REVEALED" : `${n} ${plural(n, "GUESS", "GUESSES")}`;
		const gr = $("duWGrade");
		gr.textContent = gaveUp ? "GAVE UP" : n <= 3 ? "AMAZING!" : n <= 6 ? "NICE WORK!" : "GOT IT!";
		const col = gaveUp ? "#ff2d55" : "#2dff7a";
		gr.style.color = col;
		gr.style.textShadow = `0 0 12px ${col}`;
		$("duWMsg").textContent =
			gaveUp || !last
				? `The secret color was ${secret.join(", ")}. ${name(i)} gave up after ${n} ${plural(n, "guess", "guesses")}.`
				: `${name(i)} found ${name(other(i))}'s color (${secret.join(", ")}) in ${n} ${plural(n, "guess", "guesses")} with ${last.acc.toFixed(1)}% accuracy.`;
		$("duNext").textContent = i === 0 ? `PASS TO ${name(1).toUpperCase()}` : "SEE WHO WON";
		show("win");
		if (gaveUp) snd.over();
	}

	function makeGuess(): void
	{
		if (DU.phase !== "guess") return;
		const secret = DU.secrets[other(DU.cur)];
		const g = guess.get();
		const d = distance(g, secret);
		const acc = accuracy(d);
		DU.hist.push(
			{
				g,
				d,
				acc,
			},
		);
		if (acc >= WIN_ACCURACY)
		{
			snd.level();
			done(false);
			return;
		}
		const prev = DU.hist.at(-2)?.d ?? null;
		const trend =
			prev === null
				? ""
				: d < prev
					? ' <span style="color:var(--g)">Closer!</span>'
					: d > prev
						? ' <span style="color:var(--r)">Further away.</span>'
						: " Same distance.";
		$("duFeed").innerHTML =
			`Guess ${DU.hist.length}: distance <b>${d}</b>, accuracy <b>${acc.toFixed(1)}%</b>.${trend}`;
		if (prev !== null && d < prev) snd.ok();
		else snd.bad();
		enter($("duFeed"), "quick");
		$("duHist").innerHTML = DU.hist
			.toReversed()
			.map(
				(h, k) =>
					`<div class="hrow"><span>#${DU.hist.length - k}</span><span class="sw" style="background:${css(h.g)}"></span><span>${h.g.join(", ")}</span><b>${h.d} away, ${h.acc.toFixed(1)}%</b></div>`,
			)
			.join("");
		renderAll();
	}

	function final(): void
	{
		const [a, b] = DU.res;
		if (!a || !b) return;
		const w = winner(a, b);
		$("duFTitle").textContent = w === -1 ? "IT'S A TIE!" : `${name(w).toUpperCase()} WINS!`;
		const sameCount = (a.gaveUp ? Infinity : a.n) === (b.gaveUp ? Infinity : b.n);
		$("duFMsg").textContent =
			w < 0
				? "Same number of guesses and the same accuracy."
				: sameCount
					? "Same number of guesses, so the higher final accuracy wins."
					: "Fewest guesses wins.";
		$("duFCards").innerHTML = (
			[
				[a, 0],
				[b, 1],
			] as const
		)
			.map(
				([r, i]) =>
					`<div class="fcard${i === w ? " win" : ""}"><h3>${esc(name(i))}</h3><div class="pair"><div style="background:${css(r.secret)}"></div><div style="background:${r.last ? css(r.last) : "#333"}"></div></div><b>${r.gaveUp ? "Gave up" : `${r.n} ${plural(r.n, "guess", "guesses")}`}</b><span style="color:var(--dim)">final accuracy ${r.acc.toFixed(1)}%</span></div>`,
			)
			.join("");
		show("final");
		if (w < 0) snd.ok();
		else snd.level();
	}

	$("duStart").addEventListener("click", () =>
	{
		DU.names = [
			$as("duN1", HTMLInputElement).value.trim() || "Player 1",
			$as("duN2", HTMLInputElement).value.trim() || "Player 2",
		];
		begin();
	});
	$("duLockSecret").addEventListener("click", () =>
	{
		const i = DU.cur;
		DU.secrets[i] = pick.get();
		pick.set([128, 128, 128]);
		if (i === 0)
			pass(
				1,
				() =>
				{
					pickSecret(1);
				},
				"pick",
			);
		else
			pass(
				0,
				() =>
				{
					startGuessing(0);
				},
				"guess",
			);
	});
	$("duGo").addEventListener("click", () =>
	{
		DU.after?.();
	});
	$("duGuess").addEventListener("click", makeGuess);
	$("duGiveUp").addEventListener("click", () =>
	{
		if (DU.phase === "guess") done(true);
	});
	$("duNext").addEventListener("click", () =>
	{
		if (DU.cur === 0)
			pass(
				1,
				() =>
				{
					startGuessing(1);
				},
				"guess",
			);
		else final();
	});
	$("duAgain").addEventListener("click", () =>
	{
		DU.names = [DU.names[1], DU.names[0]];
		begin();
	});
	$("duNew").addEventListener("click", () =>
	{
		$as("duN1", HTMLInputElement).value = "";
		$as("duN2", HTMLInputElement).value = "";
		DU.hist = [];
		DU.res = [null, null];
		show("setup");
	});

	const score = (i: 0 | 1): string | number =>
	{
		const r = DU.res[i];
		return r ? (r.gaveUp ? "gave up" : r.n) : "-";
	};
	registerMode(
		"duo",
		{
			start: () =>
			{
				show("setup");
			},
			reset: () =>
			{
				DU.hist = [];
				DU.res = [null, null];
				show("setup");
			},
			enterKey: () =>
			{
				if (DU.phase === "guess") makeGuess();
				else if (DU.phase === "setup") $("duStart").click();
				else return false;
				return true;
			},
			stats: () => (
			{
				items: [
					[esc(name(0)), score(0)],
					[esc(name(1)), score(1)],
					["Guesses now", DU.hist.length],
					["Best so far", DU.hist.length ? `${Math.max(...DU.hist.map((h) => h.acc)).toFixed(1)}%` : "-"],
				],
				lifetime: "",
			}),
		},
	);
}
