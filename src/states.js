// The game's screens as a table, on the engine's state machine.
import { createStates } from '@prime-time/engine/core/states.js';

export const { STATES, canChange } = createStates({
  transitions: {
    menu: ['game'],
    game: ['replay', 'over', 'menu'],
    replay: ['game', 'over'],
    over: ['menu', 'game'],
  },
  home: 'menu',
});
