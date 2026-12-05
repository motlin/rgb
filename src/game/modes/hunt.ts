// Color Hunt: the target is a real patch of a generated picture. Zoom, pan, tap a spot, and lock in.
import {clamp, css, de2000, rand, type RGB} from "../color.ts";
import {$, $as, enter} from "../dom.ts";
import {drawScene, SCENES, SH, SW} from "../scenes.ts";
import {record, registerMode, renderAll, S, scoredHooks} from "../shell.ts";
import {snd} from "../sound.ts";

type Point =
{
	x: number;
	y: number;
};

/** The color at (x, y) in RGBA pixel data `w` pixels wide. */
function pixel(data: Uint8ClampedArray, w: number, x: number, y: number): RGB
{
	const i = (y * w + x) * 4;
	return [data[i]!, data[i + 1]!, data[i + 2]!];
}

const near = (a: RGB, b: RGB, limit: number): boolean =>
	Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]) <= limit;

/**
 * A spot whose color is a smooth patch about 15 pixels across, so it can be seen and tapped, and which shows up in as
 * little of the picture as possible, so there is one place to look. Falls back to the middle.
 */
function pickTarget(
	data: Uint8ClampedArray,
	w: number,
	h: number,
	tries = 160,
): Point &
{
	c: RGB;
}
{
	const px = (x: number, y: number): RGB => pixel(data, w, x, y);
	const smooth = (x: number, y: number, c: RGB): boolean =>
	{
		for (let dy = -7; dy <= 7; dy += 7)
			for (let dx = -7; dx <= 7; dx += 7) if (!near(px(x + dx, y + dy), c, 14)) return false;
		return true;
	};
	const grid: RGB[] = [];
	for (let y = 4; y < h; y += 10) for (let x = 4; x < w; x += 10) grid.push(px(x, y));
	let best:
		| (Point &
		  {
				c: RGB;
		  })
		| null = null;
	let bestCount = 1e9;
	for (let k = 0; k < tries; k++)
	{
		const x = Math.floor(rand(12, w - 12));
		const y = Math.floor(rand(12, h - 12));
		const c = px(x, y);
		if (!smooth(x, y, c)) continue;
		let cnt = 0;
		for (const g of grid) if (near(g, c, 17) && de2000(g, c) < 4) cnt++;
		if (cnt >= 1 && cnt < bestCount)
		{
			bestCount = cnt;
			best =
			{
				x,
				y,
				c,
			};
		}
	}
	if (best) return best;
	const x = Math.floor(w / 2);
	const y = Math.floor(h / 2);
	return {
		x,
		y,
		c: px(x, y),
	};
}

export function initHunt(): void
{
	const st = S.hunt;
	const scene = document.createElement("canvas");
	scene.width = SW;
	scene.height = SH;
	const sx = scene.getContext(
		"2d",
		{
			willReadFrequently: true,
		},
	)!;
	const hc = $as("hc", HTMLCanvasElement);
	const hx = hc.getContext("2d")!;
	let sData = new Uint8ClampedArray(SW * SH * 4);
	const H:
	{
		z: number;
		cx: number;
		cy: number;
		pick:
			| (Point &
			  {
					c: RGB;
			  })
			| null;
		tpos: Point | null;
	} =
	{
		z: 1,
		cx: SW / 2,
		cy: SH / 2,
		pick: null,
		tpos: null,
	};
	let lastScene = -1;

	const px = (x: number, y: number): RGB => pixel(sData, SW, x, y);
	const scale = (): number => (hc.clientWidth / SW) * H.z;
	function keepInView(): void
	{
		const hw = SW / (2 * H.z);
		const hh = SH / (2 * H.z);
		H.cx = clamp(H.cx, hw, SW - hw);
		H.cy = clamp(H.cy, hh, SH - hh);
	}

	function draw(): void
	{
		const W = hc.clientWidth;
		const Hh = hc.clientHeight;
		if (!W) return;
		const d = devicePixelRatio || 1;
		if (hc.width !== Math.round(W * d) || hc.height !== Math.round(Hh * d))
		{
			hc.width = Math.round(W * d);
			hc.height = Math.round(Hh * d);
		}
		const k = scale();
		hx.setTransform(1, 0, 0, 1, 0, 0);
		hx.clearRect(0, 0, hc.width, hc.height);
		hx.imageSmoothingEnabled = H.z < 3;
		hx.setTransform(k * d, 0, 0, k * d, (W / 2 - H.cx * k) * d, (Hh / 2 - H.cy * k) * d);
		hx.drawImage(scene, 0, 0);
		hx.setTransform(d, 0, 0, d, 0, 0);
		const ring = (p: Point, col: string, dash: boolean): void =>
		{
			const x = W / 2 + (p.x + 0.5 - H.cx) * k;
			const y = Hh / 2 + (p.y + 0.5 - H.cy) * k;
			const r = Math.max(10, k * 0.9);
			hx.setLineDash(dash ? [5, 4] : []);
			hx.lineWidth = 3;
			hx.strokeStyle = "#000";
			hx.beginPath();
			hx.arc(x, y, r + 1, 0, 7);
			hx.stroke();
			hx.lineWidth = 2;
			hx.strokeStyle = col;
			hx.beginPath();
			hx.arc(x, y, r, 0, 7);
			hx.stroke();
			hx.setLineDash([]);
		};
		if (H.pick) ring(H.pick, "#ff3df2", false);
		if (st.locked && H.tpos) ring(H.tpos, "#fff", true);
		$("zl").textContent =
			`${H.z < 10 ? H.z.toFixed(1) : Math.round(H.z)}x${st.locked ? "  white ring = one spot with the target color" : ""}`;
	}

	function round(): void
	{
		st.locked = false;
		let i: number;
		do i = Math.floor(Math.random() * SCENES.length);
		while (i === lastScene);
		lastScene = i;
		drawScene(sx, i);
		// Light grain only, then a target that is a real, visible patch of the picture.
		const img = sx.getImageData(0, 0, SW, SH);
		const d = img.data;
		for (let j = 0; j < d.length; j += 4)
		{
			const n = (Math.random() - 0.5) * 4;
			d[j] = d[j]! + n;
			d[j + 1] = d[j + 1]! + n;
			d[j + 2] = d[j + 2]! + n;
		}
		sx.putImageData(img, 0, 0);
		sData = d;
		const best = pickTarget(sData, SW, SH);
		st.target = best.c;
		H.tpos =
		{
			x: best.x,
			y: best.y,
		};
		H.pick = null;
		$("hT").style.backgroundColor = css(st.target);
		const hy = $("hY");
		hy.style.backgroundColor = "";
		hy.textContent = "?";
		$("hMsg").textContent = "";
		$("r-hunt").classList.remove("on");
		enter($("m-hunt"));
		H.z = 1;
		H.cx = SW / 2;
		H.cy = SH / 2;
		draw();
		renderAll();
	}

	function zoomAt(sxp: number, syp: number, nz: number): void
	{
		const W = hc.clientWidth;
		const Hh = hc.clientHeight;
		const k = scale();
		const px0 = H.cx + (sxp - W / 2) / k;
		const py0 = H.cy + (syp - Hh / 2) / k;
		H.z = clamp(nz, 1, 32);
		const k2 = scale();
		H.cx = px0 - (sxp - W / 2) / k2;
		H.cy = py0 - (syp - Hh / 2) / k2;
		keepInView();
		draw();
	}

	const ptrs = new Map<number, [number, number]>();
	/** The two touches of a pinch, while there are exactly two. */
	const pair = (): [[number, number], [number, number]] | null =>
	{
		const [a, b] = [...ptrs.values()];
		return ptrs.size === 2 && a && b ? [a, b] : null;
	};
	let drag:
	{
		x: number;
		y: number;
		cx: number;
		cy: number;
		moved: boolean;
	} | null = null;
	let pinch:
	{
		d: number;
		z: number;
	} | null = null;
	const local = (e: PointerEvent | WheelEvent): [number, number] =>
	{
		const r = hc.getBoundingClientRect();
		return [e.clientX - r.left, e.clientY - r.top];
	};
	hc.addEventListener("pointerdown", (e) =>
	{
		hc.setPointerCapture(e.pointerId);
		ptrs.set(e.pointerId, local(e));
		if (ptrs.size === 1)
		{
			const [x, y] = local(e);
			drag =
			{
				x,
				y,
				cx: H.cx,
				cy: H.cy,
				moved: false,
			};
		}
		else
		{
			const two = pair();
			if (!two) return;
			const [a, b] = two;
			pinch =
			{
				d: Math.hypot(a[0] - b[0], a[1] - b[1]),
				z: H.z,
			};
			if (drag) drag.moved = true;
		}
	});
	hc.addEventListener("pointermove", (e) =>
	{
		if (!ptrs.has(e.pointerId)) return;
		ptrs.set(e.pointerId, local(e));
		const two = pair();
		if (two && pinch)
		{
			const [a, b] = two;
			zoomAt((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (pinch.z * Math.hypot(a[0] - b[0], a[1] - b[1])) / pinch.d);
			return;
		}
		if (drag)
		{
			const [x, y] = local(e);
			const dx = x - drag.x;
			const dy = y - drag.y;
			if (Math.hypot(dx, dy) > 5) drag.moved = true;
			if (drag.moved)
			{
				const k = scale();
				H.cx = drag.cx - dx / k;
				H.cy = drag.cy - dy / k;
				keepInView();
				draw();
			}
		}
	});
	function ptrEnd(e: PointerEvent): void
	{
		if (!ptrs.has(e.pointerId)) return;
		if (ptrs.size === 1 && drag && !drag.moved && !st.locked)
		{
			const [x, y] = local(e);
			const k = scale();
			const sxp = Math.floor(clamp(H.cx + (x - hc.clientWidth / 2) / k, 0, SW - 1));
			const syp = Math.floor(clamp(H.cy + (y - hc.clientHeight / 2) / k, 0, SH - 1));
			H.pick =
			{
				x: sxp,
				y: syp,
				c: px(sxp, syp),
			};
			snd.tap();
			const hy = $("hY");
			hy.style.backgroundColor = css(H.pick.c);
			hy.textContent = "";
			$("hMsg").textContent = "";
			draw();
		}
		ptrs.delete(e.pointerId);
		if (ptrs.size < 2) pinch = null;
		const rest = [...ptrs.values()][0];
		if (ptrs.size === 1 && rest)
			drag =
			{
				x: rest[0],
				y: rest[1],
				cx: H.cx,
				cy: H.cy,
				moved: true,
			};
		else if (!ptrs.size) drag = null;
	}
	hc.addEventListener("pointerup", ptrEnd);
	hc.addEventListener("pointercancel", ptrEnd);
	hc.addEventListener(
		"wheel",
		(e) =>
		{
			e.preventDefault();
			const [x, y] = local(e);
			zoomAt(x, y, H.z * Math.exp(-e.deltaY * 0.0015));
		},
		{
			passive: false,
		},
	);
	$("zIn").addEventListener("click", () =>
	{
		zoomAt(hc.clientWidth / 2, hc.clientHeight / 2, H.z * 1.6);
	});
	$("zOut").addEventListener("click", () =>
	{
		zoomAt(hc.clientWidth / 2, hc.clientHeight / 2, H.z / 1.6);
	});
	$("zFit").addEventListener("click", () =>
	{
		H.z = 1;
		H.cx = SW / 2;
		H.cy = SH / 2;
		draw();
	});
	new ResizeObserver(() =>
	{
		draw();
	}).observe(hc);

	function lock(): void
	{
		if (st.locked) return;
		if (!H.pick)
		{
			$("hMsg").textContent = "Tap the picture to pick a spot first.";
			return;
		}
		const e = de2000(st.target, H.pick.c);
		record(
			"hunt",
			st.target,
			H.pick.c,
			round,
			clamp(100 - e * 4, 0, 100),
			"Scored only on how close your color is, so any spot with the same shade counts.",
		);
		draw();
	}
	$("hLock").addEventListener("click", lock);

	registerMode(
		"hunt",
		scoredHooks(
			"hunt",
			round,
			lock,
			{
				resume: () =>
				{
					renderAll();
					requestAnimationFrame(draw);
				},
			},
		),
	);
}
