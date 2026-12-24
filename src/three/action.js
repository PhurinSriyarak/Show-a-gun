// What each gun does in the figure's hands. The buttons for it are listed as `moves` in catalog.js.
import { Sniper } from './action-bullpup';
import { Carbine } from './action-m4';

const ACTORS = { m4: Carbine, bullpup: Sniper };

/** An Actor for the build that `held` (from holdBuild) has in hand; it moves `root`, the build on screen. */
export const actorFor = (figure, held, root) => new ACTORS[held.build.gun](figure, held, root);
