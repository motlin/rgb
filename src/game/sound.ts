// Sound effects, synthesized with Web Audio so there are no sound files. The mute choice is kept under
// rgbColorsSound.
import {$} from "./dom.ts";

const SOUND_KEY = "rgbColorsSound";

const SFX:
{
	ctx: AudioContext | null;
	on: boolean;
	lastSlide: number;
	quiet: () => boolean;
} =
{
	ctx: null,
	on: true,
	lastSlide: 0,
	quiet: () => false,
};

/** Silences every sound while `quiet` returns true, such as while a player picks a secret color. */
export function setQuiet(quiet: () => boolean): void
{
	SFX.quiet = quiet;
}

function audio(): AudioContext | null
{
	if (!SFX.ctx)
	{
		try
		{
			SFX.ctx = new AudioContext();
		}
		catch
		{
			return null;
		}
	}
	if (SFX.ctx.state === "suspended") void SFX.ctx.resume();
	return SFX.ctx;
}

export function tone(f: number, dur: number, type: OscillatorType = "square", vol = 0.05, when = 0, to?: number): void
{
	if (!SFX.on || SFX.quiet()) return;
	const c = audio();
	if (!c) return;
	const t = c.currentTime + when;
	const o = c.createOscillator();
	const g = c.createGain();
	o.type = type;
	o.frequency.setValueAtTime(f, t);
	if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
	g.gain.setValueAtTime(0.0001, t);
	g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
	g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
	o.connect(g).connect(c.destination);
	o.start(t);
	o.stop(t + dur + 0.03);
}

function noise(dur: number, vol: number): void
{
	if (!SFX.on || SFX.quiet()) return;
	const c = audio();
	if (!c) return;
	const b = c.createBuffer(1, Math.floor(c.sampleRate * dur), c.sampleRate);
	const d = b.getChannelData(0);
	for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
	const n = c.createBufferSource();
	const f = c.createBiquadFilter();
	const g = c.createGain();
	n.buffer = b;
	f.type = "bandpass";
	f.frequency.setValueAtTime(2400, c.currentTime);
	f.frequency.exponentialRampToValueAtTime(500, c.currentTime + dur);
	g.gain.value = vol;
	n.connect(f).connect(g).connect(c.destination);
	n.start();
}

const PADS = [262, 330, 392, 523, 587, 659, 784, 880, 988];

export const snd =
{
	tap: (): void =>
	{
		tone(700, 0.05, "square", 0.035);
	},
	tab: (): void =>
	{
		tone(900, 0.06, "square", 0.03, 0, 1500);
	},
	lock: (): void =>
	{
		tone(240, 0.14, "sawtooth", 0.045, 0, 480);
	},
	ok: (): void =>
	{
		tone(880, 0.08, "square", 0.045);
		tone(1320, 0.14, "square", 0.045, 0.07);
	},
	bad: (): void =>
	{
		tone(190, 0.28, "sawtooth", 0.055, 0, 85);
	},
	swap: (): void =>
	{
		tone(480, 0.08, "triangle", 0.06, 0, 900);
	},
	whoosh: (): void =>
	{
		noise(0.35, 0.25);
	},
	count: (): void =>
	{
		tone(1050, 0.045, "square", 0.03);
	},
	level: (): void =>
	{
		for (const [i, f] of [392, 523, 659, 784].entries()) tone(f, 0.11, "square", 0.045, i * 0.06);
	},
	over: (): void =>
	{
		for (const [i, f] of [392, 330, 262, 196].entries()) tone(f, 0.2, "sawtooth", 0.045, i * 0.15);
	},
	pad: (i: number): void =>
	{
		tone(PADS[i % PADS.length]!, 0.32, "triangle", 0.09);
	},
	grade: (s: number): void =>
	{
		if (s >= 97)
			for (const [i, f] of [523, 659, 784, 1047, 1319].entries()) tone(f, 0.16, "square", 0.045, i * 0.07);
		else if (s >= 80)
		{
			tone(659, 0.1, "square", 0.045);
			tone(988, 0.2, "square", 0.045, 0.1);
		}
		else if (s >= 45) tone(440, 0.22, "triangle", 0.07, 0, 350);
		else tone(210, 0.35, "sawtooth", 0.05, 0, 80);
	},
};

/** Unlocks audio on the first touch, clicks buttons and ticks sliders, and wires the mute button. */
export function initSound(): void
{
	try
	{
		SFX.on = localStorage.getItem(SOUND_KEY) !== "off";
	}
	catch
	{
		// Storage can be blocked; sound stays on.
	}
	document.addEventListener(
		"pointerdown",
		() =>
		{
			audio();
		},
		{
			capture: true,
		},
	);
	document.addEventListener(
		"click",
		(e) =>
		{
			const b = e.target instanceof Element ? e.target.closest("button") : null;
			if (!b || b.disabled) return;
			if (b.closest(".tabs")) snd.tab();
			else if (b.id === "mute" || b.id.endsWith("Lock")) return;
			else if (!b.matches(".tile,.st,.cc,.pb")) snd.tap();
		},
		true,
	);
	document.addEventListener("input", (e) =>
	{
		const t = e.target;
		if (!(t instanceof HTMLInputElement) || t.type !== "range") return;
		const now = performance.now();
		if (now - SFX.lastSlide < 45) return;
		SFX.lastSlide = now;
		tone(220 + (Number(t.value) / Number(t.max)) * 660, 0.018, "triangle", 0.02);
	});

	const mute = $("mute");
	const sync = (): void =>
	{
		mute.textContent = SFX.on ? "Sound on" : "Sound off";
		mute.setAttribute("aria-pressed", String(!SFX.on));
	};
	mute.addEventListener("click", () =>
	{
		SFX.on = !SFX.on;
		try
		{
			localStorage.setItem(SOUND_KEY, SFX.on ? "on" : "off");
		}
		catch
		{
			// The choice lasts for this visit only.
		}
		sync();
		if (SFX.on) snd.ok();
	});
	sync();
}
