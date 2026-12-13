// Canvas rendering: the ash mountain backdrop, procedural enemy sprites,
// sigil cards, HUD and the combat stage. Screens live in screens.js.
// Logical stage is 1280x720; main.js scales it to the window.

import { cardDef, RARITY_COLORS, TYPE_COLORS } from './cards.js';
import { intentOf } from './combat.js';
import { RELICS } from './items.js';

export const W = 1280;
export const H = 720;

export const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';
export const DISPLAY = 'Georgia, "Times New Roman", serif';

export function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function text(ctx, str, x, y, { size = 16, color = '#e8ded2', align = 'left', font = FONT, weight = '' } = {}) {
  ctx.font = `${weight} ${size}px ${font}`.trim();
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

export function wrapText(ctx, str, x, y, maxWidth, lineHeight, opts = {}) {
  const words = str.split(' ');
  const lines = [];
  let line = '';
  ctx.font = `${opts.weight || ''} ${opts.size || 14}px ${opts.font || FONT}`.trim();
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else line = trial;
  }
  if (line) lines.push(line);
  lines.forEach((l, i) => text(ctx, l, x, y + i * lineHeight, opts));
  return lines.length;
}

// Register a clickable region for this frame and paint it as a button.
export function button(ctx, ui, x, y, w, h, label, action, { sub = '', primary = false, disabled = false, size = 18 } = {}) {
  const hover = !disabled && ui.mouse.x >= x && ui.mouse.x <= x + w && ui.mouse.y >= y && ui.mouse.y <= y + h;
  if (!disabled) ui.buttons.push({ x, y, w, h, action });
  ctx.save();
  rr(ctx, x, y, w, h, 10);
  ctx.fillStyle = disabled ? 'rgba(60,52,48,0.85)' : primary ? (hover ? '#c6502f' : '#a83e24') : (hover ? 'rgba(90,70,58,0.95)' : 'rgba(52,42,40,0.92)');
  ctx.fill();
  ctx.strokeStyle = hover && !disabled ? '#ffd94d' : 'rgba(232,222,210,0.35)';
  ctx.lineWidth = hover && !disabled ? 2 : 1;
  ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2 - (sub ? 11 : 0), {
    size, align: 'center', weight: 'bold', color: disabled ? '#8a7f74' : '#f5ead9',
  });
  if (sub) text(ctx, sub, x + w / 2, y + h / 2 + 15, { size: 13, align: 'center', color: '#cbb9a3' });
  ctx.restore();
  return hover;
}

// ---- backdrop ------------------------------------------------------------
// Layered ridges, a lava seam, drifting ash motes and a vignette. `heat`
// (0..1) reddens the sky as the player climbs toward the Cinderheart.
export function drawBackdrop(ctx, ui, heat = 0.3) {
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, heat > 0.7 ? '#2a1214' : '#1c1418');
  sky.addColorStop(0.55, heat > 0.7 ? '#4a1d18' : '#33202a');
  sky.addColorStop(1, '#171013');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  // Ember moon
  const moon = ctx.createRadialGradient(1080, 110, 8, 1080, 110, 130);
  moon.addColorStop(0, 'rgba(255,190,110,0.95)');
  moon.addColorStop(0.25, 'rgba(240,130,70,0.55)');
  moon.addColorStop(1, 'rgba(240,130,70,0)');
  ctx.fillStyle = moon;
  ctx.beginPath(); ctx.arc(1080, 110, 130, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f7c98a';
  ctx.beginPath(); ctx.arc(1080, 110, 34, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(160,90,50,0.5)';
  ctx.beginPath(); ctx.arc(1068, 100, 7, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(1092, 122, 5, 0, Math.PI * 2); ctx.fill();

  const ridge = (baseY, amp, color, seedOff) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, H);
    for (let x = 0; x <= W; x += 32) {
      const y = baseY - Math.abs(Math.sin((x + seedOff) * 0.004)) * amp - Math.sin((x + seedOff) * 0.017) * amp * 0.25;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(W, H);
    ctx.closePath();
    ctx.fill();
  };
  ridge(430, 150, '#2b1d24', 300);
  ridge(520, 120, '#22161d', 900);
  // Lava seam glowing through the near ridge
  ctx.strokeStyle = `rgba(255,${110 + Math.floor(heat * 60)},50,${0.35 + heat * 0.4})`;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  for (let x = 0; x <= W; x += 32) {
    const y = 520 - Math.abs(Math.sin((x + 900) * 0.004)) * 120 - Math.sin((x + 900) * 0.017) * 30 + 26;
    if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ridge(640, 70, '#180f13', 1500);

  // Drifting ash
  ctx.fillStyle = 'rgba(232,222,210,0.5)';
  for (const mote of ui.motes) {
    const x = (mote.x + ui.time * mote.drift) % (W + 20);
    const y = (mote.y + ui.time * mote.fall) % (H + 20);
    ctx.globalAlpha = mote.a;
    ctx.beginPath();
    ctx.arc(x - 10, y - 10, mote.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  const vig = ctx.createRadialGradient(W / 2, H / 2, H * 0.45, W / 2, H / 2, H * 0.95);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(0,0,0,0.55)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, W, H);
}

// ---- cards ---------------------------------------------------------------
// A sigil card: cost orb, name banner in the type colour, a rune window,
// rules text, rarity gem. `dim` greys out unplayable cards.
export function drawCard(ctx, entry, x, y, w, h, { hover = false, selected = false, dim = false, angle = 0 } = {}) {
  const def = cardDef(entry);
  ctx.save();
  ctx.translate(x + w / 2, y + h / 2);
  ctx.rotate(angle);
  ctx.translate(-w / 2, -h / 2);
  if (hover || selected) {
    ctx.shadowColor = selected ? '#ffd94d' : 'rgba(255,170,80,0.8)';
    ctx.shadowBlur = 22;
  }
  rr(ctx, 0, 0, w, h, 12);
  const body = ctx.createLinearGradient(0, 0, 0, h);
  body.addColorStop(0, '#3a2c28');
  body.addColorStop(1, '#241a18');
  ctx.fillStyle = body;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = selected ? '#ffd94d' : RARITY_COLORS[def.rarity];
  ctx.lineWidth = selected ? 3 : 2;
  ctx.stroke();

  // Name banner
  rr(ctx, 5, 5, w - 10, 30, 8);
  ctx.fillStyle = TYPE_COLORS[def.type];
  ctx.fill();
  text(ctx, def.name, w / 2 + 6, 21, { size: Math.min(16, w * 0.098), align: 'center', weight: 'bold', color: '#fff6e8' });

  // Cost orb
  ctx.beginPath();
  ctx.arc(17, 20, 15, 0, Math.PI * 2);
  const orb = ctx.createRadialGradient(12, 14, 2, 17, 20, 16);
  orb.addColorStop(0, '#ffe9a8');
  orb.addColorStop(1, '#d98a2b');
  ctx.fillStyle = orb;
  ctx.fill();
  ctx.strokeStyle = '#7a4a12';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  text(ctx, String(def.cost), 17, 21, { size: 18, align: 'center', weight: 'bold', color: '#3a2408' });

  // Rune window: concentric sigil rings + a glyph per type
  const rw = w - 20, rh = h * 0.34;
  rr(ctx, 10, 42, rw, rh, 8);
  const win = ctx.createLinearGradient(0, 42, 0, 42 + rh);
  win.addColorStop(0, '#191114');
  win.addColorStop(1, '#2e1a16');
  ctx.fillStyle = win;
  ctx.fill();
  ctx.strokeStyle = 'rgba(232,222,210,0.25)';
  ctx.lineWidth = 1;
  ctx.stroke();
  const cx = w / 2, cy = 42 + rh / 2;
  ctx.strokeStyle = TYPE_COLORS[def.type];
  ctx.globalAlpha = 0.85;
  for (const r of [rh * 0.42, rh * 0.3]) {
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.globalAlpha = 1;
  const glyph = { attack: '⚔', skill: '🛡', power: '✦' }[def.type];
  text(ctx, glyph, cx, cy + 1, { size: rh * 0.52, align: 'center' });
  // Rune ticks around the ring, seeded by the card name
  let seed = 0;
  for (const ch of def.id) seed = (seed * 31 + ch.charCodeAt(0)) % 997;
  ctx.fillStyle = RARITY_COLORS[def.rarity];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + (seed % 10) * 0.1;
    ctx.beginPath();
    ctx.arc(cx + Math.cos(a) * rh * 0.42, cy + Math.sin(a) * rh * 0.42, 2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Type line + rules text
  text(ctx, def.type.toUpperCase(), w / 2, 52 + rh, { size: 11, align: 'center', color: '#b8a893', weight: 'bold' });
  wrapText(ctx, def.text, w / 2, 72 + rh, w - 22, 16, { size: 13.5, align: 'center', color: '#f0e4d2' });

  // Rarity gem
  ctx.save();
  ctx.translate(w / 2, h - 12);
  ctx.rotate(Math.PI / 4);
  ctx.fillStyle = RARITY_COLORS[def.rarity];
  ctx.fillRect(-4.5, -4.5, 9, 9);
  ctx.restore();

  if (dim) {
    rr(ctx, 0, 0, w, h, 12);
    ctx.fillStyle = 'rgba(10,8,8,0.55)';
    ctx.fill();
  }
  ctx.restore();
}

// ---- HUD -----------------------------------------------------------------
export function drawHud(ctx, G, ui) {
  ctx.save();
  rr(ctx, 14, 12, 430, 46, 10);
  ctx.fillStyle = 'rgba(20,14,14,0.78)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(232,222,210,0.25)';
  ctx.stroke();
  const p = G.player;
  text(ctx, '♥', 38, 36, { size: 22, align: 'center', color: '#ff6b5e' });
  text(ctx, `${p.hp}/${p.maxHp}`, 58, 36, { size: 19, weight: 'bold' });
  // HP bar
  rr(ctx, 128, 29, 130, 14, 7);
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.fill();
  rr(ctx, 128, 29, Math.max(0, 130 * (p.hp / p.maxHp)), 14, 7);
  ctx.fillStyle = p.hp / p.maxHp > 0.3 ? '#c6502f' : '#ff3b30';
  ctx.fill();
  text(ctx, '◉', 282, 36, { size: 20, align: 'center', color: '#ffd94d' });
  text(ctx, String(p.gold), 300, 36, { size: 19, weight: 'bold', color: '#ffd94d' });
  text(ctx, `🂠 ${p.deck.length}`, 356, 36, { size: 17, color: '#cbb9a3' });
  // Relic icons with hover tooltips
  p.relics.forEach((id, i) => {
    const x = 462 + i * 40;
    rr(ctx, x, 14, 34, 34, 8);
    ctx.fillStyle = 'rgba(20,14,14,0.78)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(242,193,78,0.6)';
    ctx.stroke();
    text(ctx, RELICS[id].icon, x + 17, 32, { size: 18, align: 'center', color: '#f2c14e' });
    if (ui.mouse.x >= x && ui.mouse.x <= x + 34 && ui.mouse.y >= 14 && ui.mouse.y <= 48) {
      ui.tooltip = { title: RELICS[id].name, body: RELICS[id].text };
    }
  });
  // Floor + mute hint, top right
  const floorLabel = G.atNode === 'boss' ? 'The Cinderheart' : `Floor ${G.stats.floorsClimbed + 1} / 16`;
  text(ctx, floorLabel, W - 24, 30, { size: 17, align: 'right', color: '#cbb9a3', weight: 'bold' });
  text(ctx, ui.muted ? 'M — unmute' : 'M — mute', W - 24, 52, { size: 12, align: 'right', color: '#8a7f74' });
  ctx.restore();
}

export function drawTooltip(ctx, ui) {
  if (!ui.tooltip) return;
  const { title, body } = ui.tooltip;
  const w = 280;
  const x = Math.min(ui.mouse.x + 16, W - w - 12);
  const y = Math.min(ui.mouse.y + 18, H - 110);
  rr(ctx, x, y, w, 84, 10);
  ctx.fillStyle = 'rgba(18,12,12,0.95)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(242,193,78,0.7)';
  ctx.stroke();
  text(ctx, title, x + 14, y + 22, { size: 16, weight: 'bold', color: '#f2c14e' });
  wrapText(ctx, body, x + 14, y + 46, w - 28, 17, { size: 13.5, color: '#e8ded2' });
}

// ---- sprites -------------------------------------------------------------
// Procedural silhouettes, one painter per creature kind. (x, y) is the
// ground point; s is the height in pixels. `t` animates idle motion.
function eyes(ctx, x, y, gap, r, color) {
  ctx.fillStyle = color;
  ctx.shadowColor = color;
  ctx.shadowBlur = 8;
  ctx.beginPath(); ctx.arc(x - gap, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(x + gap, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.shadowBlur = 0;
}

export function drawCreature(ctx, kind, x, y, s, tint, eye, t, flash = 0) {
  const bob = Math.sin(t * 2.2 + x * 0.01) * s * 0.015;
  ctx.save();
  ctx.translate(x, y + bob);
  // Ground shadow
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.beginPath();
  ctx.ellipse(0, -bob + 4, s * 0.42, s * 0.09, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = flash > 0 ? '#fff3e0' : tint;
  ctx.strokeStyle = flash > 0 ? '#fff3e0' : tint;
  const u = s / 100; // unit

  switch (kind) {
    case 'mite': {
      ctx.lineWidth = 4 * u;
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath(); ctx.moveTo(i * 18 * u, -22 * u); ctx.lineTo(i * 34 * u, 0); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(i * 18 * u, -30 * u); ctx.lineTo(i * 40 * u, -14 * u); ctx.stroke();
      }
      ctx.beginPath(); ctx.ellipse(0, -38 * u, 34 * u, 28 * u, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(-26 * u, -30 * u, 16 * u, 14 * u, 0, 0, Math.PI * 2); ctx.fill();
      eyes(ctx, -30 * u, -36 * u, 7 * u, 3.4 * u, eye);
      break;
    }
    case 'bat': {
      const flap = Math.sin(t * 9 + x) * 14 * u;
      for (const dir of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(0, -52 * u);
        ctx.quadraticCurveTo(dir * 38 * u, -78 * u - flap, dir * 62 * u, -58 * u - flap);
        ctx.quadraticCurveTo(dir * 44 * u, -44 * u, dir * 34 * u, -52 * u);
        ctx.quadraticCurveTo(dir * 20 * u, -38 * u, 0, -40 * u);
        ctx.closePath(); ctx.fill();
      }
      ctx.beginPath(); ctx.ellipse(0, -48 * u, 15 * u, 20 * u, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-10 * u, -64 * u); ctx.lineTo(-13 * u, -80 * u); ctx.lineTo(-3 * u, -68 * u);
      ctx.moveTo(10 * u, -64 * u); ctx.lineTo(13 * u, -80 * u); ctx.lineTo(3 * u, -68 * u);
      ctx.fill();
      eyes(ctx, 0, -56 * u, 6 * u, 3 * u, eye);
      break;
    }
    case 'imp': {
      ctx.lineWidth = 5 * u;
      ctx.beginPath(); ctx.moveTo(14 * u, -18 * u);
      ctx.quadraticCurveTo(40 * u, -10 * u, 38 * u, -34 * u); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(38 * u, -40 * u); ctx.lineTo(32 * u, -28 * u); ctx.lineTo(44 * u, -28 * u); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.ellipse(0, -34 * u, 20 * u, 26 * u, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(0, -68 * u, 16 * u, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-13 * u, -76 * u); ctx.quadraticCurveTo(-26 * u, -92 * u, -18 * u, -100 * u);
      ctx.quadraticCurveTo(-12 * u, -88 * u, -6 * u, -80 * u); ctx.closePath(); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(13 * u, -76 * u); ctx.quadraticCurveTo(26 * u, -92 * u, 18 * u, -100 * u);
      ctx.quadraticCurveTo(12 * u, -88 * u, 6 * u, -80 * u); ctx.closePath(); ctx.fill();
      ctx.lineWidth = 6 * u;
      ctx.beginPath(); ctx.moveTo(-16 * u, -44 * u); ctx.lineTo(-30 * u, -22 * u); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(16 * u, -44 * u); ctx.lineTo(30 * u, -26 * u); ctx.stroke();
      eyes(ctx, 0, -70 * u, 6.5 * u, 3.2 * u, eye);
      break;
    }
    case 'hound': {
      ctx.lineWidth = 8 * u;
      for (const lx of [-26, -14, 16, 28]) {
        ctx.beginPath(); ctx.moveTo(lx * u, -34 * u); ctx.lineTo(lx * u, 0); ctx.stroke();
      }
      ctx.beginPath(); ctx.ellipse(0, -44 * u, 40 * u, 20 * u, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.moveTo(34 * u, -52 * u); ctx.lineTo(58 * u, -38 * u); ctx.lineTo(36 * u, -30 * u); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(30 * u, -60 * u); ctx.lineTo(24 * u, -80 * u); ctx.lineTo(40 * u, -64 * u); ctx.closePath(); ctx.fill();
      ctx.lineWidth = 6 * u;
      ctx.beginPath(); ctx.moveTo(-38 * u, -52 * u); ctx.quadraticCurveTo(-58 * u, -66 * u, -54 * u, -44 * u); ctx.stroke();
      // Glowing cracks along the flank
      ctx.strokeStyle = eye; ctx.lineWidth = 2 * u; ctx.globalAlpha = 0.8;
      ctx.beginPath(); ctx.moveTo(-20 * u, -50 * u); ctx.lineTo(-6 * u, -40 * u); ctx.lineTo(8 * u, -48 * u); ctx.stroke();
      ctx.globalAlpha = 1;
      eyes(ctx, 40 * u, -50 * u, 0.1, 3.2 * u, eye);
      break;
    }
    case 'wraith': {
      ctx.globalAlpha = 0.92;
      ctx.beginPath();
      ctx.moveTo(-26 * u, 0);
      ctx.quadraticCurveTo(-34 * u, -60 * u, -16 * u, -88 * u);
      ctx.quadraticCurveTo(0, -104 * u, 16 * u, -88 * u);
      ctx.quadraticCurveTo(34 * u, -60 * u, 26 * u, 0);
      for (let i = 0; i < 4; i++) {
        const wx = 26 * u - i * 13 * u;
        ctx.quadraticCurveTo(wx - 6 * u, -14 * u - Math.sin(t * 3 + i) * 4 * u, wx - 13 * u, 0);
      }
      ctx.closePath(); ctx.fill();
      ctx.globalAlpha = 1;
      ctx.fillStyle = 'rgba(10,10,16,0.85)';
      ctx.beginPath(); ctx.ellipse(0, -82 * u, 13 * u, 16 * u, 0, 0, Math.PI * 2); ctx.fill();
      eyes(ctx, 0, -84 * u, 5.5 * u, 2.8 * u, eye);
      break;
    }
    case 'cultist': {
      ctx.beginPath();
      ctx.moveTo(-30 * u, 0); ctx.quadraticCurveTo(-26 * u, -70 * u, 0, -96 * u);
      ctx.quadraticCurveTo(26 * u, -70 * u, 30 * u, 0); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(10,8,10,0.9)';
      ctx.beginPath(); ctx.ellipse(0, -80 * u, 12 * u, 15 * u, 0, 0, Math.PI * 2); ctx.fill();
      eyes(ctx, 0, -82 * u, 5 * u, 2.6 * u, eye);
      // Raised ember orb
      ctx.strokeStyle = tint; ctx.lineWidth = 7 * u;
      ctx.beginPath(); ctx.moveTo(20 * u, -52 * u); ctx.lineTo(38 * u, -72 * u); ctx.stroke();
      const pulse = 1 + Math.sin(t * 4) * 0.15;
      ctx.fillStyle = '#ffb347';
      ctx.shadowColor = '#ff8c42'; ctx.shadowBlur = 18;
      ctx.beginPath(); ctx.arc(42 * u, -80 * u, 8 * u * pulse, 0, Math.PI * 2); ctx.fill();
      ctx.shadowBlur = 0;
      break;
    }
    case 'serpent': {
      ctx.lineWidth = 17 * u;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-44 * u, -6 * u);
      ctx.bezierCurveTo(-10 * u, -34 * u, 26 * u, -4 * u, 22 * u, -44 * u);
      ctx.bezierCurveTo(19 * u, -72 * u, 34 * u, -84 * u, 46 * u, -88 * u);
      ctx.stroke();
      ctx.beginPath(); ctx.ellipse(50 * u, -90 * u, 15 * u, 11 * u, 0.3, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = eye; ctx.lineWidth = 2.4 * u;
      ctx.beginPath(); ctx.moveTo(62 * u, -86 * u); ctx.lineTo(76 * u, -82 * u); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(76 * u, -82 * u); ctx.lineTo(82 * u, -88 * u); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(76 * u, -82 * u); ctx.lineTo(83 * u, -78 * u); ctx.stroke();
      eyes(ctx, 52 * u, -94 * u, 0.1, 3.2 * u, eye);
      break;
    }
    case 'golem': {
      ctx.beginPath(); // legs
      ctx.fillRect(-26 * u, -34 * u, 18 * u, 34 * u);
      ctx.fillRect(8 * u, -34 * u, 18 * u, 34 * u);
      ctx.beginPath(); // torso slab
      ctx.moveTo(-34 * u, -92 * u); ctx.lineTo(34 * u, -92 * u);
      ctx.lineTo(28 * u, -32 * u); ctx.lineTo(-28 * u, -32 * u); ctx.closePath(); ctx.fill();
      ctx.beginPath(); // arms
      ctx.fillRect(-52 * u, -90 * u, 16 * u, 52 * u);
      ctx.fillRect(36 * u, -90 * u, 16 * u, 52 * u);
      ctx.beginPath(); ctx.arc(-44 * u, -32 * u, 13 * u, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(44 * u, -32 * u, 13 * u, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.fillRect(-14 * u, -112 * u, 28 * u, 22 * u); ctx.fill();
      // Lava cracks
      ctx.strokeStyle = eye; ctx.lineWidth = 2.2 * u; ctx.globalAlpha = 0.9;
      ctx.beginPath();
      ctx.moveTo(-18 * u, -86 * u); ctx.lineTo(-6 * u, -66 * u); ctx.lineTo(-14 * u, -48 * u);
      ctx.moveTo(16 * u, -80 * u); ctx.lineTo(8 * u, -58 * u); ctx.lineTo(18 * u, -40 * u);
      ctx.stroke();
      ctx.globalAlpha = 1;
      eyes(ctx, 0, -101 * u, 7 * u, 3 * u, eye);
      break;
    }
    case 'knight': {
      ctx.beginPath(); // cape
      ctx.moveTo(-14 * u, -88 * u); ctx.quadraticCurveTo(-44 * u, -40 * u, -36 * u, 0);
      ctx.lineTo(-10 * u, 0); ctx.closePath();
      ctx.fillStyle = flash > 0 ? '#fff3e0' : '#5e2430'; ctx.fill();
      ctx.fillStyle = flash > 0 ? '#fff3e0' : tint;
      ctx.fillRect(-13 * u, -40 * u, 10 * u, 40 * u);
      ctx.fillRect(4 * u, -40 * u, 10 * u, 40 * u);
      ctx.beginPath(); // cuirass
      ctx.moveTo(-20 * u, -92 * u); ctx.lineTo(20 * u, -92 * u);
      ctx.lineTo(15 * u, -38 * u); ctx.lineTo(-15 * u, -38 * u); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.arc(0, -104 * u, 14 * u, 0, Math.PI * 2); ctx.fill(); // helm
      ctx.beginPath(); // plume
      ctx.moveTo(0, -118 * u); ctx.quadraticCurveTo(-22 * u, -112 * u, -26 * u, -92 * u);
      ctx.quadraticCurveTo(-12 * u, -104 * u, 2 * u, -108 * u); ctx.closePath();
      ctx.fillStyle = flash > 0 ? '#fff3e0' : '#a83e24'; ctx.fill();
      ctx.fillStyle = flash > 0 ? '#fff3e0' : tint;
      // Shield
      ctx.beginPath();
      ctx.moveTo(-38 * u, -84 * u); ctx.lineTo(-16 * u, -84 * u); ctx.lineTo(-16 * u, -46 * u);
      ctx.quadraticCurveTo(-27 * u, -34 * u, -38 * u, -46 * u); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = eye; ctx.lineWidth = 2 * u;
      ctx.beginPath(); ctx.moveTo(-27 * u, -80 * u); ctx.lineTo(-27 * u, -44 * u); ctx.stroke();
      // Sword
      ctx.strokeStyle = flash > 0 ? '#fff3e0' : '#cfd6dd'; ctx.lineWidth = 4.5 * u;
      ctx.beginPath(); ctx.moveTo(24 * u, -70 * u); ctx.lineTo(48 * u, -104 * u); ctx.stroke();
      eyes(ctx, 0, -104 * u, 5.5 * u, 2.6 * u, eye);
      break;
    }
    case 'brute': {
      ctx.fillRect(-24 * u, -36 * u, 16 * u, 36 * u);
      ctx.fillRect(9 * u, -36 * u, 16 * u, 36 * u);
      ctx.beginPath(); ctx.ellipse(0, -66 * u, 38 * u, 36 * u, 0, 0, Math.PI * 2); ctx.fill();
      ctx.lineWidth = 15 * u; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-32 * u, -84 * u); ctx.lineTo(-50 * u, -34 * u); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(32 * u, -84 * u); ctx.lineTo(50 * u, -38 * u); ctx.stroke();
      ctx.beginPath(); ctx.arc(-51 * u, -30 * u, 13 * u, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(51 * u, -34 * u, 13 * u, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(0, -104 * u, 17 * u, 0, Math.PI * 2); ctx.fill();
      // Furnace belly grate
      ctx.fillStyle = '#ffb347';
      ctx.shadowColor = '#ff8c42'; ctx.shadowBlur = 14;
      for (let i = 0; i < 3; i++) ctx.fillRect(-14 * u, (-76 + i * 9) * u, 28 * u, 4 * u);
      ctx.shadowBlur = 0;
      eyes(ctx, 0, -106 * u, 7 * u, 3.2 * u, eye);
      break;
    }
    case 'heart': {
      const pulse = 1 + Math.sin(t * 2.6) * 0.045;
      ctx.save();
      ctx.scale(pulse, pulse);
      // Crystal shards behind
      ctx.globalAlpha = 0.55;
      for (const [sx, sy, len] of [[-46, -70, 60], [46, -70, 60], [-30, -96, 52], [30, -96, 52], [0, -108, 46]]) {
        ctx.beginPath();
        ctx.moveTo(sx * u, -30 * u);
        ctx.lineTo((sx * 1.25) * u, (sy - len * 0.4) * u);
        ctx.lineTo((sx * 0.55) * u, -34 * u);
        ctx.closePath(); ctx.fill();
      }
      ctx.globalAlpha = 1;
      // The heart itself
      ctx.beginPath();
      ctx.moveTo(0, -8 * u);
      ctx.bezierCurveTo(-52 * u, -44 * u, -44 * u, -96 * u, -20 * u, -100 * u);
      ctx.bezierCurveTo(-6 * u, -102 * u, 0, -92 * u, 0, -84 * u);
      ctx.bezierCurveTo(0, -92 * u, 6 * u, -102 * u, 20 * u, -100 * u);
      ctx.bezierCurveTo(44 * u, -96 * u, 52 * u, -44 * u, 0, -8 * u);
      ctx.fill();
      // Molten core + cracks
      const core = ctx.createRadialGradient(0, -62 * u, 2, 0, -62 * u, 34 * u);
      core.addColorStop(0, 'rgba(255,220,140,0.95)');
      core.addColorStop(0.5, 'rgba(255,130,60,0.55)');
      core.addColorStop(1, 'rgba(255,90,40,0)');
      ctx.fillStyle = core;
      ctx.beginPath(); ctx.arc(0, -62 * u, 34 * u, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#ffd94d'; ctx.lineWidth = 2.4 * u;
      ctx.beginPath();
      ctx.moveTo(0, -84 * u); ctx.lineTo(-8 * u, -62 * u); ctx.lineTo(4 * u, -44 * u); ctx.lineTo(-2 * u, -24 * u);
      ctx.moveTo(-8 * u, -62 * u); ctx.lineTo(-26 * u, -54 * u);
      ctx.moveTo(4 * u, -44 * u); ctx.lineTo(22 * u, -52 * u);
      ctx.stroke();
      eyes(ctx, 0, -70 * u, 11 * u, 4 * u, eye);
      ctx.restore();
      break;
    }
    default: {
      ctx.beginPath(); ctx.ellipse(0, -50 * u, 32 * u, 48 * u, 0, 0, Math.PI * 2); ctx.fill();
      eyes(ctx, 0, -72 * u, 9 * u, 3.4 * u, eye);
    }
  }
  ctx.restore();
}

// The Sigilbearer: hooded cloak, staff with a burning sigil orb.
export function drawPlayer(ctx, x, y, s, t, flash = 0) {
  const bob = Math.sin(t * 2) * s * 0.012;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.beginPath(); ctx.ellipse(0, -bob + 4, s * 0.36, s * 0.08, 0, 0, Math.PI * 2); ctx.fill();
  const u = s / 100;
  const cloak = flash > 0 ? '#ffe8d8' : '#31556b';
  ctx.fillStyle = cloak;
  ctx.beginPath();
  ctx.moveTo(-30 * u, 0);
  ctx.quadraticCurveTo(-30 * u, -64 * u, -8 * u, -92 * u);
  ctx.quadraticCurveTo(4 * u, -104 * u, 14 * u, -92 * u);
  ctx.quadraticCurveTo(30 * u, -60 * u, 28 * u, 0);
  ctx.closePath(); ctx.fill();
  // Cloak trim + belt
  ctx.strokeStyle = '#f2c14e'; ctx.lineWidth = 2.4 * u;
  ctx.beginPath(); ctx.moveTo(-28 * u, -6 * u); ctx.quadraticCurveTo(0, 2 * u, 26 * u, -6 * u); ctx.stroke();
  ctx.fillStyle = '#6e4a2a';
  ctx.fillRect(-20 * u, -46 * u, 40 * u, 7 * u);
  // Hood shadow + eyes
  ctx.fillStyle = 'rgba(8,10,14,0.92)';
  ctx.beginPath(); ctx.ellipse(3 * u, -86 * u, 12 * u, 14 * u, 0, 0, Math.PI * 2); ctx.fill();
  eyes(ctx, 3 * u, -88 * u, 5 * u, 2.6 * u, '#ffd94d');
  // Scarf
  ctx.fillStyle = '#a83e24';
  ctx.beginPath();
  ctx.moveTo(-10 * u, -74 * u); ctx.lineTo(16 * u, -74 * u); ctx.lineTo(12 * u, -64 * u); ctx.lineTo(-6 * u, -64 * u);
  ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-8 * u, -66 * u);
  ctx.quadraticCurveTo(-30 * u, -52 * u + Math.sin(t * 3) * 3 * u, -36 * u, -34 * u);
  ctx.lineTo(-24 * u, -30 * u);
  ctx.quadraticCurveTo(-18 * u, -48 * u, -2 * u, -58 * u);
  ctx.closePath(); ctx.fill();
  // Staff + orb
  ctx.strokeStyle = '#5a3d22'; ctx.lineWidth = 5 * u; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(34 * u, 0); ctx.lineTo(42 * u, -104 * u); ctx.stroke();
  const pulse = 1 + Math.sin(t * 3.4) * 0.12;
  ctx.fillStyle = '#ffb347';
  ctx.shadowColor = '#ff8c42'; ctx.shadowBlur = 20;
  ctx.beginPath(); ctx.arc(43 * u, -112 * u, 10 * u * pulse, 0, Math.PI * 2); ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(255,217,77,0.8)'; ctx.lineWidth = 1.8 * u;
  ctx.beginPath(); ctx.arc(43 * u, -112 * u, 16 * u, t * 1.4, t * 1.4 + Math.PI * 1.4); ctx.stroke();
  // Arm to staff
  ctx.strokeStyle = cloak; ctx.lineWidth = 9 * u;
  ctx.beginPath(); ctx.moveTo(16 * u, -62 * u); ctx.lineTo(37 * u, -70 * u); ctx.stroke();
  ctx.restore();
}

// ---- combat stage --------------------------------------------------------
export const PLAYER_POS = { x: 215, y: 452, s: 205 };

export function enemyLayout(enemies) {
  const alive = enemies.filter((e) => !e.dead);
  const n = Math.max(1, alive.length);
  const spacing = n === 1 ? 0 : n === 2 ? 250 : 215;
  const startX = 880 - (spacing * (n - 1)) / 2;
  const pos = new Map();
  alive.forEach((e, i) => {
    pos.set(e, { x: startX + i * spacing, y: 452, s: 190 * e.scale });
  });
  // Dead enemies keep a ghost slot at the right edge for their floater.
  enemies.filter((e) => e.dead).forEach((e, i) => {
    if (!pos.has(e)) pos.set(e, { x: 880 + i * 60, y: 452, s: 190 * e.scale });
  });
  return pos;
}

function statusChips(ctx, chips, cx, y) {
  if (!chips.length) return;
  ctx.font = `bold 13px ${FONT}`;
  const widths = chips.map(([label]) => ctx.measureText(label).width + 18);
  const total = widths.reduce((a, b) => a + b + 6, -6);
  let x = cx - total / 2;
  chips.forEach(([label, color], i) => {
    rr(ctx, x, y, widths[i], 22, 11);
    ctx.fillStyle = 'rgba(18,12,12,0.85)';
    ctx.fill();
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.2;
    ctx.stroke();
    text(ctx, label, x + widths[i] / 2, y + 12, { size: 13, align: 'center', weight: 'bold', color });
    x += widths[i] + 6;
  });
}

function hpBar(ctx, cx, y, w, hp, maxHp, block) {
  rr(ctx, cx - w / 2, y, w, 17, 8);
  ctx.fillStyle = 'rgba(10,8,8,0.8)';
  ctx.fill();
  const frac = Math.max(0, hp / maxHp);
  if (frac > 0) {
    rr(ctx, cx - w / 2 + 2, y + 2, (w - 4) * frac, 13, 6);
    ctx.fillStyle = frac > 0.35 ? '#c6502f' : '#ff3b30';
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(232,222,210,0.4)';
  ctx.lineWidth = 1;
  rr(ctx, cx - w / 2, y, w, 17, 8);
  ctx.stroke();
  text(ctx, `${hp}/${maxHp}`, cx, y + 9, { size: 13, align: 'center', weight: 'bold', color: '#fff6e8' });
  if (block > 0) {
    ctx.beginPath(); ctx.arc(cx - w / 2 - 4, y + 8, 14, 0, Math.PI * 2);
    ctx.fillStyle = '#2e6f8e'; ctx.fill();
    ctx.strokeStyle = '#aee6ff'; ctx.stroke();
    text(ctx, String(block), cx - w / 2 - 4, y + 9, { size: 14, align: 'center', weight: 'bold' });
  }
}

export function drawCombat(ctx, G, ui) {
  const c = G.combat;
  drawBackdrop(ctx, ui, 0.25 + G.stats.floorsClimbed / 20);
  drawHud(ctx, G, ui);

  // Player
  const lungeP = ui.playerLunge > 0 ? Math.sin(ui.playerLunge * Math.PI) * 46 : 0;
  drawPlayer(ctx, PLAYER_POS.x + lungeP, PLAYER_POS.y, PLAYER_POS.s, ui.time, G.flash);
  text(ctx, 'The Sigilbearer', PLAYER_POS.x, PLAYER_POS.y + 26, { size: 16, align: 'center', weight: 'bold', color: '#e8ded2' });
  hpBar(ctx, PLAYER_POS.x, PLAYER_POS.y + 38, 170, G.player.hp, G.player.maxHp, c.playerBlock);
  const pChips = [];
  if (c.playerStrength) pChips.push([`▲ Str ${c.playerStrength}`, '#ffb347']);
  if (c.playerThorns) pChips.push([`✳ Thorns ${c.playerThorns}`, '#9be15d']);
  if (c.playerWeak) pChips.push([`Weak ${c.playerWeak}`, '#c9c2b8']);
  if (c.playerVuln) pChips.push([`Vuln ${c.playerVuln}`, '#ff9db0']);
  if (c.powers.mantle) pChips.push([`Mantle ${c.powers.mantle}`, '#aee6ff']);
  if (c.powers.emberheart) pChips.push([`Emberheart ${c.powers.emberheart}`, '#ff8c42']);
  if (c.powers.eternal) pChips.push(['Eternal Flame', '#ffd94d']);
  if (c.powers.rebirth) pChips.push([`Rebirth ${c.powers.rebirth}`, '#b48ce0']);
  statusChips(ctx, pChips, PLAYER_POS.x, PLAYER_POS.y + 58);

  // Enemies with intents
  const layout = enemyLayout(c.enemies);
  ui.enemyRects = [];
  c.enemies.forEach((enemy, idx) => {
    const pos = layout.get(enemy);
    if (enemy.dead) return;
    const lunge = ui.lunges.get(enemy) || 0;
    const dx = lunge > 0 ? -Math.sin(lunge * Math.PI) * 52 : 0;
    const targeting = ui.selected !== null && cardDef(c.hand[ui.selected]).target === 'enemy';
    const hovered = ui.mouse.x > pos.x - 85 && ui.mouse.x < pos.x + 85 && ui.mouse.y > pos.y - pos.s && ui.mouse.y < pos.y + 10;
    if (targeting && hovered) {
      ctx.strokeStyle = '#ffd94d';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.ellipse(pos.x, pos.y - pos.s / 2, 92, pos.s / 2 + 16, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    drawCreature(ctx, enemy.kind, pos.x + dx, pos.y, pos.s, enemy.tint, enemy.eye, ui.time, enemy.flash);
    enemy.flash = Math.max(0, enemy.flash - 0.06);
    ui.enemyRects.push({ idx, x: pos.x - 90, y: pos.y - pos.s - 30, w: 180, h: pos.s + 60, cx: pos.x, cy: pos.y - pos.s * 0.55 });

    // Intent badge: what it will do next, announced a turn ahead
    const intent = intentOf(enemy);
    const label = `${intent.move.kind === 'attack' ? '⚔' : intent.move.kind === 'defend' ? '🛡' : intent.move.kind === 'buff' ? '▲' : intent.move.kind === 'debuff' ? '▼' : '✦'} ${intent.text}`;
    ctx.font = `bold 17px ${FONT}`;
    const bw = ctx.measureText(label).width + 30;
    const by = pos.y - pos.s - 58 + Math.sin(ui.time * 2.4 + idx) * 3;
    rr(ctx, pos.x - bw / 2, by, bw, 32, 16);
    ctx.fillStyle = intent.move.kind === 'attack' ? 'rgba(120,32,24,0.92)' : 'rgba(30,40,52,0.92)';
    ctx.fill();
    ctx.strokeStyle = intent.move.kind === 'attack' ? '#ff8c6b' : '#aee6ff';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    text(ctx, label, pos.x, by + 17, { size: 17, align: 'center', weight: 'bold', color: '#fff6e8' });

    text(ctx, enemy.name, pos.x, pos.y + 26, { size: 16, align: 'center', weight: 'bold' });
    hpBar(ctx, pos.x, pos.y + 38, 170, enemy.hp, enemy.maxHp, enemy.block);
    const chips = [];
    if (enemy.burn) chips.push([`🔥 Burn ${enemy.burn}`, '#ff8c42']);
    if (enemy.vuln) chips.push([`Vuln ${enemy.vuln}`, '#ff9db0']);
    if (enemy.weak) chips.push([`Weak ${enemy.weak}`, '#c9c2b8']);
    if (enemy.strength) chips.push([`▲ Str ${enemy.strength}`, '#ffb347']);
    if (enemy.thorns) chips.push([`✳ Thorns ${enemy.thorns}`, '#9be15d']);
    statusChips(ctx, chips, pos.x, pos.y + 58);
  });

  // Turn banner
  text(ctx, `Turn ${c.turn}`, W / 2, 34, { size: 17, align: 'center', weight: 'bold', color: '#cbb9a3' });
  if (ui.selected !== null) {
    const def = cardDef(c.hand[ui.selected]);
    text(ctx, def.target === 'enemy' ? `Choose a target for ${def.name}  (Esc to cancel)` : `Click again to play ${def.name}`,
      W / 2, 62, { size: 17, align: 'center', weight: 'bold', color: '#ffd94d' });
  }

  // Energy orb
  const ex = 86, ey = 612;
  const orb = ctx.createRadialGradient(ex - 12, ey - 14, 6, ex, ey, 52);
  orb.addColorStop(0, '#ffe9a8');
  orb.addColorStop(0.6, '#f0a03c');
  orb.addColorStop(1, '#b45a1e');
  ctx.beginPath(); ctx.arc(ex, ey, 50, 0, Math.PI * 2);
  ctx.fillStyle = orb; ctx.fill();
  ctx.strokeStyle = '#7a4a12'; ctx.lineWidth = 3; ctx.stroke();
  ctx.strokeStyle = 'rgba(255,217,77,0.75)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(ex, ey, 58, ui.time * 1.2, ui.time * 1.2 + Math.PI * 1.3); ctx.stroke();
  text(ctx, `${c.energy}/${c.maxEnergy + c.powers.eternal}`, ex, ey + 2, { size: 30, align: 'center', weight: 'bold', color: '#3a2408' });
  text(ctx, 'ENERGY', ex, ey + 66, { size: 13, align: 'center', weight: 'bold', color: '#cbb9a3' });

  // Piles
  const pile = (x, label, count, color) => {
    rr(ctx, x, 648, 56, 56, 8);
    ctx.fillStyle = 'rgba(30,22,20,0.9)'; ctx.fill();
    ctx.strokeStyle = color; ctx.lineWidth = 1.5; ctx.stroke();
    text(ctx, String(count), x + 28, 670, { size: 20, align: 'center', weight: 'bold' });
    text(ctx, label, x + 28, 694, { size: 11, align: 'center', color: '#cbb9a3' });
  };
  pile(168, 'DRAW', c.drawPile.length, '#6fc3df');
  pile(1056, 'DISCARD', c.discard.length, '#9a8f85');
  pile(1124, 'EXHAUST', c.exhausted.length, '#b48ce0');

  // Hand: fanned cards along the bottom
  ui.cardRects = [];
  const n = c.hand.length;
  const cw = 148, ch = 208;
  const spread = Math.min(142, n > 1 ? 790 / (n - 1) : 0);
  const startX = W / 2 - (spread * (n - 1)) / 2 - cw / 2;
  c.hand.forEach((entry, i) => {
    const def = cardDef(entry);
    const x = startX + i * spread;
    const isSel = ui.selected === i;
    const hovered = ui.hoverCard === i;
    const lift = isSel ? 66 : hovered ? 40 : 0;
    const y = H - ch + 16 - lift;
    const angle = n > 1 ? (i - (n - 1) / 2) * 0.028 : 0;
    drawCard(ctx, entry, x, y, cw, ch, {
      hover: hovered, selected: isSel,
      dim: def.cost > c.energy && !isSel, angle: isSel || hovered ? 0 : angle,
    });
    ui.cardRects.push({ idx: i, x, y: y + 30, w: cw, h: ch - 30 });
    // Hotkey number
    ctx.beginPath(); ctx.arc(x + cw - 14, y + 14, 11, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(18,12,12,0.9)'; ctx.fill();
    ctx.strokeStyle = 'rgba(232,222,210,0.5)'; ctx.stroke();
    text(ctx, String(i + 1), x + cw - 14, y + 15, { size: 12, align: 'center', weight: 'bold', color: '#cbb9a3' });
  });

  // End turn
  button(ctx, ui, 1064, 540, 176, 62, 'End Turn ⏎', { type: 'endTurn' }, { primary: true, size: 21 });

  drawFloaters(ctx, ui);
  drawParticles(ctx, ui);
  if (G.flash > 0.02) {
    ctx.fillStyle = `rgba(255,60,40,${G.flash * 0.22})`;
    ctx.fillRect(0, 0, W, H);
    G.flash *= 0.88;
  }
  drawTooltip(ctx, ui);
}

export function drawFloaters(ctx, ui) {
  for (const f of ui.floaters) {
    const a = Math.max(0, 1 - f.age / f.life);
    ctx.globalAlpha = a;
    text(ctx, f.text, f.x, f.y - f.age * 56, {
      size: f.size, align: 'center', weight: 'bold', color: f.color, font: DISPLAY,
    });
  }
  ctx.globalAlpha = 1;
}

export function drawParticles(ctx, ui) {
  for (const p of ui.particles) {
    ctx.globalAlpha = Math.max(0, 1 - p.age / p.life);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x + p.vx * p.age, p.y + p.vy * p.age + 130 * p.age * p.age, p.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}
