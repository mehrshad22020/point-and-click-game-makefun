// The Lantern Keeper — pointer + keyboard input.
// Clicks become logical playfield coords through the renderer's view.
// Tab / Shift+Tab cycles hotspots, Enter / Space uses the focused one,
// 1 / 2 select inventory, Esc deselects (or closes dialogue).

import { HOTSPOTS } from './config.js';

export function createInput(canvas, world, renderer) {
  const state = world.state;
  let hover = null;
  let focusIndex = -1;

  function toLogical(event) {
    const rect = canvas.getBoundingClientRect();
    const view = renderer.view;
    return {
      x: (event.clientX - rect.left - view.offsetX) / view.scale,
      y: (event.clientY - rect.top - view.offsetY) / view.scale,
    };
  }

  function currentHotspots() {
    return HOTSPOTS[state.scene];
  }

  function focusSpot() {
    if (focusIndex < 0) return null;
    return currentHotspots()[focusIndex] ?? null;
  }

  function cycleFocus(back) {
    const list = currentHotspots();
    if (list.length === 0) return;
    if (back) focusIndex = focusIndex <= 0 ? list.length - 1 : focusIndex - 1;
    else focusIndex = (focusIndex + 1) % list.length;
  }

  function confirm() {
    if (state.screen === 'title') {
      world.startGame();
      return;
    }
    if (state.screen === 'ending') {
      world.playAgain();
      return;
    }
    if (state.dialogue.length > 0) {
      world.advanceDialogue();
      return;
    }
    const spot = focusSpot();
    if (spot) {
      // A click on the hotspot's own centre: walk there and use it on arrival.
      world.clickAt(spot.x, spot.y);
    }
  }

  canvas.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    const { x, y } = toLogical(event);
    if (state.screen === 'title') {
      world.startGame();
      return;
    }
    if (state.screen === 'ending') {
      world.playAgain();
      return;
    }
    world.clickAt(x, y);
  });

  canvas.addEventListener('pointermove', (event) => {
    const { x, y } = toLogical(event);
    if (state.screen !== 'play' || state.dialogue.length > 0) {
      hover = null;
      return;
    }
    hover = world.hotspotAt(x, y);
  });

  canvas.addEventListener('pointerleave', () => {
    hover = null;
  });

  window.addEventListener('keydown', (event) => {
    if (event.key === 'Tab') {
      event.preventDefault();
      if (state.screen === 'play') cycleFocus(event.shiftKey);
      return;
    }
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      confirm();
      return;
    }
    if (event.key === '1' || event.key === '2') {
      if (state.screen === 'play') world.selectItem(Number(event.key) - 1);
      return;
    }
    if (event.key === 'Escape') {
      if (state.dialogue.length > 0) world.advanceDialogue();
      else if (state.selected) state.selected = null;
      return;
    }
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      if (state.screen === 'play') cycleFocus(event.key === 'ArrowLeft');
    }
  });

  return {
    get hover() {
      return hover;
    },
    get focusSpot() {
      return focusSpot();
    },
    resetFocus() {
      focusIndex = -1;
    },
  };
}
