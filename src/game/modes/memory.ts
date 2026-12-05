// Memory Mix: the target shows for a few seconds, then hides, and the player mixes it from memory.
import {css, randomColor} from "../color.ts";
import {$, $as, enter} from "../dom.ts";
import {paintChip, sliders} from "../sliders.ts";
import {currentMode, record, registerMode, renderAll, S, scoredHooks} from "../shell.ts";
import {snd} from "../sound.ts";

/** Seconds the target shows: 3 at first, 0.15 less each round, never under 1.2. */
export const memorizeSeconds = (round: number): number => Math.max(1.2, 3 - 0.15 * round);

export function initMemory(): void
{
	const mix = sliders("m", paintChip("mY"));
	const st = S.mem;
	const lockBtn = $as("mLock", HTMLButtonElement);
	const msg = $("mMsg");
	let timer: ReturnType<typeof setInterval> | undefined;

	function round(): void
	{
		st.target = randomColor();
		st.locked = false;
		mix.set([128, 128, 128]);
		for (const e of mix.els) e.disabled = true;
		lockBtn.disabled = true;
		const mt = $("mT");
		mt.style.backgroundColor = css(st.target);
		mt.textContent = "";
		let left = memorizeSeconds(st.run.length);
		msg.textContent = `Memorize! ${left.toFixed(1)}s`;
		clearInterval(timer);
		timer = setInterval(() =>
		{
			const pl = Math.ceil(left);
			left -= 0.1;
			if (Math.ceil(left) < pl && left > 0) snd.count();
			if (left > 0)
			{
				msg.textContent = `Memorize! ${left.toFixed(1)}s`;
				return;
			}
			snd.whoosh();
			clearInterval(timer);
			mt.style.backgroundColor = "#222";
			mt.textContent = "?";
			for (const e of mix.els) e.disabled = false;
			lockBtn.disabled = false;
			msg.textContent = "Now mix it from memory.";
			if (currentMode() === "mem") mix.focus();
		}, 100);
		$("r-mem").classList.remove("on");
		enter($("m-mem"));
		renderAll();
	}

	function lock(): void
	{
		if (st.locked || lockBtn.disabled) return;
		const mt = $("mT");
		mt.style.backgroundColor = css(st.target);
		mt.textContent = "";
		record("mem", st.target, mix.get(), round);
	}

	lockBtn.addEventListener("click", lock);
	registerMode("mem", scoredHooks("mem", round, lock));
}
