// The four generated pictures that Color Hunt searches and Fix the Filter tints, each drawn at 800 by 600 in a hue
// family set by `base`.
import {hsl, rand} from "./color.ts";

export const SW = 800;
export const SH = 600;

type Scene = (sx: CanvasRenderingContext2D, base: number) => void;

function mountains(sx: CanvasRenderingContext2D, base: number): void
{
	const g = sx.createLinearGradient(0, 0, 0, SH * 0.75);
	g.addColorStop(0, hsl(base + 220, 60, 18));
	g.addColorStop(0.55, hsl(base + 300, 70, 50));
	g.addColorStop(1, hsl(base + 20, 95, 68));
	sx.fillStyle = g;
	sx.fillRect(0, 0, SW, SH);
	const sunX = rand(150, 650);
	const sunY = rand(220, 330);
	const sg = sx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 180);
	sg.addColorStop(0, hsl(base + 45, 100, 88));
	sg.addColorStop(0.25, hsl(base + 35, 100, 65, 0.9));
	sg.addColorStop(1, hsl(base + 20, 100, 60, 0));
	sx.fillStyle = sg;
	sx.fillRect(0, 0, SW, SH);
	for (let i = 0; i < 4; i++)
	{
		const y0 = 280 + i * 45;
		sx.beginPath();
		sx.moveTo(0, SH);
		for (let x = 0; x <= SW + 40; x += 40) sx.lineTo(x, y0 - rand(0, 110 - i * 20));
		sx.lineTo(SW, SH);
		sx.closePath();
		const mg = sx.createLinearGradient(0, y0 - 110, 0, y0 + 120);
		mg.addColorStop(0, hsl(base + 260 + i * 12, 35 + i * 8, 42 - i * 8));
		mg.addColorStop(1, hsl(base + 250 + i * 12, 40, 20 - i * 3));
		sx.fillStyle = mg;
		sx.fill();
	}
	for (let y = 470; y < SH; y += 4)
	{
		sx.fillStyle = hsl(base + 200 + (y - 470) * 0.4, 55, 28 + Math.sin(y) * 6, 0.55);
		sx.fillRect(0, y, SW, 3);
	}
}

function fruit(sx: CanvasRenderingContext2D, base: number): void
{
	const w = sx.createLinearGradient(0, 0, 0, 400);
	w.addColorStop(0, hsl(base, 35, 82));
	w.addColorStop(1, hsl(base + 20, 30, 58));
	sx.fillStyle = w;
	sx.fillRect(0, 0, SW, 400);
	const t = sx.createLinearGradient(0, 380, 0, SH);
	t.addColorStop(0, hsl(base + 30, 45, 40));
	t.addColorStop(1, hsl(base + 20, 50, 20));
	sx.fillStyle = t;
	sx.fillRect(0, 380, SW, SH - 380);
	for (let i = 0; i < 14; i++)
	{
		sx.fillStyle = hsl(base + 25, 40, 25 + rand(0, 12), 0.35);
		sx.fillRect(0, 390 + i * 15, SW, rand(2, 6));
	}
	sx.fillStyle = hsl(base + 180, 30, 30, 0.35);
	sx.beginPath();
	sx.ellipse(400, 470, 250, 40, 0, 0, Math.PI * 2);
	sx.fill();
	const bowlHue = rand(0, 360);
	const fruits = Array.from(
		{
			length: 11,
		},
		() => (
		{
			x: rand(210, 590),
			y: rand(250, 370),
			r: rand(38, 58),
			h: rand(0, 360),
		}),
	);
	fruits.sort((a, b) => a.y - b.y);
	for (const f of fruits)
	{
		const g = sx.createRadialGradient(f.x - f.r * 0.35, f.y - f.r * 0.4, f.r * 0.1, f.x, f.y, f.r);
		g.addColorStop(0, hsl(f.h, 90, 78));
		g.addColorStop(0.5, hsl(f.h, 85, 52));
		g.addColorStop(1, hsl(f.h + 10, 80, 24));
		sx.fillStyle = g;
		sx.beginPath();
		sx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
		sx.fill();
		sx.fillStyle = hsl(rand(90, 140), 60, 32);
		sx.beginPath();
		sx.ellipse(f.x + 6, f.y - f.r + 2, 12, 5, -0.5, 0, Math.PI * 2);
		sx.fill();
	}
	const bg = sx.createLinearGradient(160, 0, 640, 0);
	bg.addColorStop(0, hsl(bowlHue, 50, 25));
	bg.addColorStop(0.4, hsl(bowlHue, 60, 62));
	bg.addColorStop(1, hsl(bowlHue, 50, 22));
	sx.fillStyle = bg;
	sx.beginPath();
	sx.moveTo(150, 350);
	sx.bezierCurveTo(170, 500, 630, 500, 650, 350);
	sx.closePath();
	sx.fill();
}

function city(sx: CanvasRenderingContext2D, base: number): void
{
	const g = sx.createLinearGradient(0, 0, 0, SH);
	g.addColorStop(0, hsl(base + 230, 70, 10));
	g.addColorStop(0.7, hsl(base + 280, 60, 32));
	g.addColorStop(1, hsl(base + 330, 80, 55));
	sx.fillStyle = g;
	sx.fillRect(0, 0, SW, SH);
	const mx = rand(80, 720);
	const mg = sx.createRadialGradient(mx, 90, 5, mx, 90, 70);
	mg.addColorStop(0, hsl(base + 50, 60, 92));
	mg.addColorStop(0.4, hsl(base + 50, 60, 80, 0.8));
	mg.addColorStop(1, hsl(base + 50, 60, 80, 0));
	sx.fillStyle = mg;
	sx.fillRect(0, 0, SW, 240);
	for (let layer = 0; layer < 2; layer++)
	{
		let x = -20;
		while (x < SW)
		{
			const w = rand(50, 110);
			const h = rand(140, layer ? 330 : 430);
			const y = 560 - h;
			const bh = rand(0, 360);
			const bgd = sx.createLinearGradient(x, 0, x + w, 0);
			bgd.addColorStop(0, hsl(bh, 25, layer ? 22 : 14));
			bgd.addColorStop(1, hsl(bh, 20, layer ? 12 : 8));
			sx.fillStyle = bgd;
			sx.fillRect(x, y, w, h);
			for (let wy = y + 10; wy < 550; wy += 18)
				for (let wx = x + 8; wx < x + w - 10; wx += 14)
					if (Math.random() < 0.45)
					{
						sx.fillStyle = hsl(rand(30, 60), 90, rand(55, 78));
						sx.fillRect(wx, wy, 7, 10);
					}
			x += w + rand(2, 12);
		}
	}
	for (let i = 0; i < 5; i++)
	{
		const h = rand(0, 360);
		const x = rand(40, 700);
		const y = rand(320, 520);
		sx.shadowColor = hsl(h, 100, 60);
		sx.shadowBlur = 24;
		sx.fillStyle = hsl(h, 100, 65);
		sx.fillRect(x, y, rand(50, 110), rand(10, 18));
	}
	sx.shadowBlur = 0;
	const st = sx.createLinearGradient(0, 560, 0, SH);
	st.addColorStop(0, hsl(base + 260, 15, 22));
	st.addColorStop(1, hsl(base + 260, 15, 8));
	sx.fillStyle = st;
	sx.fillRect(0, 560, SW, 40);
}

function bubbles(sx: CanvasRenderingContext2D, base: number): void
{
	const g = sx.createLinearGradient(0, 0, SW, SH);
	g.addColorStop(0, hsl(base, 70, 20));
	g.addColorStop(1, hsl(base + 120, 70, 40));
	sx.fillStyle = g;
	sx.fillRect(0, 0, SW, SH);
	for (let i = 0; i < 45; i++)
	{
		const x = rand(0, SW);
		const y = rand(0, SH);
		const r = rand(20, 120);
		const h = base + rand(-90, 200);
		const rg = sx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.05, x, y, r);
		rg.addColorStop(0, hsl(h, 90, 75, 0.65));
		rg.addColorStop(1, hsl(h + 20, 85, 40, 0.45));
		sx.fillStyle = rg;
		sx.beginPath();
		sx.arc(x, y, r, 0, Math.PI * 2);
		sx.fill();
	}
}

export const SCENES: readonly Scene[] = [mountains, fruit, city, bubbles];

/** Clears the canvas and draws scene `i` in a random hue family. */
export function drawScene(sx: CanvasRenderingContext2D, i: number): void
{
	sx.clearRect(0, 0, SW, SH);
	SCENES[i]!(sx, rand(0, 360));
	sx.shadowBlur = 0;
}
