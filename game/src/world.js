// The Lantern Keeper — all rules, no drawing, no browser.
// createWorld(random) builds the state; step(dt) moves Mara and fires
// whatever she walked to; clickAt / selectItem / advanceDialogue are the
// only ways in. Nothing here touches the canvas or the DOM.

import { FIELD, WALK_SPEED, HOTSPOTS, LENS_NAMES, LENS_TRUE, INVENTORY } from './config.js';

export const EVENT_PICKUP = 1;
export const EVENT_USE = 2;
export const EVENT_TRAVEL = 4;
export const EVENT_WIN = 8;

const SCREENS = { TITLE: 'title', PLAY: 'play', ENDING: 'ending' };

function freshMara() {
  return { x: 640, y: 640, targetX: 640, targetY: 640, walking: false, facing: 1, bob: 0, pending: null };
}

function freshFlags() {
  return {
    metBram: false,
    hasKey: false,
    hasOil: false,
    doorUnlocked: false,
    lampFilled: false,
    lensPos: 0,
    lampLit: false,
  };
}

export function createWorld(random) {
  const state = {
    scene: 'cliff',
    screen: SCREENS.TITLE,
    elapsed: 0,
    clicks: 0,
    startedAt: 0,
    wonAt: 0,
    mara: freshMara(),
    flags: freshFlags(),
    inventory: [],
    selected: null,
    dialogue: [],
    objective: 'Light the great lamp before the storm.',
    gulls: [],
    stars: [],
  };

  // Ambient seeds, fixed by the caller's RNG so ?seed=N is deterministic.
  for (let i = 0; i < 5; i++) {
    state.gulls.push({
      x: random() * FIELD.w,
      y: 60 + random() * 140,
      speed: 14 + random() * 22,
      phase: random() * Math.PI * 2,
    });
  }
  for (let i = 0; i < 70; i++) {
    state.stars.push({
      x: random() * FIELD.w,
      y: random() * 220,
      r: 0.6 + random() * 1.4,
      phase: random() * Math.PI * 2,
    });
  }

  let pendingEvents = 0;
  const emit = (e) => { pendingEvents |= e; };

  function say(speaker, text) {
    state.dialogue.push({ speaker, text });
  }

  function setObjective(text) {
    state.objective = text;
  }

  function reset() {
    state.scene = 'cliff';
    state.screen = SCREENS.TITLE;
    state.elapsed = 0;
    state.clicks = 0;
    state.startedAt = 0;
    state.wonAt = 0;
    state.mara = freshMara();
    state.flags = freshFlags();
    state.inventory = [];
    state.selected = null;
    state.dialogue = [];
    state.objective = 'Light the great lamp before the storm.';
  }

  function startGame() {
    state.screen = SCREENS.PLAY;
    state.startedAt = state.elapsed;
    state.dialogue = [];
    say('Mara', 'The storm is coming in fast. Light the great lamp, and bring the Merryweather home.');
  }

  function playAgain() {
    reset();
    state.screen = SCREENS.PLAY;
    state.startedAt = state.elapsed;
    say('Mara', 'The storm is coming in fast. Light the great lamp, and bring the Merryweather home.');
  }

  function bramLine() {
    const { hasKey, hasOil } = state.flags;
    if (hasKey && hasOil) {
      return 'Key and oil — that is the whole of it. The Merryweather is out there in the dark. Light her up.';
    }
    if (hasKey) {
      return 'You have the key. The oil can hangs on the old lantern post, down the path.';
    }
    if (hasOil) {
      return 'Oil, good. The brass key is in the tackle crate — mind the fish-hooks.';
    }
    return 'Mara! The storm is coming in fast. The key is in the tackle crate, and there is oil on the lantern post. You will need both.';
  }

  function lensAligned() {
    return state.flags.lensPos === LENS_TRUE;
  }

  function enterLampRoom() {
    state.scene = 'lamp';
    state.mara.x = 180;
    state.mara.y = 600;
    state.mara.targetX = 180;
    state.mara.targetY = 600;
    state.mara.walking = false;
    state.mara.pending = null;
    setObjective('Fill the lamp, turn the lens to the sea, and light her.');
    emit(EVENT_TRAVEL);
  }

  function leaveLampRoom() {
    state.scene = 'cliff';
    state.mara.x = 990;
    state.mara.y = 630;
    state.mara.targetX = 990;
    state.mara.targetY = 630;
    state.mara.walking = false;
    state.mara.pending = null;
    setObjective(state.flags.doorUnlocked ? 'Fill the lamp and light her.' : 'Unlock the lighthouse door.');
    emit(EVENT_TRAVEL);
  }

  const ACTIONS = {
    useBram() {
      state.flags.metBram = true;
      say('Bram', bramLine());
    },
    useCrate() {
      if (!state.flags.hasKey) {
        state.flags.hasKey = true;
        state.inventory.push('key');
        say('Mara', 'A brass key, still warm from the sun.');
        if (state.flags.hasOil) setObjective('Unlock the lighthouse door.');
        emit(EVENT_PICKUP);
      } else {
        say('Mara', 'Nothing left but fish-hooks and old line.');
      }
    },
    useOilPost() {
      if (!state.flags.hasOil) {
        state.flags.hasOil = true;
        state.inventory.push('oil');
        say('Mara', 'An oil can, half full. Enough for one good burn.');
        if (state.flags.hasKey) setObjective('Unlock the lighthouse door.');
        emit(EVENT_PICKUP);
      } else {
        say('Mara', 'The hook where the oil can hung, empty now.');
      }
    },
    useCottage() {
      say('Mara', 'Warmth and tea can wait — the lamp cannot.');
    },
    useDoor() {
      if (state.flags.doorUnlocked) {
        say('Mara', 'The door stands open.');
        enterLampRoom();
        return;
      }
      if (state.selected === 'key') {
        state.flags.doorUnlocked = true;
        state.selected = null;
        say('Mara', 'The brass key turns. The door swings open.');
        emit(EVENT_USE);
        enterLampRoom();
        return;
      }
      if (state.flags.hasKey) {
        say('Mara', 'Locked fast — but the brass key is in your pack. Select it from your inventory first.');
        return;
      }
      say('Mara', 'Locked fast. The lighthouse key is somewhere on this cliff.');
    },
    useLamp() {
      if (!state.flags.lampFilled) {
        if (state.selected === 'oil') {
          state.flags.lampFilled = true;
          state.selected = null;
          say('Mara', 'The oil glugs in, dark and slow.');
          setObjective('Turn the lens to the sea, then light her.');
          emit(EVENT_USE);
        } else {
          say('Mara', 'The lamp is dry as a bone. It needs oil.');
        }
        return;
      }
      if (lensAligned()) {
        state.flags.lampLit = true;
        state.wonAt = state.elapsed;
        state.screen = SCREENS.ENDING;
        state.dialogue = [];
        emit(EVENT_WIN);
        return;
      }
      say('Mara', `The lamp is full, but the lens points at ${LENS_NAMES[state.flags.lensPos]}. Turn the crank.`);
    },
    useCrank() {
      state.flags.lensPos = (state.flags.lensPos + 1) % 3;
      if (state.flags.lensPos === LENS_TRUE) {
        say('Mara', 'The lens creaks round — now it points out to sea. True. Light her.');
      } else {
        say('Mara', `The lens creaks round — now it points at ${LENS_NAMES[state.flags.lensPos]}.`);
      }
      emit(EVENT_USE);
    },
    useWindow() {
      say('Mara', 'Rain hammers the glass. Somewhere out there, the Merryweather is running for home.');
    },
    useStairs() {
      leaveLampRoom();
    },
  };

  function hotspotAt(x, y) {
    const list = HOTSPOTS[state.scene];
    for (const h of list) {
      if (h.kind === 'circle') {
        const dx = x - h.x;
        const dy = y - h.y;
        if (dx * dx + dy * dy <= h.r * h.r) return h;
      } else {
        if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) return h;
      }
    }
    return null;
  }

  function walkTo(x, y, pending) {
    const m = state.mara;
    m.targetX = Math.max(20, Math.min(FIELD.w - 20, x));
    m.targetY = Math.max(300, Math.min(700, y));
    m.pending = pending;
    m.walking = true;
    if (m.targetX < m.x - 2) m.facing = -1;
    else if (m.targetX > m.x + 2) m.facing = 1;
  }

  function clickAt(x, y) {
    if (state.screen !== SCREENS.PLAY) return;
    state.clicks += 1;
    if (state.dialogue.length > 0) {
      advanceDialogue();
      return;
    }
    // Inventory strip: clicking a slot selects / deselects that object.
    if (y >= INVENTORY.stripY) {
      const i = Math.floor((x - INVENTORY.slotX0) / INVENTORY.slotDX);
      if (i >= 0 && i < state.inventory.length) selectItem(i);
      return;
    }
    const hot = hotspotAt(x, y);
    if (hot) {
      const [wx, wy] = hot.walkTo;
      walkTo(wx, wy, hot.id);
      return;
    }
    walkTo(x, y, null);
  }

  const HOTSPOT_ACTIONS = {
    bram: 'useBram',
    crate: 'useCrate',
    post: 'useOilPost',
    cottage: 'useCottage',
    door: 'useDoor',
    lamp: 'useLamp',
    crank: 'useCrank',
    window: 'useWindow',
    stairs: 'useStairs',
  };

  function useHotspot(id) {
    const fn = ACTIONS[HOTSPOT_ACTIONS[id]];
    if (fn) fn();
  }

  function selectItem(index) {
    const item = state.inventory[index];
    if (!item) return;
    state.selected = state.selected === item ? null : item;
  }

  function advanceDialogue() {
    if (state.dialogue.length > 0) state.dialogue.shift();
  }

  function step(dt) {
    state.elapsed += dt;
    const m = state.mara;
    if (m.walking) {
      const dx = m.targetX - m.x;
      const dy = m.targetY - m.y;
      const dist = Math.hypot(dx, dy);
      const stepLen = WALK_SPEED * dt;
      if (dist <= stepLen) {
        m.x = m.targetX;
        m.y = m.targetY;
        m.walking = false;
        m.bob = 0;
        const pending = m.pending;
        m.pending = null;
        if (pending) useHotspot(pending);
      } else {
        m.x += (dx / dist) * stepLen;
        m.y += (dy / dist) * stepLen;
        m.bob += dt * 10;
        m.facing = dx < 0 ? -1 : 1;
      }
    }
    for (const g of state.gulls) {
      g.x += g.speed * dt;
      if (g.x > FIELD.w + 40) {
        g.x = -40;
        g.y = 60 + ((g.y * 7 + 53) % 140);
      }
    }
    const out = pendingEvents;
    pendingEvents = 0;
    return out;
  }

  return {
    state,
    reset,
    step,
    clickAt,
    hotspotAt,
    selectItem,
    advanceDialogue,
    startGame,
    playAgain,
    lensAligned,
    bramLine,
    say,
    ACTIONS,
    SCREENS,
  };
}
