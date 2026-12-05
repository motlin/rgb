import "@fontsource/orbitron/latin-700.css";
import "@fontsource/share-tech-mono/latin-400.css";
import "@fontsource/tektur/latin-900.css";
import "./styles/game.css";
import {initCloser} from "./game/modes/closer.ts";
import {initClassic} from "./game/modes/classic.ts";
import {initDuo} from "./game/modes/duo.ts";
import {initFilter} from "./game/modes/filter.ts";
import {initHunt} from "./game/modes/hunt.ts";
import {initLink} from "./game/modes/link.ts";
import {initMemory} from "./game/modes/memory.ts";
import {initOdd} from "./game/modes/odd.ts";
import {initOpposite} from "./game/modes/opposite.ts";
import {initRush} from "./game/modes/rush.ts";
import {initSimon} from "./game/modes/simon.ts";
import {initSort} from "./game/modes/sort.ts";
import {initShell} from "./game/shell.ts";
import {initSound} from "./game/sound.ts";
import {registerServiceWorker} from "./pwa/register.ts";

// Each part starts on its own, so a failure in one mode leaves the others playable. The shell goes last: it shows the
// mode named in the address, which needs that mode's hooks registered.
for (const init of [
	initSound,
	initClassic,
	initHunt,
	initOdd,
	initSort,
	initLink,
	initCloser,
	initRush,
	initMemory,
	initOpposite,
	initFilter,
	initSimon,
	initDuo,
	initShell,
])
{
	try
	{
		init();
	}
	catch (error)
	{
		reportError(error);
	}
}
registerServiceWorker();
