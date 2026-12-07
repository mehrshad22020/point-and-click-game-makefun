// The Lantern Keeper — boot + game loop.
// Fixed 1/60 steps with a 0.25s catch-up cap. ?seed=N fixes the ambient
// pattern; ?shot=start|play|lamp|end stages a screenshot and sets
// window.__shotReady after two paints. window.__game exposes the world
// for scripted tests.

import { STEP, BEST_KEY } from './config.js';
import { mulberry32 } from './random.js';
import { createWorld, EVENT_PICKUP, EVENT_USE, EVENT_TRAVEL, EVENT_WIN } from './world.js';
import { createRenderer } from './render.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') ?? 7) || 7;
const shot = params.get('shot');

const world = createWorld(mulberry32(seed));
const canvas = document.getElementById('game');
const renderer = createRenderer(canvas);
const input = createInput(canvas, world, renderer);
const audio = createAudio();

window.__game = world;

function readBest() {
  try {
    const raw = window.localStorage.getItem(BEST_KEY);
    const n = raw === null ? null : Number(raw);
    return Number.isFinite(n) ? n : null;
  } catch {
    return null;
  }
}

function saveBest(seconds) {
  try {
    const prev = readBest();
    if (prev === null || seconds < prev) {
      window.localStorage.setItem(BEST_KEY, String(seconds));
    }
  } catch {
    // Best time is a nicety; the game never depends on storage.
  }
}

function handleEvents(events) {
  if (events & EVENT_PICKUP) audio.pickup();
  if (events & EVENT_USE) audio.use();
  if (events & EVENT_TRAVEL) audio.use();
  if (events & EVENT_WIN) {
    audio.win();
    const seconds = world.state.wonAt - world.state.startedAt;
    saveBest(seconds);
  }
}

function frame(state) {
  renderer.draw(world.state, world.state.screen, input.hover, input.focusSpot, readBest());
}

if (shot) {
  // Screenshot mode: no loop, no sound, two paints, then signal ready.
  stageShot(shot, world);
  frame(world.state);
  frame(world.state);
  window.__shotReady = true;
} else {
  let last = performance.now();
  let acc = 0;
  function tick(now) {
    const dt = Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    acc += dt;
    while (acc >= STEP) {
      const events = world.step(STEP);
      handleEvents(events);
      acc -= STEP;
    }
    frame(world.state);
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}
