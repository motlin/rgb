// Opposite: mix the inverse of the target, 255 minus each channel.
import {css, mapRGB, randomColor, type RGB} from "../color.ts";
import {$, enter} from "../dom.ts";
import {paintChip, sliders} from "../sliders.ts";
import {record, registerMode, renderAll, S, scoredHooks} from "../shell.ts";

export const opposite = (c: RGB): RGB => mapRGB(c, (v) => 255 - v);

export function initOpposite(): void
{
	const mix = sliders("op", paintChip("oY"));
	const st = S.opp;
	let shown: RGB = [0, 0, 0];

	function round(): void
	{
		st.locked = false;
		shown = randomColor();
		st.target = opposite(shown);
		$("oT").style.backgroundColor = css(shown);
		mix.set([128, 128, 128]);
		$("r-opp").classList.remove("on");
		enter($("m-opp"));
		renderAll();
	}

	function lock(): void
	{
		if (st.locked) return;
		record(
			"opp",
			st.target,
			mix.get(),
			round,
			undefined,
			`The target was ${shown.join(", ")}, so its exact opposite is ${st.target.join(", ")}.`,
		);
		const k = document.querySelector("#r-opp .cmp .k");
		if (k) k.textContent = "Opposite";
	}

	$("oLock").addEventListener("click", lock);
	registerMode("opp", scoredHooks("opp", round, lock));
}
