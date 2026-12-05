// Three R, G and B sliders that paint a chip as they move.
import {css, type RGB} from "./color.ts";
import {$, $as} from "./dom.ts";

type Sliders =
{
	els: [HTMLInputElement, HTMLInputElement, HTMLInputElement];
	get: () => RGB;
	set: (c: RGB) => void;
	focus: () => void;
};

/**
 * Wires the sliders `${prefix}r`, `${prefix}g` and `${prefix}b`. `onChange` runs on every move and every `set`; when
 * `numbers` is true each slider's `<output id="${id}v">` shows its value.
 */
export function sliders(prefix: string, onChange: (c: RGB) => void, numbers = false): Sliders
{
	const els: Sliders["els"] = [
		$as(`${prefix}r`, HTMLInputElement),
		$as(`${prefix}g`, HTMLInputElement),
		$as(`${prefix}b`, HTMLInputElement),
	];
	const get = (): RGB => [Number(els[0].value), Number(els[1].value), Number(els[2].value)];
	const paint = (): void =>
	{
		if (numbers) for (const e of els) $(`${e.id}v`).textContent = e.value;
		onChange(get());
	};
	for (const e of els) e.addEventListener("input", paint);
	return {
		els,
		get,
		set: (c) =>
		{
			for (const [i, e] of els.entries()) e.value = String(c[i]);
			paint();
		},
		focus: () =>
		{
			els[0].focus(
				{
					preventScroll: true,
				},
			);
		},
	};
}

export const paintChip =
	(id: string) =>
	(c: RGB): void =>
	{
		$(id).style.backgroundColor = css(c);
	};
