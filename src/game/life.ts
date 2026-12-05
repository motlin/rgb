// All-time stats per mode, kept on this device under rgbColorsLife2. The first version kept only Classic's stats
// under rgbColorsLife; those carry over when there is nothing newer.
const LIFE_KEY = "rgbColorsLife2";
const OLD_LIFE_KEY = "rgbColorsLife";

type Scored =
{
	rounds: number;
	best: number;
	bestStreak: number;
	correct?: number;
};
type Runs =
{
	runs: number;
	best: number;
};

export type Life =
{
	classic: Scored;
	hunt: Scored;
	odd:
	{
		runs: number;
		bestLevel: number;
	};
	sort: Scored;
	link: Scored;
	closer: Scored;
	rush: Runs;
	mem: Scored;
	opp: Scored;
	filter: Scored;
	simon: Runs;
};

const scored = (): Scored => (
{
	rounds: 0,
	best: 0,
	bestStreak: 0,
});

export const freshLife = (): Life => (
{
	classic: scored(),
	hunt: scored(),
	odd:
	{
		runs: 0,
		bestLevel: 0,
	},
	sort: scored(),
	link: scored(),
	closer: scored(),
	rush:
	{
		runs: 0,
		best: 0,
	},
	mem: scored(),
	opp: scored(),
	filter: scored(),
	simon:
	{
		runs: 0,
		best: 0,
	},
});

type OldLife =
{
	rounds?: number;
	bestRound?: number;
	bestStreak?: number;
};

// Saved stats are read back as the shape the game wrote, as the original trusted them to be.
// oxlint-disable-next-line typescript/no-unnecessary-type-parameters, typescript/no-unsafe-type-assertion -- the one place saved JSON is given its type
const parseJSON = <T>(text: string): T => JSON.parse(text) as T;

/** Reads saved stats from the current key's text, or else the first version's, over fresh ones. */
export function parseLife(current: string | null, old: string | null): Life
{
	const life = freshLife();
	try
	{
		const saved = parseJSON<Partial<Record<string, object>> | null>(current ?? "null");
		if (saved)
		{
			for (const [k, v] of Object.entries(life)) Object.assign(v, saved[k] ?? {});
			return life;
		}
		const o = parseJSON<OldLife | null>(old ?? "null");
		if (o)
			Object.assign(
				life.classic,
				{
					rounds: o.rounds ?? 0,
					best: o.bestRound ?? 0,
					bestStreak: o.bestStreak ?? 0,
				},
			);
	}
	catch
	{
		// Unreadable stats start over.
	}
	return life;
}

export function loadLife(): Life
{
	try
	{
		return parseLife(localStorage.getItem(LIFE_KEY), localStorage.getItem(OLD_LIFE_KEY));
	}
	catch
	{
		return freshLife();
	}
}

export function saveLife(life: Life): void
{
	try
	{
		localStorage.setItem(LIFE_KEY, JSON.stringify(life));
	}
	catch
	{
		// Storage can be full or blocked; the stats last for this visit.
	}
}
