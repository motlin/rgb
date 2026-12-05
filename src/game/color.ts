// Color math shared by every mode: CIELAB, the CIEDE2000 difference, scores and grades, and the random colors the
// modes build their puzzles from.
export type RGB = readonly [number, number, number];

export const css = (c: RGB): string => `rgb(${c[0]},${c[1]},${c[2]})`;
export const clamp = (v: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, v));
const rnd = (): number => Math.floor(Math.random() * 256);
export const randomColor = (): RGB => [rnd(), rnd(), rnd()];
export const rand = (lo: number, hi: number): number => lo + Math.random() * (hi - lo);
export const hsl = (h: number, s: number, l: number, a = 1): string =>
	`hsla(${((h % 360) + 360) % 360},${s}%,${l}%,${a})`;
export const mapRGB = (c: RGB, f: (v: number, i: number) => number): RGB => [f(c[0], 0), f(c[1], 1), f(c[2], 2)];
export const sameRGB = (a: RGB, b: RGB): boolean => a[0] === b[0] && a[1] === b[1] && a[2] === b[2];

const lin = (c: number): number =>
{
	const v = c / 255;
	return v <= 0.040_45 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
};
const labF = (t: number): number => (t > 0.008_856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);

export function lab([r, g, b]: RGB): RGB
{
	const R = lin(r);
	const G = lin(g);
	const B = lin(b);
	const X = (R * 0.4124 + G * 0.3576 + B * 0.1805) / 0.950_47;
	const Y = R * 0.2126 + G * 0.7152 + B * 0.0722;
	const Z = (R * 0.0193 + G * 0.1192 + B * 0.9505) / 1.088_83;
	return [116 * labF(Y) - 16, 500 * (labF(X) - labF(Y)), 200 * (labF(Y) - labF(Z))];
}

const rad = (d: number): number => (d * Math.PI) / 180;
const deg = (r: number): number => (r * 180) / Math.PI;
const p7 = (x: number): number => x ** 7;
const hue = (b: number, a: number): number =>
{
	if (a === 0 && b === 0) return 0;
	const h = deg(Math.atan2(b, a));
	return h < 0 ? h + 360 : h;
};

/** The CIEDE2000 color difference between two sRGB colors. */
export function de2000(c1: RGB, c2: RGB): number
{
	const [L1, a1, b1] = lab(c1);
	const [L2, a2, b2] = lab(c2);
	const Cb = (Math.hypot(a1, b1) + Math.hypot(a2, b2)) / 2;
	const G = 0.5 * (1 - Math.sqrt(p7(Cb) / (p7(Cb) + p7(25))));
	const a1p = (1 + G) * a1;
	const a2p = (1 + G) * a2;
	const C1p = Math.hypot(a1p, b1);
	const C2p = Math.hypot(a2p, b2);
	const h1p = hue(b1, a1p);
	const h2p = hue(b2, a2p);
	const dL = L2 - L1;
	const dC = C2p - C1p;
	let dh = 0;
	if (C1p * C2p !== 0)
	{
		dh = h2p - h1p;
		if (dh > 180) dh -= 360;
		else if (dh < -180) dh += 360;
	}
	const dH = 2 * Math.sqrt(C1p * C2p) * Math.sin(rad(dh / 2));
	const Lb = (L1 + L2) / 2;
	const Cbp = (C1p + C2p) / 2;
	let hb = h1p + h2p;
	if (C1p * C2p !== 0)
	{
		if (Math.abs(h1p - h2p) <= 180) hb = (h1p + h2p) / 2;
		else hb = h1p + h2p < 360 ? (h1p + h2p + 360) / 2 : (h1p + h2p - 360) / 2;
	}
	const T =
		1 -
		0.17 * Math.cos(rad(hb - 30)) +
		0.24 * Math.cos(rad(2 * hb)) +
		0.32 * Math.cos(rad(3 * hb + 6)) -
		0.2 * Math.cos(rad(4 * hb - 63));
	const dT = 30 * Math.exp(-(((hb - 275) / 25) ** 2));
	const Rc = 2 * Math.sqrt(p7(Cbp) / (p7(Cbp) + p7(25)));
	const Sl = 1 + (0.015 * (Lb - 50) ** 2) / Math.sqrt(20 + (Lb - 50) ** 2);
	const Sc = 1 + 0.045 * Cbp;
	const Sh = 1 + 0.015 * Cbp * T;
	const Rt = -Math.sin(rad(2 * dT)) * Rc;
	return Math.sqrt((dL / Sl) ** 2 + (dC / Sc) ** 2 + (dH / Sh) ** 2 + Rt * (dC / Sc) * (dH / Sh));
}

/** How well a mix matches a target, from 0 to 100. */
export const scoreOf = (a: RGB, b: RGB): number => clamp(100 - de2000(a, b) * 2.5, 0, 100);

export function gradeOf(s: number): [string, string]
{
	if (s >= 97) return ["PERFECT", "#fff"];
	if (s >= 90) return ["EXCELLENT", "#2dff7a"];
	if (s >= 80) return ["GREAT", "#7affd9"];
	if (s >= 65) return ["GOOD", "#2d8cff"];
	if (s >= 45) return ["CLOSE-ISH", "#ffcc33"];
	return ["MISS", "#ff2d55"];
}

export const lerpC = (a: RGB, b: RGB, t: number): RGB => mapRGB(a, (v, i) => Math.round(v + (b[i]! - v) * t));

export function shuffle<T>(arr: T[]): T[]
{
	for (let i = arr.length - 1; i > 0; i--)
	{
		const j = Math.floor(Math.random() * (i + 1));
		[arr[i], arr[j]] = [arr[j]!, arr[i]!];
	}
	return arr;
}

/** A color about `target` CIEDE2000 away from `base`, in a random direction. */
export function oddColor(base: RGB, target: number): RGB
{
	let bestC: RGB = base;
	let bestErr = 1e9;
	for (let t = 0; t < 24; t++)
	{
		const v0: RGB = [rand(-1, 1), rand(-1, 1), rand(-1, 1)];
		const n = Math.hypot(...v0) || 1;
		const v = mapRGB(v0, (a) => a / n);
		const at = (dist: number): RGB => mapRGB(base, (b, j) => Math.round(clamp(b + v[j]! * dist, 0, 255)));
		let lo = 0;
		let hi = 255;
		for (let i = 0; i < 18; i++)
		{
			const mid = (lo + hi) / 2;
			if (de2000(base, at(mid)) < target) lo = mid;
			else hi = mid;
		}
		const c = at(hi);
		const err = Math.abs(de2000(base, c) - target);
		if (err < bestErr)
		{
			bestErr = err;
			bestC = c;
		}
		if (err < target * 0.15) break;
	}
	return bestC;
}

/** Two random colors whose difference falls between lo and hi, or as close to that as 300 tries get. */
export function pairAt(lo: number, hi: number): [RGB, RGB]
{
	const a = randomColor();
	let best = randomColor();
	let bd = 1e9;
	for (let k = 0; k < 300; k++)
	{
		const b = randomColor();
		const d = de2000(a, b);
		const e = d < lo ? lo - d : d > hi ? d - hi : 0;
		if (e < bd)
		{
			bd = e;
			best = b;
		}
		if (!e) break;
	}
	return [a, best];
}

/** The fewest swaps that sort a permutation of 0..n-1: the items out of place minus the cycles they form. */
export function minSwaps(order: readonly number[]): number
{
	const seen = new Set<number>();
	let cycles = 0;
	let len = 0;
	for (let i = 0; i < order.length; i++)
	{
		if (seen.has(i) || order[i] === i) continue;
		let j = i;
		cycles++;
		while (!seen.has(j))
		{
			seen.add(j);
			len++;
			j = order[j]!;
		}
	}
	return len - cycles;
}
