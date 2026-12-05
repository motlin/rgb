// Classic: mix red, green and blue by eye to match a random target.
import {css, randomColor} from "../color.ts";
import {$, enter} from "../dom.ts";
import {paintChip, sliders} from "../sliders.ts";
import {record, registerMode, renderAll, S, scoredHooks} from "../shell.ts";

export function initClassic(): void
{
	const mix = sliders("f", paintChip("cY"));
	const st = S.classic;

	function round(): void
	{
		st.target = randomColor();
		st.locked = false;
		$("cT").style.backgroundColor = css(st.target);
		mix.set([128, 128, 128]);
		$("r-classic").classList.remove("on");
		enter($("m-classic"));
		renderAll();
		mix.focus();
	}

	function lock(): void
	{
		if (!st.locked) record("classic", st.target, mix.get(), round);
	}

	$("cLock").addEventListener("click", lock);
	registerMode("classic", scoredHooks("classic", round, lock));
}
