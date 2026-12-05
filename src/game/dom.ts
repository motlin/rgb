// Small DOM helpers every mode uses. The markup in index.html always has the ids the modes look up, so a miss is a
// bug and throws.
export function $(id: string): HTMLElement
{
	const el = document.getElementById(id);
	if (!el) throw new Error(`#${id} is missing from the page`);
	return el;
}

/** The element with this id, which has to be of the given kind, such as an input or a canvas. */
export function $as<T extends HTMLElement>(id: string, kind: new () => T): T
{
	const el = document.getElementById(id);
	if (!(el instanceof kind)) throw new Error(`#${id} is missing or the wrong kind of element`);
	return el;
}

/** The nearest element around an event's target that matches the selector. */
export function closest(event: Event, selector: string): HTMLElement | null
{
	const el = event.target instanceof Element ? event.target.closest(selector) : null;
	return el instanceof HTMLElement ? el : null;
}

export const esc = (t: string): string =>
	t.replaceAll(
		/[&<>"']/g,
		(c) =>
			(
			{
				"&": "&amp;",
				"<": "&lt;",
				">": "&gt;",
				'"': "&quot;",
				"'": "&#39;",
			})[c] ?? c,
	);

export const reducedMotion = (): boolean => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Restarts an element's entrance animation. */
export function enter(el: Element | null, cls = "enter"): void
{
	if (!el) return;
	el.classList.remove("enter", "quick");
	// Reading layout makes the browser see the class come off before it goes back on.
	el.getBoundingClientRect();
	el.classList.add(cls);
}

export const plural = (n: number, one: string, many = `${one}s`): string => (n === 1 ? one : many);
