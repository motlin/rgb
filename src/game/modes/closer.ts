// Closer Call: which side is closer to the target in the middle? The gap shrinks with each right answer.
import {css, oddColor, rand, randomColor, type RGB, scoreOf} from "../color.ts";
import {$, enter} from "../dom.ts";
import {currentMode, pushRun, registerMode, renderAll, restartOnReturn, S, scoredHooks} from "../shell.ts";
import {snd} from "../sound.ts";
import {nextLevel} from "./link.ts";

/** The extra CIEDE2000 distance of the farther side: 10 at first, 12% less each level, never under 1. */
export const closerGap = (level: number): number => Math.max(1, 10 * 0.88 ** level);

export function initCloser(): void
{
	const st = S.closer;
	const CC:
	{
		level: number;
		busy: boolean;
		closer: 0 | 1;
		c: [RGB, RGB];
	} =
	{
		level: 0,
		busy: false,
		closer: 0,
		c: [
			[0, 0, 0],
			[0, 0, 0],
		],
	};
	const sides = [$("ccA"), $("ccB")] as const;

	function round(): void
	{
		enter($("m-closer"));
		st.locked = false;
		CC.busy = false;
		const T = randomColor();
		const near = rand(4, 12);
		const A = oddColor(T, near);
		const B = oddColor(T, near + closerGap(CC.level));
		st.target = T;
		CC.closer = Math.random() < 0.5 ? 0 : 1;
		CC.c = CC.closer === 0 ? [A, B] : [B, A];
		$("ccT").style.backgroundColor = css(T);
		sides[0].style.backgroundColor = css(CC.c[0]);
		sides[1].style.backgroundColor = css(CC.c[1]);
		sides[0].className = "cc ccl";
		sides[1].className = "cc ccr";
		$("ccMsg").textContent = "";
		renderAll();
	}

	function pick(i: 0 | 1): void
	{
		if (CC.busy || currentMode() !== "closer") return;
		CC.busy = true;
		const ok = i === CC.closer;
		const T = st.target;
		sides[CC.closer].classList.add("ok");
		if (ok) snd.ok();
		else
		{
			sides[i].classList.add("bad");
			snd.bad();
		}
		const m = CC.c.map((c) => scoreOf(T, c).toFixed(1));
		CC.level = nextLevel(CC.level, ok);
		$("ccMsg").innerHTML =
			`<span style="color:${ok ? "var(--g)" : "var(--r)"}">${ok ? "Correct!" : "Not quite."}</span> <span style="color:var(--dim)">Left matched ${m[0]}%, right matched ${m[1]}%.</span>`;
		pushRun(
			"closer",
			{
				t: T,
				m: CC.c[i],
				s: ok ? 100 : 0,
			},
		);
		setTimeout(
			() =>
			{
				if (currentMode() === "closer") round();
				else restartOnReturn("closer");
			},
			ok ? 1000 : 1800,
		);
	}

	sides[0].addEventListener("click", () =>
	{
		pick(0);
	});
	sides[1].addEventListener("click", () =>
	{
		pick(1);
	});
	document.addEventListener("keydown", (e) =>
	{
		if (currentMode() !== "closer" || (e.key !== "ArrowLeft" && e.key !== "ArrowRight")) return;
		e.preventDefault();
		pick(e.key === "ArrowLeft" ? 0 : 1);
	});

	registerMode(
		"closer",
		{
			...scoredHooks("closer", round, () => {}),
			reset: () =>
			{
				CC.level = 0;
				st.run = [];
				st.streak = 0;
				round();
			},
			enterKey: () => false,
		},
	);
}
