// Fix the Filter: a colored filter tints a picture; turn each channel down or up until it matches the original.
import {clamp, mapRGB, rand, type RGB} from "../color.ts";
import {$, $as, enter} from "../dom.ts";
import {drawScene, SCENES, SH, SW} from "../scenes.ts";
import {sliders} from "../sliders.ts";
import {record, registerMode, renderAll, S, scoredHooks} from "../shell.ts";

/** A slider's 0 to 200 as a channel gain from 0.4 to 1.6, with 100 at 1. */
export const gain = (v: number): number => 0.4 + (v / 200) * 1.2;

/** A random filter: each channel's gain within `strength` of 1, with at least one channel 60% of that far off. */
export function randomFilter(strength: number): RGB
{
	let f: RGB;
	do f = [1 + rand(-strength, strength), 1 + rand(-strength, strength), 1 + rand(-strength, strength)];
	while (Math.max(...f.map((v) => Math.abs(v - 1))) < strength * 0.6);
	return f;
}

const fmt = (a: RGB): string => `red x${a[0].toFixed(2)}, green x${a[1].toFixed(2)}, blue x${a[2].toFixed(2)}`;

const W = 400;
const H = 300;

export function initFilter(): void
{
	const st = S.filter;
	const full = document.createElement("canvas");
	full.width = SW;
	full.height = SH;
	const fullCtx = full.getContext("2d")!;
	const origCtx = $as("fO", HTMLCanvasElement).getContext(
		"2d",
		{
			willReadFrequently: true,
		},
	)!;
	const outCtx = $as("fY", HTMLCanvasElement).getContext("2d")!;
	let orig: ImageData | null = null;
	let filter: RGB = [1, 1, 1];
	let mean: RGB = [0, 0, 0];
	const fix = sliders("x", () =>
	{
		render();
	});
	const applied = (): RGB =>
	{
		const g = fix.get();
		return [filter[0] * gain(g[0]), filter[1] * gain(g[1]), filter[2] * gain(g[2])];
	};

	function render(): void
	{
		if (!orig) return;
		const p = applied();
		const src = orig.data;
		const img = outCtx.createImageData(W, H);
		const o = img.data;
		for (let i = 0; i < src.length; i += 4)
		{
			o[i] = src[i]! * p[0];
			o[i + 1] = src[i + 1]! * p[1];
			o[i + 2] = src[i + 2]! * p[2];
			o[i + 3] = 255;
		}
		outCtx.putImageData(img, 0, 0);
	}

	function round(): void
	{
		st.locked = false;
		drawScene(fullCtx, Math.floor(Math.random() * SCENES.length));
		origCtx.drawImage(full, 0, 0, W, H);
		orig = origCtx.getImageData(0, 0, W, H);
		const d = orig.data;
		const m = [0, 0, 0];
		for (let i = 0; i < d.length; i += 4)
		{
			m[0]! += d[i]!;
			m[1]! += d[i + 1]!;
			m[2]! += d[i + 2]!;
		}
		const px = d.length / 4;
		mean = [Math.round(m[0]! / px), Math.round(m[1]! / px), Math.round(m[2]! / px)];
		filter = randomFilter(Math.min(0.5, 0.32 + 0.02 * st.run.length));
		fix.set([100, 100, 100]);
		$("r-filter").classList.remove("on");
		enter($("m-filter"));
		renderAll();
	}

	function lock(): void
	{
		if (st.locked) return;
		const p = applied();
		const mine = mapRGB(mean, (v, j) => Math.round(clamp(v * p[j]!, 0, 255)));
		record(
			"filter",
			mean,
			mine,
			round,
			undefined,
			`The filter was ${fmt(filter)}. After your fix: ${fmt(p)} (perfect is x1.00). Numbers below are the picture's average color.`,
		);
	}

	$("xLock").addEventListener("click", lock);
	registerMode("filter", scoredHooks("filter", round, lock));
}
