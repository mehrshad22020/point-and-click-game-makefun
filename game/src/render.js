// The Lantern Keeper — drawing only. createRenderer(canvas) returns
// { draw, resize, view }. Everything is painted canvas 2D: no images,
// no libraries. The logical playfield is 1280x720; the canvas backing
// store stays that size and CSS scales it to the window.

import { FIELD, PALETTE, FONT, UI_FONT, HOTSPOTS, LENS_NAMES, LENS_TRUE, INVENTORY, DIALOGUE } from './config.js';

function fmtTime(seconds) {
  const s = Math.max(0, Math.round(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

function wrapText(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function pill(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  canvas.width = FIELD.w;
  canvas.height = FIELD.h;
  const view = { scale: 1, offsetX: 0, offsetY: 0 };

  function resize() {
    const rect = canvas.getBoundingClientRect();
    view.scale = rect.width / FIELD.w || 1;
    view.offsetX = 0;
    view.offsetY = 0;
    const w = window.innerWidth;
    const h = window.innerHeight;
    const s = Math.min(w / FIELD.w, h / FIELD.h);
    canvas.style.width = `${Math.floor(FIELD.w * s)}px`;
    canvas.style.height = `${Math.floor(FIELD.h * s)}px`;
  }

  // ------------------------------------------------------------ cliff scene

  function drawSky(state) {
    const g = ctx.createLinearGradient(0, 0, 0, 380);
    g.addColorStop(0, PALETTE.skyTop);
    g.addColorStop(0.55, PALETTE.skyMid);
    g.addColorStop(0.9, PALETTE.skyLow);
    g.addColorStop(1, PALETTE.horizon);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, FIELD.w, 380);

    // Twinkling stars, high in the dusk.
    for (const s of state.stars) {
      const a = 0.35 + 0.35 * Math.sin(state.elapsed * 1.5 + s.phase);
      ctx.globalAlpha = Math.max(0, a);
      ctx.fillStyle = '#fff6d8';
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Low sun over the sea, with a warm glow.
    const glow = ctx.createRadialGradient(330, 300, 10, 330, 300, 150);
    glow.addColorStop(0, 'rgba(255, 190, 90, 0.85)');
    glow.addColorStop(0.5, 'rgba(255, 150, 70, 0.25)');
    glow.addColorStop(1, 'rgba(255, 150, 70, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(150, 120, 360, 360);
    ctx.fillStyle = PALETTE.sunCore;
    ctx.beginPath();
    ctx.arc(330, 300, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.sunGlow;
    ctx.beginPath();
    ctx.arc(330, 300, 44, 0, Math.PI * 2);
    ctx.globalAlpha = 0.35;
    ctx.fill();
    ctx.globalAlpha = 1;

    // Soft drifting clouds.
    ctx.fillStyle = 'rgba(240, 200, 220, 0.20)';
    const cloudBase = [180, 620, 980, 1150];
    for (let i = 0; i < cloudBase.length; i++) {
      const cx = ((cloudBase[i] + state.elapsed * (6 + i * 2)) % 1400) - 60;
      const cy = 90 + i * 42;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 120, 20, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 60, cy + 8, 80, 16, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Gulls.
    ctx.strokeStyle = 'rgba(30, 18, 40, 0.8)';
    ctx.lineWidth = 2;
    for (const gull of state.gulls) {
      const flap = Math.sin(state.elapsed * 4 + gull.phase) * 4;
      ctx.beginPath();
      ctx.moveTo(gull.x - 10, gull.y);
      ctx.quadraticCurveTo(gull.x - 4, gull.y - 5 - flap, gull.x, gull.y);
      ctx.quadraticCurveTo(gull.x + 4, gull.y - 5 - flap, gull.x + 10, gull.y);
      ctx.stroke();
    }
  }

  function drawSea(state) {
    const g = ctx.createLinearGradient(0, 360, 0, 560);
    g.addColorStop(0, PALETTE.seaShallow);
    g.addColorStop(1, PALETTE.seaDeep);
    ctx.fillStyle = g;
    ctx.fillRect(0, 360, FIELD.w, 200);

    // Sun glitter: narrow dashes on the horizon line, kept x 290-370
    // so they never cross the cottage.
    ctx.fillStyle = 'rgba(255, 220, 150, 0.75)';
    for (let row = 0; row < 5; row++) {
      const y = 366 + row * 9;
      const spread = 8 + row * 14;
      const n = 6 - row;
      for (let i = 0; i < n; i++) {
        const x = 330 - spread / 2 + (i * spread) / Math.max(1, n - 1) + Math.sin(state.elapsed * 2 + row * 3 + i) * 3;
        ctx.globalAlpha = 0.25 + 0.45 * Math.abs(Math.sin(state.elapsed * 1.8 + row + i * 1.7));
        ctx.fillRect(x - 9, y, 18, 2.5);
      }
    }
    ctx.globalAlpha = 1;

    // Drifting wave crests.
    ctx.strokeStyle = 'rgba(160, 220, 210, 0.35)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 7; i++) {
      const y = 400 + i * 20;
      const off = (state.elapsed * (10 + i * 3)) % 160;
      ctx.beginPath();
      for (let x = -160 + off; x < FIELD.w + 160; x += 160) {
        ctx.moveTo(x, y);
        ctx.quadraticCurveTo(x + 40, y - 6, x + 80, y);
      }
      ctx.stroke();
    }
  }

  function drawCliffs(state) {
    // Far headland, right.
    ctx.fillStyle = '#33243f';
    ctx.beginPath();
    ctx.moveTo(1080, 380);
    ctx.quadraticCurveTo(1150, 300, 1280, 320);
    ctx.lineTo(1280, 400);
    ctx.lineTo(1080, 400);
    ctx.closePath();
    ctx.fill();

    // Near cliff and grass bank.
    ctx.fillStyle = PALETTE.cliffFace;
    ctx.beginPath();
    ctx.moveTo(0, 560);
    ctx.quadraticCurveTo(240, 500, 480, 540);
    ctx.quadraticCurveTo(760, 580, 1000, 540);
    ctx.quadraticCurveTo(1180, 515, 1280, 545);
    ctx.lineTo(1280, 720);
    ctx.lineTo(0, 720);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.cliffDark;
    ctx.beginPath();
    ctx.moveTo(0, 600);
    ctx.quadraticCurveTo(300, 560, 620, 600);
    ctx.quadraticCurveTo(950, 640, 1280, 590);
    ctx.lineTo(1280, 720);
    ctx.lineTo(0, 720);
    ctx.closePath();
    ctx.fill();

    // Grass tufts along the bank.
    ctx.strokeStyle = PALETTE.grass;
    ctx.lineWidth = 3;
    for (let x = 30; x < FIELD.w; x += 55) {
      const y = 545 + Math.sin(x * 0.05) * 12;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - 5, y - 12);
      ctx.moveTo(x + 6, y);
      ctx.lineTo(x + 9, y - 10);
      ctx.stroke();
    }

    // Winding path: from the bottom up to the lighthouse door, with a
    // branch to the cottage.
    ctx.strokeStyle = PALETTE.path;
    ctx.lineWidth = 26;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(640, 720);
    ctx.quadraticCurveTo(700, 680, 820, 665);
    ctx.quadraticCurveTo(920, 655, 985, 640);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(640, 700);
    ctx.quadraticCurveTo(430, 680, 280, 650);
    ctx.quadraticCurveTo(210, 640, 180, 628);
    ctx.stroke();
    ctx.lineCap = 'butt';
  }

  function drawCottage(state) {
    const x = 70;
    const y = 430;
    const w = 220;
    const h = 170;
    // Chimney smoke, rising with the clock.
    ctx.fillStyle = 'rgba(220, 210, 220, 0.35)';
    for (let i = 0; i < 4; i++) {
      const t = ((state.elapsed * 0.25 + i * 0.25) % 1);
      const sx = x + 175 + Math.sin(t * 5) * 8 + t * 26;
      const sy = y - 18 - t * 70;
      ctx.beginPath();
      ctx.arc(sx, sy, 7 + t * 9, 0, Math.PI * 2);
      ctx.fill();
    }
    // Walls and roof.
    ctx.fillStyle = PALETTE.stone;
    ctx.fillRect(x, y + 50, w, h - 50);
    ctx.fillStyle = PALETTE.stoneDark;
    for (let row = 0; row < 4; row++) {
      ctx.fillRect(x, y + 62 + row * 30, w, 2);
    }
    ctx.fillStyle = '#5a2e22';
    ctx.beginPath();
    ctx.moveTo(x - 12, y + 56);
    ctx.lineTo(x + w / 2, y - 6);
    ctx.lineTo(x + w + 12, y + 56);
    ctx.closePath();
    ctx.fill();
    // Chimney.
    ctx.fillStyle = PALETTE.stoneDark;
    ctx.fillRect(x + 168, y - 8, 26, 62);
    // Warm window with a spill of light.
    const wg = ctx.createRadialGradient(x + 70, y + 110, 4, x + 70, y + 110, 70);
    wg.addColorStop(0, 'rgba(255, 200, 90, 0.5)');
    wg.addColorStop(1, 'rgba(255, 200, 90, 0)');
    ctx.fillStyle = wg;
    ctx.fillRect(x, y + 40, 150, 140);
    ctx.fillStyle = '#ffd98a';
    ctx.fillRect(x + 42, y + 88, 56, 44);
    ctx.strokeStyle = '#4a3220';
    ctx.lineWidth = 4;
    ctx.strokeRect(x + 42, y + 88, 56, 44);
    ctx.beginPath();
    ctx.moveTo(x + 70, y + 88);
    ctx.lineTo(x + 70, y + 132);
    ctx.moveTo(x + 42, y + 110);
    ctx.lineTo(x + 98, y + 110);
    ctx.stroke();
    // Door.
    ctx.fillStyle = '#4a3220';
    ctx.fillRect(x + 150, y + 96, 44, 74);
    ctx.fillStyle = PALETTE.gold;
    ctx.beginPath();
    ctx.arc(x + 186, y + 134, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawLighthouse(state) {
    const lit = state.flags.lampLit;
    // Beam + glow when the lamp is lit: a sweeping cone out to sea.
    if (lit) {
      const angle = -0.35 + Math.sin(state.elapsed * 0.4) * 0.25;
      ctx.save();
      ctx.translate(1065, 268);
      ctx.rotate(angle);
      const bg = ctx.createLinearGradient(0, 0, -700, 0);
      bg.addColorStop(0, 'rgba(255, 230, 160, 0.55)');
      bg.addColorStop(1, 'rgba(255, 230, 160, 0)');
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.moveTo(0, -8);
      ctx.lineTo(-700, -120);
      ctx.lineTo(-700, 120);
      ctx.lineTo(0, 8);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      const halo = ctx.createRadialGradient(1065, 268, 10, 1065, 268, 180);
      halo.addColorStop(0, 'rgba(255, 220, 140, 0.6)');
      halo.addColorStop(1, 'rgba(255, 220, 140, 0)');
      ctx.fillStyle = halo;
      ctx.fillRect(885, 88, 360, 360);
    }
    // Tapered tower with red bands.
    ctx.fillStyle = '#e8ddc8';
    ctx.beginPath();
    ctx.moveTo(1015, 620);
    ctx.lineTo(1040, 300);
    ctx.lineTo(1090, 300);
    ctx.lineTo(1115, 620);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#a63a2e';
    ctx.beginPath();
    ctx.moveTo(1026, 520);
    ctx.lineTo(1032, 470);
    ctx.lineTo(1098, 470);
    ctx.lineTo(1104, 520);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(1036, 380);
    ctx.lineTo(1040, 330);
    ctx.lineTo(1090, 330);
    ctx.lineTo(1094, 380);
    ctx.closePath();
    ctx.fill();
    // Gallery and lamp room.
    ctx.fillStyle = '#2e2233';
    ctx.fillRect(1028, 288, 74, 14);
    ctx.fillStyle = lit ? '#ffe9a8' : '#1d1420';
    ctx.beginPath();
    ctx.moveTo(1042, 288);
    ctx.lineTo(1042, 252);
    ctx.lineTo(1088, 252);
    ctx.lineTo(1088, 288);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#2e2233';
    ctx.beginPath();
    ctx.moveTo(1036, 252);
    ctx.lineTo(1065, 232);
    ctx.lineTo(1094, 252);
    ctx.closePath();
    ctx.fill();
    if (lit) {
      ctx.fillStyle = 'rgba(255, 230, 160, 0.9)';
      ctx.beginPath();
      ctx.arc(1065, 270, 10, 0, Math.PI * 2);
      ctx.fill();
    }
    // Arched door.
    ctx.fillStyle = '#241a2e';
    ctx.beginPath();
    ctx.moveTo(1042, 620);
    ctx.lineTo(1042, 580);
    ctx.arc(1065, 580, 23, Math.PI, 0);
    ctx.lineTo(1088, 620);
    ctx.closePath();
    ctx.fill();
    if (state.flags.doorUnlocked) {
      ctx.fillStyle = '#ffd98a';
      ctx.beginPath();
      ctx.moveTo(1050, 620);
      ctx.lineTo(1050, 584);
      ctx.arc(1065, 584, 15, Math.PI, 0);
      ctx.lineTo(1080, 620);
      ctx.closePath();
      ctx.fill();
    }
  }

  function drawBoatAndBram(state) {
    // Beached rowboat.
    ctx.fillStyle = '#6b4a2f';
    ctx.beginPath();
    ctx.moveTo(250, 610);
    ctx.quadraticCurveTo(300, 640, 360, 612);
    ctx.lineTo(350, 596);
    ctx.quadraticCurveTo(300, 616, 260, 594);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#4a3220';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(285, 600);
    ctx.lineTo(285, 614);
    ctx.moveTo(320, 600);
    ctx.lineTo(320, 614);
    ctx.stroke();
    // Bram the fisherman, standing by the path.
    const bx = 430;
    const by = 520;
    ctx.fillStyle = '#2c3a4a';
    ctx.beginPath();
    ctx.moveTo(bx - 16, by + 52);
    ctx.lineTo(bx - 10, by - 6);
    ctx.lineTo(bx + 10, by - 6);
    ctx.lineTo(bx + 16, by + 52);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#d9a06a';
    ctx.beginPath();
    ctx.arc(bx, by - 16, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3a2b20';
    ctx.beginPath();
    ctx.arc(bx, by - 20, 12, Math.PI, 0);
    ctx.fill();
    ctx.fillRect(bx - 14, by - 22, 28, 5);
    // Fishing rod leaning on his shoulder.
    ctx.strokeStyle = '#7a5a34';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(bx + 14, by + 50);
    ctx.lineTo(bx + 42, by - 34);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(230, 230, 230, 0.6)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(bx + 42, by - 34);
    ctx.quadraticCurveTo(bx + 60, by + 10, bx + 52, by + 52);
    ctx.stroke();
  }

  function drawCrateAndPost(state) {
    // Tackle crate.
    const cx = 640;
    const cy = 592;
    ctx.fillStyle = '#7a5a34';
    ctx.fillRect(cx - 34, cy - 22, 68, 44);
    ctx.fillStyle = '#8d6a42';
    ctx.fillRect(cx - 34, cy - 22, 68, 10);
    ctx.strokeStyle = '#4a3220';
    ctx.lineWidth = 3;
    ctx.strokeRect(cx - 34, cy - 22, 68, 44);
    ctx.beginPath();
    ctx.moveTo(cx - 34, cy);
    ctx.lineTo(cx + 34, cy);
    ctx.moveTo(cx, cy - 22);
    ctx.lineTo(cx, cy + 22);
    ctx.stroke();
    if (!state.flags.hasKey) {
      // Brass glint: the key is still in there.
      ctx.fillStyle = PALETTE.gold;
      ctx.beginPath();
      ctx.arc(cx + 12, cy - 26, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    // Old lantern post.
    const px = 780;
    const py = 500;
    ctx.fillStyle = '#5d4630';
    ctx.fillRect(px - 5, py - 60, 10, 120);
    ctx.beginPath();
    ctx.moveTo(px - 5, py - 60);
    ctx.lineTo(px - 5, py - 78);
    ctx.lineTo(px + 34, py - 78);
    ctx.lineTo(px + 34, py - 70);
    ctx.lineTo(px + 3, py - 70);
    ctx.lineTo(px + 3, py - 60);
    ctx.closePath();
    ctx.fill();
    // Unlit lantern hanging from the arm.
    ctx.fillStyle = '#2e2233';
    ctx.beginPath();
    ctx.moveTo(px + 22, py - 70);
    ctx.lineTo(px + 46, py - 70);
    ctx.lineTo(px + 42, py - 40);
    ctx.lineTo(px + 26, py - 40);
    ctx.closePath();
    ctx.fill();
    if (!state.flags.hasOil) {
      drawOilCan(px - 8, py + 34, 0.7);
    }
  }

  // ------------------------------------------------------------ item icons

  // The oil can is brass with a long spout and a loop handle, so it never
  // reads as a padlock. Drawn centred on (x, y) at the given scale.
  function drawOilCan(x, y, s = 1) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.fillStyle = '#c9973f';
    ctx.beginPath();
    ctx.moveTo(-14, -8);
    ctx.lineTo(8, -8);
    ctx.lineTo(12, 12);
    ctx.lineTo(-14, 12);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#a67c2e';
    ctx.fillRect(-14, 8, 26, 4);
    // Long spout, pointing up-right.
    ctx.strokeStyle = '#c9973f';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(8, -2);
    ctx.lineTo(26, -16);
    ctx.stroke();
    ctx.fillStyle = '#8a6a24';
    ctx.beginPath();
    ctx.arc(27, -17, 3, 0, Math.PI * 2);
    ctx.fill();
    // Loop handle.
    ctx.strokeStyle = '#8a6a24';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(-16, 0, 8, Math.PI * 0.5, Math.PI * 1.5);
    ctx.stroke();
    // Cap.
    ctx.fillStyle = '#8a6a24';
    ctx.fillRect(-4, -14, 10, 6);
    ctx.restore();
  }

  function drawKey(x, y, s = 1) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.strokeStyle = PALETTE.gold;
    ctx.fillStyle = PALETTE.gold;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(-10, 0, 8, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-2, 0);
    ctx.lineTo(20, 0);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(14, 0);
    ctx.lineTo(14, 8);
    ctx.moveTo(20, 0);
    ctx.lineTo(20, 8);
    ctx.stroke();
    ctx.restore();
  }

  // ------------------------------------------------------------ Mara

  function drawMara(state) {
    const m = state.mara;
    const bobY = m.walking ? Math.abs(Math.sin(m.bob)) * -3 : 0;
    const x = m.x;
    const y = m.y + bobY;
    // Hand lantern glow, held out to the side she faces.
    const lx = x + m.facing * 20;
    const lg = ctx.createRadialGradient(lx, y - 8, 2, lx, y - 8, 34);
    lg.addColorStop(0, 'rgba(255, 210, 120, 0.55)');
    lg.addColorStop(1, 'rgba(255, 210, 120, 0)');
    ctx.fillStyle = lg;
    ctx.fillRect(lx - 34, y - 42, 68, 68);
    // Red cloak.
    ctx.fillStyle = '#a63a2e';
    ctx.beginPath();
    ctx.moveTo(x - 15, y + 26);
    ctx.lineTo(x - 9, y - 22);
    ctx.quadraticCurveTo(x, y - 30, x + 9, y - 22);
    ctx.lineTo(x + 15, y + 26);
    ctx.closePath();
    ctx.fill();
    // Hood + hair.
    ctx.fillStyle = '#8e2f26';
    ctx.beginPath();
    ctx.arc(x, y - 30, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3a2418';
    ctx.beginPath();
    ctx.arc(x, y - 32, 8, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#e8b98a';
    ctx.beginPath();
    ctx.arc(x + m.facing * 3, y - 28, 6, 0, Math.PI * 2);
    ctx.fill();
    // Stepping boots.
    ctx.fillStyle = '#2e2233';
    const step = m.walking ? Math.sin(m.bob) * 6 : 0;
    ctx.fillRect(x - 9 + step, y + 24, 7, 6);
    ctx.fillRect(x + 2 - step, y + 24, 7, 6);
    // Hand lantern.
    ctx.strokeStyle = '#2e2233';
    ctx.lineWidth = 2;
    ctx.strokeRect(lx - 5, y - 14, 10, 12);
    ctx.fillStyle = '#ffd98a';
    ctx.fillRect(lx - 3, y - 12, 6, 8);
  }

  // ------------------------------------------------------------ lamp room

  function drawLampRoom(state) {
    // Stone-block walls.
    ctx.fillStyle = '#6a5f52';
    ctx.fillRect(0, 0, FIELD.w, FIELD.h);
    ctx.strokeStyle = 'rgba(40, 32, 26, 0.35)';
    ctx.lineWidth = 2;
    for (let row = 0; row < 9; row++) {
      const y = row * 80 + 10;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(FIELD.w, y);
      ctx.stroke();
      for (let col = 0; col < 8; col++) {
        const x = col * 170 + (row % 2) * 85;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, y + 80);
        ctx.stroke();
      }
    }
    // Floor.
    ctx.fillStyle = '#4a4038';
    ctx.fillRect(0, 560, FIELD.w, 160);
    ctx.strokeStyle = 'rgba(30, 24, 20, 0.4)';
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.moveTo(0, 600 + i * 22);
      ctx.lineTo(FIELD.w, 600 + i * 22);
      ctx.stroke();
    }

    // Arched storm window: rain on the glass, the sea beyond.
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(90, 410);
    ctx.lineTo(90, 220);
    ctx.arc(230, 220, 140, Math.PI, 0);
    ctx.lineTo(370, 410);
    ctx.closePath();
    ctx.clip();
    const wg = ctx.createLinearGradient(0, 130, 0, 410);
    wg.addColorStop(0, '#1d2f45');
    wg.addColorStop(1, '#0d3a44');
    ctx.fillStyle = wg;
    ctx.fillRect(90, 130, 280, 280);
    // Wave arcs outside.
    ctx.strokeStyle = 'rgba(160, 220, 210, 0.5)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 4; i++) {
      const y = 330 + i * 22;
      const off = (state.elapsed * (12 + i * 4)) % 120;
      ctx.beginPath();
      for (let x = 40 + off; x < 420; x += 120) {
        ctx.moveTo(x, y);
        ctx.quadraticCurveTo(x + 30, y - 8, x + 60, y);
      }
      ctx.stroke();
    }
    // Rain streaks.
    ctx.strokeStyle = PALETTE.rain;
    ctx.lineWidth = 2;
    for (let i = 0; i < 26; i++) {
      const rx = 100 + ((i * 53 + state.elapsed * 260) % 260);
      const ry = 140 + ((i * 97 + state.elapsed * 420) % 260);
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 6, ry + 22);
      ctx.stroke();
    }
    ctx.restore();
    ctx.strokeStyle = '#2e2620';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(90, 410);
    ctx.lineTo(90, 220);
    ctx.arc(230, 220, 140, Math.PI, 0);
    ctx.lineTo(370, 410);
    ctx.closePath();
    ctx.stroke();
    ctx.strokeStyle = '#2e2620';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(230, 130);
    ctx.lineTo(230, 410);
    ctx.moveTo(90, 270);
    ctx.lineTo(370, 270);
    ctx.stroke();

    // Doorway arch with steps, bottom-left: the way back down.
    ctx.fillStyle = '#241c18';
    ctx.beginPath();
    ctx.moveTo(90, 690);
    ctx.lineTo(90, 620);
    ctx.arc(180, 620, 90, Math.PI, 0);
    ctx.lineTo(270, 690);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#3a3028';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(90, 690);
    ctx.lineTo(90, 620);
    ctx.arc(180, 620, 90, Math.PI, 0);
    ctx.lineTo(270, 690);
    ctx.stroke();
    ctx.fillStyle = '#5d564c';
    ctx.fillRect(120, 668, 120, 10);
    ctx.fillRect(132, 680, 96, 10);

    drawGreatLamp(state);
    drawCrank(state);
  }

  function drawGreatLamp(state) {
    const cx = 640;
    const cy = 380;
    const f = state.flags;
    if (f.lampLit) {
      const glow = ctx.createRadialGradient(cx, cy, 20, cx, cy, 260);
      glow.addColorStop(0, 'rgba(255, 220, 140, 0.55)');
      glow.addColorStop(1, 'rgba(255, 220, 140, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(cx - 260, cy - 260, 520, 520);
    }
    // Brass pedestal.
    ctx.fillStyle = '#8a6a24';
    ctx.fillRect(cx - 70, 520, 140, 18);
    ctx.fillRect(cx - 46, 470, 92, 52);
    ctx.fillStyle = '#c9973f';
    ctx.fillRect(cx - 56, 458, 112, 14);
    // Glass chamber, round top.
    ctx.fillStyle = 'rgba(200, 225, 235, 0.28)';
    ctx.beginPath();
    ctx.moveTo(cx - 78, 458);
    ctx.lineTo(cx - 78, 380);
    ctx.arc(cx, 380, 78, Math.PI, 0);
    ctx.lineTo(cx + 78, 458);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#c9973f';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx - 78, 458);
    ctx.lineTo(cx - 78, 380);
    ctx.arc(cx, 380, 78, Math.PI, 0);
    ctx.lineTo(cx + 78, 458);
    ctx.closePath();
    ctx.stroke();
    // Amber oil pool when filled.
    if (f.lampFilled) {
      ctx.fillStyle = 'rgba(214, 148, 40, 0.85)';
      ctx.beginPath();
      ctx.ellipse(cx, 448, 66, 12, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Flame when lit.
    if (f.lampLit) {
      const flick = Math.sin(state.elapsed * 9) * 4;
      ctx.fillStyle = '#ffdf6b';
      ctx.beginPath();
      ctx.moveTo(cx, 392 + flick);
      ctx.quadraticCurveTo(cx - 16, 420, cx, 448);
      ctx.quadraticCurveTo(cx + 16, 420, cx, 392 + flick);
      ctx.fill();
      ctx.fillStyle = '#ff9a3c';
      ctx.beginPath();
      ctx.moveTo(cx, 408);
      ctx.quadraticCurveTo(cx - 8, 428, cx, 448);
      ctx.quadraticCurveTo(cx + 8, 428, cx, 408);
      ctx.fill();
    }
    // Lens disc on the chamber face: narrows and slides with the lens.
    const slide = (f.lensPos - 1) * 30;
    const lensW = f.lensPos === LENS_TRUE ? 46 : 26;
    ctx.fillStyle = 'rgba(150, 200, 230, 0.65)';
    ctx.beginPath();
    ctx.ellipse(cx + slide, 396, lensW, 40, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#8a6a24';
    ctx.lineWidth = 3;
    ctx.stroke();
    // Highlight streak.
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(cx - 58, 330);
    ctx.quadraticCurveTo(cx - 66, 380, cx - 58, 440);
    ctx.stroke();
    // Brass ribs.
    ctx.strokeStyle = '#8a6a24';
    ctx.lineWidth = 3;
    for (const dx of [-40, 0, 40]) {
      ctx.beginPath();
      ctx.moveTo(cx + dx, 306);
      ctx.lineTo(cx + dx, 458);
      ctx.stroke();
    }
    // Domed cap with finial.
    ctx.fillStyle = '#8a6a24';
    ctx.beginPath();
    ctx.moveTo(cx - 78, 310);
    ctx.quadraticCurveTo(cx, 246, cx + 78, 310);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.gold;
    ctx.beginPath();
    ctx.arc(cx, 320, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(cx - 2, 306, 4, 10);
    ctx.beginPath();
    ctx.arc(cx, 304, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawCrank(state) {
    const cx = 1010;
    const cy = 430;
    // Wheel with spokes.
    ctx.strokeStyle = '#8a6a24';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(cx, cy, 46, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 5;
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + state.flags.lensPos * 0.5;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(a) * 46, cy + Math.sin(a) * 46);
      ctx.stroke();
    }
    ctx.fillStyle = '#c9973f';
    ctx.beginPath();
    ctx.arc(cx, cy, 12, 0, Math.PI * 2);
    ctx.fill();
    // Plaque naming where the lens points.
    ctx.fillStyle = '#e8ddc8';
    ctx.fillRect(cx - 110, cy + 66, 220, 60);
    ctx.strokeStyle = '#4a3220';
    ctx.lineWidth = 3;
    ctx.strokeRect(cx - 110, cy + 66, 220, 60);
    ctx.fillStyle = '#241a2e';
    ctx.font = `bold 17px ${UI_FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`Lens: ${LENS_NAMES[state.flags.lensPos]}`, cx, cy + 86);
    if (state.flags.lensPos === 1) {
      ctx.fillStyle = '#2e6b34';
      ctx.font = `bold 14px ${UI_FONT}`;
      ctx.fillText('— TRUE —', cx, cy + 110);
    }
  }

  // ------------------------------------------------------------ overlays

  function drawHotspotHints(state, hover, focusSpot) {
    if (state.screen !== 'play') return;
    const pulse = 0.22 + 0.13 * Math.sin(state.elapsed * 3);
    for (const h of HOTSPOTS[state.scene]) {
      const isHot = hover === h || focusSpot === h;
      ctx.save();
      if (isHot) {
        ctx.strokeStyle = PALETTE.gold;
        ctx.lineWidth = 3;
        ctx.globalAlpha = 1;
      } else {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.globalAlpha = pulse;
      }
      if (h.kind === 'circle') {
        ctx.beginPath();
        ctx.arc(h.x, h.y, h.r + (isHot ? 4 : 0), 0, Math.PI * 2);
        ctx.stroke();
      } else {
        pill(ctx, h.x - 4, h.y - 4, h.w + 8, h.h + 8, 12);
        ctx.stroke();
      }
      ctx.restore();
      if (isHot) {
        ctx.font = `bold 16px ${UI_FONT}`;
        const tw = ctx.measureText(h.label).width;
        const lx = Math.max(8, Math.min(FIELD.w - tw - 28, h.x - tw / 2 - 10));
        const ly = h.kind === 'circle' ? h.y - h.r - 40 : h.y - 34;
        ctx.fillStyle = 'rgba(20, 14, 28, 0.9)';
        pill(ctx, lx, ly, tw + 20, 28, 14);
        ctx.fill();
        ctx.strokeStyle = PALETTE.gold;
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.fillStyle = PALETTE.gold;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(h.label, lx + 10, ly + 15);
      }
    }
  }

  function drawObjective(state) {
    ctx.font = `bold 17px ${UI_FONT}`;
    const tw = ctx.measureText(state.objective).width;
    ctx.fillStyle = 'rgba(20, 14, 28, 0.85)';
    pill(ctx, 14, 14, tw + 44, 32, 16);
    ctx.fill();
    ctx.strokeStyle = PALETTE.goldDim;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = PALETTE.gold;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('✦ ' + state.objective, 28, 31);
  }

  function drawDialogue(state) {
    if (state.dialogue.length === 0) return;
    const line = state.dialogue[0];
    const { x, y, w, h } = DIALOGUE;
    ctx.fillStyle = PALETTE.panel;
    pill(ctx, x, y, w, h, 14);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = PALETTE.gold;
    ctx.font = `bold 19px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(line.speaker, x + 24, y + 14);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `20px ${FONT}`;
    const lines = wrapText(ctx, line.text, w - 48);
    lines.slice(0, 3).forEach((ln, i) => {
      ctx.fillText(ln, x + 24, y + 46 + i * 26);
    });
    ctx.fillStyle = PALETTE.textDim;
    ctx.font = `italic 14px ${UI_FONT}`;
    ctx.textAlign = 'right';
    ctx.fillText('click to continue ▸', x + w - 18, y + h - 22);
  }

  function drawInventory(state) {
    const { stripY, stripH, slotX0, slotDX, slotW, slotH } = INVENTORY;
    ctx.fillStyle = '#3a2a18';
    ctx.fillRect(0, stripY, FIELD.w, stripH);
    ctx.fillStyle = PALETTE.woodLight;
    ctx.fillRect(0, stripY, FIELD.w, 4);
    ctx.fillStyle = PALETTE.textDim;
    ctx.font = `bold 15px ${UI_FONT}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('PACK', 24, stripY + stripH / 2);
    for (let i = 0; i < 2; i++) {
      const sx = slotX0 + i * slotDX;
      const sy = stripY + 8;
      ctx.fillStyle = '#241a12';
      ctx.fillRect(sx, sy, slotW, slotH);
      ctx.strokeStyle = state.selected && state.inventory[i] === state.selected ? PALETTE.gold : '#6b4a2f';
      ctx.lineWidth = state.selected && state.inventory[i] === state.selected ? 3 : 2;
      ctx.strokeRect(sx, sy, slotW, slotH);
      const item = state.inventory[i];
      if (item === 'key') drawKey(sx + slotW / 2, sy + slotH / 2, 0.9);
      if (item === 'oil') drawOilCan(sx + slotW / 2, sy + slotH / 2, 0.9);
    }
    if (state.selected) {
      const name = state.selected === 'key' ? 'Brass key' : 'Oil can';
      ctx.fillStyle = PALETTE.gold;
      ctx.font = `bold 18px ${UI_FONT}`;
      ctx.textAlign = 'left';
      ctx.fillText(name, slotX0 + 2 * slotDX + 16, stripY + stripH / 2);
    }
  }

  function drawTitle(state, best) {
    ctx.fillStyle = 'rgba(16, 10, 24, 0.55)';
    ctx.fillRect(0, 0, FIELD.w, FIELD.h);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.gold;
    ctx.font = `bold 64px ${FONT}`;
    ctx.fillText('THE LANTERN KEEPER', FIELD.w / 2, 250);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `italic 26px ${FONT}`;
    ctx.fillText('Light the great lamp before the night storm,', FIELD.w / 2, 310);
    ctx.fillText('so the Merryweather can find her way home.', FIELD.w / 2, 344);
    ctx.fillStyle = PALETTE.textDim;
    ctx.font = `18px ${UI_FONT}`;
    ctx.fillText('Click a hotspot to walk there and use it · Tab to focus, Enter to use · 1 / 2 select pack items', FIELD.w / 2, 420);
    ctx.fillStyle = PALETTE.gold;
    ctx.font = `bold 22px ${UI_FONT}`;
    const blink = 0.75 + 0.25 * Math.sin(state.elapsed * 3);
    ctx.globalAlpha = blink;
    ctx.fillText('Click or press Enter to begin', FIELD.w / 2, 480);
    ctx.globalAlpha = 1;
    if (best != null) {
      ctx.fillStyle = PALETTE.textDim;
      ctx.font = `17px ${UI_FONT}`;
      ctx.fillText(`Best time: ${fmtTime(best)}`, FIELD.w / 2, 520);
    }
  }

  function drawEnding(state, best) {
    ctx.fillStyle = 'rgba(16, 10, 24, 0.45)';
    ctx.fillRect(0, 0, FIELD.w, FIELD.h);
    ctx.fillStyle = PALETTE.panel;
    pill(ctx, 290, 180, 700, 300, 18);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.gold;
    ctx.font = `bold 52px ${FONT}`;
    ctx.fillText('THE LIGHT IS LIT', FIELD.w / 2, 260);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `italic 22px ${FONT}`;
    ctx.fillText('The beam cuts the dark, and far out on the black water', FIELD.w / 2, 318);
    ctx.fillText('the Merryweather turns for home.', FIELD.w / 2, 348);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `20px ${UI_FONT}`;
    const secs = state.wonAt - state.startedAt;
    ctx.fillText(`Lit in ${fmtTime(secs)} · ${state.clicks} clicks`, FIELD.w / 2, 398);
    if (best != null && secs <= best + 0.001) {
      ctx.fillStyle = PALETTE.gold;
      ctx.fillText('A new best time!', FIELD.w / 2, 428);
    }
    ctx.fillStyle = PALETTE.gold;
    ctx.font = `bold 19px ${UI_FONT}`;
    const blink = 0.75 + 0.25 * Math.sin(state.elapsed * 3);
    ctx.globalAlpha = blink;
    ctx.fillText('Click or press Enter to play again', FIELD.w / 2, 462);
    ctx.globalAlpha = 1;
  }

  // ------------------------------------------------------------ frame

  function draw(state, screen, hover, focusSpot, best) {
    resize();
    ctx.clearRect(0, 0, FIELD.w, FIELD.h);
    if (state.scene === 'cliff') {
      drawSky(state);
      drawSea(state);
      drawCliffs(state);
      drawCottage(state);
      drawLighthouse(state);
      drawBoatAndBram(state);
      drawCrateAndPost(state);
    } else {
      drawLampRoom(state);
    }
    drawMara(state);
    if (screen === 'play') {
      drawHotspotHints(state, hover, focusSpot);
      drawObjective(state);
      drawDialogue(state);
      drawInventory(state);
    }
    if (screen === 'title') drawTitle(state, best);
    if (screen === 'ending') drawEnding(state, best);
    // Pointer cursor over hotspots (play screen only).
    canvas.style.cursor = screen === 'play' && hover ? 'pointer' : 'default';
  }

  window.addEventListener('resize', resize);
  resize();

  return { draw, resize, view };
}
