// The Lantern Keeper — all tuning numbers live here.
// Logical playfield 1280x720; the renderer scales it to the window.

export const FIELD = { w: 1280, h: 720 };
export const STEP = 1 / 60;
export const WALK_SPEED = 380;
export const BEST_KEY = 'lantern-keeper.best-seconds';

export const PALETTE = {
  skyTop: '#2b1749',
  skyMid: '#6b3a6e',
  skyLow: '#e8905a',
  horizon: '#f7c489',
  seaDeep: '#0d3a44',
  seaShallow: '#1d6a6e',
  sunCore: '#ffe9a8',
  sunGlow: '#ffb347',
  cliffDark: '#241a2e',
  cliffFace: '#3a2b45',
  grass: '#4d5e3a',
  path: '#c9a06a',
  stone: '#8d8578',
  stoneDark: '#5d564c',
  wood: '#4a3220',
  woodLight: '#6b4a2f',
  gold: '#f2c14e',
  goldDim: '#b98f2e',
  ink: '#1c1420',
  panel: 'rgba(20, 14, 28, 0.88)',
  panelEdge: '#f2c14e',
  text: '#f5ead2',
  textDim: '#cbb98f',
  lampGlow: '#ffd98a',
  rain: 'rgba(180, 210, 235, 0.55)',
};

export const FONT = '"Georgia", "Times New Roman", serif';
export const UI_FONT = '"Trebuchet MS", "Segoe UI", sans-serif';

export const LENS_NAMES = ['the cliff', 'the sea', 'the clouds'];
export const LENS_TRUE = 1;

// Hotspots. Circle: {x, y, r}; rect: {x, y, w, h}. walkTo is where Mara
// stands to use it. Tab order is array order.
export const HOTSPOTS = {
  cliff: [
    { id: 'bram', kind: 'circle', x: 430, y: 520, r: 62, walkTo: [520, 600], label: 'Bram the fisherman' },
    { id: 'crate', kind: 'circle', x: 640, y: 592, r: 48, walkTo: [640, 652], label: 'Tackle crate' },
    { id: 'post', kind: 'circle', x: 780, y: 500, r: 52, walkTo: [780, 562], label: 'Old lantern post' },
    { id: 'cottage', kind: 'rect', x: 70, y: 430, w: 220, h: 170, walkTo: [180, 622], label: 'Your cottage' },
    { id: 'door', kind: 'circle', x: 1065, y: 585, r: 60, walkTo: [990, 630], label: 'Lighthouse door' },
  ],
  lamp: [
    { id: 'lamp', kind: 'circle', x: 640, y: 380, r: 110, walkTo: [640, 560], label: 'The great lamp' },
    { id: 'crank', kind: 'circle', x: 1010, y: 430, r: 58, walkTo: [920, 560], label: 'Lens crank' },
    { id: 'window', kind: 'rect', x: 90, y: 130, w: 280, h: 280, walkTo: [250, 470], label: 'Storm window' },
    { id: 'stairs', kind: 'rect', x: 90, y: 560, w: 180, h: 130, walkTo: [180, 600], label: 'Stairs down' },
  ],
};

export const INVENTORY = {
  stripY: 648,
  stripH: 64,
  slotX0: 470,
  slotDX: 74,
  slotW: 64,
  slotH: 48,
};

export const DIALOGUE = { x: 180, y: 52, w: 920, h: 134 };
