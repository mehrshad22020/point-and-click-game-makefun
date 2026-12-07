// The Lantern Keeper — screenshot staging for ?shot= mode.
// Each stage freezes the world at elapsed = 6 so the ambient motion
// (clouds, gulls, rain) is identical on every run.

export function stageShot(name, world) {
  const s = world.state;
  s.elapsed = 6;
  s.clicks = 0;
  s.dialogue = [];
  s.inventory = [];
  s.selected = null;
  s.mara.walking = false;
  s.mara.pending = null;
  s.mara.bob = 0;

  if (name === 'start') {
    s.scene = 'cliff';
    s.screen = 'title';
    s.mara.x = 640;
    s.mara.y = 640;
    s.mara.targetX = 640;
    s.mara.targetY = 640;
    s.flags = { metBram: false, hasKey: false, hasOil: false, doorUnlocked: false, lampFilled: false, lensPos: 0, lampLit: false };
    return;
  }

  if (name === 'play') {
    s.scene = 'cliff';
    s.screen = 'play';
    s.flags = { metBram: true, hasKey: true, hasOil: true, doorUnlocked: false, lampFilled: false, lensPos: 0, lampLit: false };
    s.inventory = ['key', 'oil'];
    s.mara.x = 560;
    s.mara.y = 620;
    s.mara.targetX = 560;
    s.mara.targetY = 620;
    s.objective = 'Unlock the lighthouse door.';
    world.say('Bram', 'Key and oil — that is the whole of it. The Merryweather is out there in the dark. Light her up.');
    return;
  }

  if (name === 'lamp') {
    s.scene = 'lamp';
    s.screen = 'play';
    s.flags = { metBram: true, hasKey: true, hasOil: true, doorUnlocked: true, lampFilled: true, lensPos: 1, lampLit: false };
    s.inventory = ['key', 'oil'];
    s.mara.x = 500;
    s.mara.y = 600;
    s.mara.targetX = 500;
    s.mara.targetY = 600;
    s.objective = 'Turn the lens to the sea, then light her.';
    world.say('Mara', 'The lamp is full, and the lens points out to sea. Light her.');
    return;
  }

  if (name === 'end') {
    s.scene = 'lamp';
    s.screen = 'ending';
    s.flags = { metBram: true, hasKey: true, hasOil: true, doorUnlocked: true, lampFilled: true, lensPos: 1, lampLit: true };
    s.inventory = ['key', 'oil'];
    s.mara.x = 500;
    s.mara.y = 600;
    s.mara.targetX = 500;
    s.mara.targetY = 600;
    s.startedAt = 0;
    s.wonAt = 74;
    s.clicks = 11;
    return;
  }

  throw new Error(`unknown shot: ${name}`);
}
