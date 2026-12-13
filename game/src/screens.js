// Non-combat screens: title, the mountain map, card rewards, rest sites,
// the shop, events, treasure, deck picking and the run's end.

import { cardDef } from './cards.js';
import { RELICS } from './items.js';
import { FLOORS, COLS, NODE_INFO, nodeById, reachable } from './state.js';
import { seedName } from './rng.js';
import {
  W, H, DISPLAY, drawBackdrop, drawCard, drawCreature, drawHud,
  drawPlayer, drawTooltip, button, rr, text, wrapText,
} from './render.js';

function panel(ctx, x, y, w, h) {
  rr(ctx, x, y, w, h, 16);
  ctx.fillStyle = 'rgba(24,17,17,0.92)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(242,193,78,0.45)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

export function drawTitle(ctx, G, ui) {
  drawBackdrop(ctx, ui, 0.45);
  // The Cinderheart looms behind the title
  drawCreature(ctx, 'heart', W / 2, 560, 430, '#5e241c', '#fff3b0', ui.time, 0);
  drawPlayer(ctx, 300, 590, 230, ui.time, 0);
  drawCreature(ctx, 'golem', 985, 590, 240, '#3d3a45', '#ff6b4a', ui.time, 0);

  text(ctx, 'ASHFALL SIGILS', W / 2, 128, { size: 84, align: 'center', weight: 'bold', font: DISPLAY, color: '#f5ead9' });
  text(ctx, 'A  R O G U E L I K E  D E C K B U I L D E R', W / 2, 182, { size: 19, align: 'center', color: '#f2c14e', weight: 'bold' });
  wrapText(ctx,
    'Climb the ash mountain. Draft sigil cards, read every enemy intent, ' +
    'and snuff the Cinderheart before it snuffs you. Death is permanent; the mountain reshuffles.',
    W / 2, 222, 720, 24, { size: 17, align: 'center', color: '#e8ded2' });

  button(ctx, ui, W / 2 - 170, 452, 340, 68, '▶  Begin the Climb', { type: 'start' }, { primary: true, size: 24 });
  text(ctx, `Seed ${seedName(G.seed)}   ·   Click cards or press 1–9   ·   E ends the turn   ·   M mutes`,
    W / 2, 552, { size: 15, align: 'center', color: '#cbb9a3' });
  text(ctx, '15 floors · elites · relics · a shop · one very angry heart',
    W / 2, 580, { size: 14, align: 'center', color: '#8a7f74' });
}

// Map geometry: floor 0 at the bottom, boss at the peak.
function nodePos(node) {
  const x = 340 + node.col * 200;
  const y = 656 - node.floor * 37;
  return { x, y };
}

export function drawMap(ctx, G, ui) {
  drawBackdrop(ctx, ui, 0.2 + G.stats.floorsClimbed / 18);
  drawHud(ctx, G, ui);
  text(ctx, 'The Ash Mountain', 745, 34, { size: 27, align: 'center', weight: 'bold', font: DISPLAY, color: '#f5ead9' });
  text(ctx, 'Glowing rooms are reachable — choose your next room', W - 24, 692, { size: 14, align: 'right', color: '#cbb9a3' });

  const open = new Set(reachable(G).map((n) => n.id));
  // Edges
  for (let f = 0; f < FLOORS; f++) {
    for (const node of G.map.rows[f]) {
      if (!node.present) continue;
      const a = nodePos(node);
      for (const nextId of node.next) {
        const b = nodePos(nodeById(G, nextId));
        const lit = G.atNode === node.id && open.has(nextId);
        const walked = G.visited.has(node.id) && G.visited.has(nextId);
        ctx.strokeStyle = lit ? 'rgba(255,217,77,0.95)' : walked ? 'rgba(255,140,66,0.75)' : 'rgba(232,222,210,0.22)';
        ctx.lineWidth = lit ? 3 : 2;
        ctx.setLineDash(lit ? [] : [5, 6]);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.quadraticCurveTo((a.x + b.x) / 2, (a.y + b.y) / 2 - 8, b.x, b.y);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }
  }
  // Trailhead
  const start = { x: 640, y: 692 };
  text(ctx, '▲ trailhead', start.x, start.y, { size: 14, align: 'center', color: '#8a7f74' });

  const drawNode = (node) => {
    const { x, y } = nodePos(node);
    const info = NODE_INFO[node.type];
    const isOpen = open.has(node.id);
    const isHere = G.atNode === node.id;
    const seen = G.visited.has(node.id);
    const r = node.type === 'boss' ? 27 : 18.5;
    const pulse = isOpen ? 1 + Math.sin(ui.time * 4) * 0.09 : 1;
    if (isOpen) {
      ctx.beginPath(); ctx.arc(x, y, r * pulse + 7, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255,217,77,0.8)'; ctx.lineWidth = 2.5; ctx.stroke();
      ui.buttons.push({ x: x - r - 6, y: y - r - 6, w: (r + 6) * 2, h: (r + 6) * 2, action: { type: 'enterNode', id: node.id } });
    }
    ctx.beginPath(); ctx.arc(x, y, r * pulse, 0, Math.PI * 2);
    ctx.fillStyle = isHere ? '#a83e24' : seen ? 'rgba(70,54,46,0.95)' : 'rgba(30,22,22,0.94)';
    ctx.fill();
    ctx.strokeStyle = isOpen ? '#ffd94d' : info.color;
    ctx.lineWidth = isOpen || isHere ? 2.5 : 1.5;
    ctx.stroke();
    text(ctx, info.icon, x, y + 1, { size: node.type === 'boss' ? 28 : 19, align: 'center', color: seen && !isHere ? '#9a8f85' : info.color });
    if (isHere) text(ctx, 'YOU', x, y - r - 14, { size: 12, align: 'center', weight: 'bold', color: '#ffd94d' });
    const hovered = Math.hypot(ui.mouse.x - x, ui.mouse.y - y) < r + 8;
    if (hovered) {
      ui.tooltip = {
        title: info.label + (node.type === 'boss' ? '' : ` — floor ${node.floor + 1}`),
        body: {
          battle: 'Fight whatever nests here. Win a card and gold.',
          elite: 'A named horror. Deadly, but it guards a relic.',
          rest: 'Heal, or upgrade a card at the fire.',
          shop: 'Spend gold on cards, a relic, or removing a card.',
          event: 'Something strange. Could help, could hurt.',
          treasure: 'A cache left by a climber who did not return.',
          boss: 'The heart of the mountain. End the run, one way or another.',
        }[node.type],
      };
    }
  };
  for (let f = 0; f < FLOORS; f++) {
    for (const node of G.map.rows[f]) if (node.present) drawNode(node);
  }
  drawNode(G.map.boss);
  text(ctx, 'The Cinderheart', nodePos(G.map.boss).x + 118, nodePos(G.map.boss).y, { size: 16, weight: 'bold', color: '#ff8c6b' });

  // Legend
  panel(ctx, 26, 120, 196, 268);
  text(ctx, 'LEGEND', 124, 146, { size: 14, align: 'center', weight: 'bold', color: '#f2c14e' });
  Object.entries(NODE_INFO).forEach(([type, info], i) => {
    const y = 180 + i * 30;
    text(ctx, info.icon, 58, y, { size: 18, align: 'center', color: info.color });
    text(ctx, info.label, 84, y, { size: 15, color: '#e8ded2' });
  });
  button(ctx, ui, 26, 648, 196, 48, `🂠 View deck (${G.player.deck.length})`, { type: 'viewDeck' }, { size: 16 });
  drawTooltip(ctx, ui);
}

export function drawReward(ctx, G, ui) {
  drawBackdrop(ctx, ui, 0.35);
  drawHud(ctx, G, ui);
  const r = G.reward;
  text(ctx, r.title, W / 2, 96, { size: 42, align: 'center', weight: 'bold', font: DISPLAY, color: '#f5ead9' });
  const spoils = [];
  if (r.gold) spoils.push(`+${r.gold} gold`);
  if (r.relic) spoils.push(`Relic: ${RELICS[r.relic].name}`);
  if (spoils.length) text(ctx, spoils.join('    ·    '), W / 2, 140, { size: 19, align: 'center', color: '#ffd94d', weight: 'bold' });
  if (r.relic) {
    text(ctx, `${RELICS[r.relic].icon}  ${RELICS[r.relic].text}`, W / 2, 168, { size: 16, align: 'center', color: '#cbb9a3' });
  }
  text(ctx, 'Choose a card to add to your deck', W / 2, 206, { size: 18, align: 'center', color: '#e8ded2' });

  const n = r.choices.length;
  const cw = 196, ch = 276;
  const gap = 34;
  const startX = W / 2 - (n * cw + (n - 1) * gap) / 2;
  r.choices.forEach((entry, i) => {
    const x = startX + i * (cw + gap);
    const y = 240;
    const hover = ui.mouse.x >= x && ui.mouse.x <= x + cw && ui.mouse.y >= y && ui.mouse.y <= y + ch;
    drawCard(ctx, entry, x, y - (hover ? 14 : 0), cw, ch, { hover });
    ui.buttons.push({ x, y, w: cw, h: ch, action: { type: 'takeCard', idx: i } });
  });
  button(ctx, ui, W / 2 - 110, 556, 220, 54, 'Skip card', { type: 'skipCard' }, { size: 18 });
}

export function drawRest(ctx, G, ui) {
  drawBackdrop(ctx, ui, 0.3);
  drawHud(ctx, G, ui);
  // Campfire
  const fx = W / 2, fy = 470;
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.beginPath(); ctx.ellipse(fx, fy + 8, 130, 22, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#5a3d22'; ctx.lineWidth = 13; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(fx - 74, fy); ctx.lineTo(fx + 70, fy - 14); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(fx + 74, fy); ctx.lineTo(fx - 70, fy - 14); ctx.stroke();
  for (let i = 0; i < 3; i++) {
    const hgt = 118 - i * 30 + Math.sin(ui.time * 6 + i * 2) * 9;
    const wid = 52 - i * 13;
    ctx.fillStyle = ['rgba(198,80,47,0.9)', 'rgba(240,160,60,0.92)', 'rgba(255,225,150,0.95)'][i];
    ctx.beginPath();
    ctx.moveTo(fx - wid, fy - 8);
    ctx.quadraticCurveTo(fx - wid * 0.4, fy - hgt * 0.6, fx + Math.sin(ui.time * 5 + i) * 7, fy - hgt);
    ctx.quadraticCurveTo(fx + wid * 0.4, fy - hgt * 0.6, fx + wid, fy - 8);
    ctx.closePath(); ctx.fill();
  }
  drawPlayer(ctx, fx - 240, fy + 16, 190, ui.time, 0);

  text(ctx, 'Rest Site', W / 2, 110, { size: 44, align: 'center', weight: 'bold', font: DISPLAY, color: '#f5ead9' });
  text(ctx, 'The fire is small, but it is yours.', W / 2, 152, { size: 17, align: 'center', color: '#cbb9a3' });
  const healAmt = Math.round(G.player.maxHp * 0.3);
  button(ctx, ui, W / 2 - 330, 540, 310, 76, '🔥  Rest', { type: 'restHeal' },
    { sub: `Heal ${healAmt} HP (30% of max)`, primary: true, size: 22 });
  button(ctx, ui, W / 2 + 20, 540, 310, 76, '✦  Smith', { type: 'restUpgrade' },
    { sub: 'Upgrade a card in your deck', size: 22 });
}

export function drawShop(ctx, G, ui) {
  drawBackdrop(ctx, ui, 0.3);
  drawHud(ctx, G, ui);
  const shop = G.shop;
  text(ctx, 'The Ash Peddler', W / 2, 84, { size: 42, align: 'center', weight: 'bold', font: DISPLAY, color: '#f5ead9' });
  text(ctx, '"Everything must go. The mountain is… restless."', W / 2, 122, { size: 16, align: 'center', color: '#cbb9a3' });
  text(ctx, `◉ ${G.player.gold} gold`, W / 2, 152, { size: 20, align: 'center', weight: 'bold', color: '#ffd94d' });

  const cw = 172, ch = 242, gap = 26;
  const startX = W / 2 - (shop.cards.length * cw + (shop.cards.length - 1) * gap) / 2;
  shop.cards.forEach((item, i) => {
    const x = startX + i * (cw + gap);
    const y = 186;
    if (item.sold) {
      panel(ctx, x, y, cw, ch);
      text(ctx, 'SOLD', x + cw / 2, y + ch / 2, { size: 24, align: 'center', weight: 'bold', color: '#8a7f74' });
      return;
    }
    const afford = G.player.gold >= item.price;
    const hover = afford && ui.mouse.x >= x && ui.mouse.x <= x + cw && ui.mouse.y >= y && ui.mouse.y <= y + ch;
    drawCard(ctx, item.entry, x, y - (hover ? 10 : 0), cw, ch, { hover, dim: !afford });
    if (afford) ui.buttons.push({ x, y, w: cw, h: ch, action: { type: 'buyCard', idx: i } });
    text(ctx, `◉ ${item.price}`, x + cw / 2, y + ch + 24, {
      size: 19, align: 'center', weight: 'bold', color: afford ? '#ffd94d' : '#ff6b5e',
    });
  });

  // Relic + card removal row
  const rowY = 486;
  if (shop.relic && !shop.relic.sold) {
    const afford = G.player.gold >= shop.relic.price;
    button(ctx, ui, W / 2 - 470, rowY, 440, 72,
      `${RELICS[shop.relic.id].icon} ${RELICS[shop.relic.id].name} — ◉ ${shop.relic.price}`,
      { type: 'buyRelic' }, { sub: RELICS[shop.relic.id].text, disabled: !afford, size: 19 });
  } else {
    button(ctx, ui, W / 2 - 470, rowY, 440, 72, 'Relic sold', { type: 'noop' }, { disabled: true, size: 19 });
  }
  const removeAfford = G.player.gold >= shop.removePrice;
  button(ctx, ui, W / 2 + 30, rowY, 440, 72,
    `✂ Remove a card — ◉ ${shop.removePrice}`,
    { type: 'buyRemove' }, { sub: 'Thin the deck, sharpen the plan', disabled: !removeAfford, size: 19 });

  button(ctx, ui, W / 2 - 130, 596, 260, 56, 'Leave shop', { type: 'leaveShop' }, { primary: true, size: 19 });
}

export function drawEvent(ctx, G, ui) {
  drawBackdrop(ctx, ui, 0.35);
  drawHud(ctx, G, ui);
  const ev = G.event;
  panel(ctx, W / 2 - 380, 130, 760, 150 + ev.choices.length * 92);
  text(ctx, '✦', W / 2, 176, { size: 30, align: 'center', color: '#b48ce0' });
  text(ctx, ev.title, W / 2, 216, { size: 34, align: 'center', weight: 'bold', font: DISPLAY, color: '#f5ead9' });
  wrapText(ctx, ev.body, W / 2, 258, 660, 24, { size: 17, align: 'center', color: '#e8ded2' });
  ev.choices.forEach((choice, i) => {
    button(ctx, ui, W / 2 - 300, 316 + i * 92, 600, 76, choice.label,
      { type: 'eventChoice', idx: i }, { sub: choice.sub, size: 20 });
  });
}

export function drawTreasure(ctx, G, ui) {
  drawBackdrop(ctx, ui, 0.3);
  drawHud(ctx, G, ui);
  const r = G.reward;
  // Chest
  const cx = W / 2, cy = 400;
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.beginPath(); ctx.ellipse(cx, cy + 96, 170, 26, 0, 0, Math.PI * 2); ctx.fill();
  const glow = ctx.createRadialGradient(cx, cy - 40, 10, cx, cy - 40, 230);
  glow.addColorStop(0, 'rgba(255,210,110,0.5)');
  glow.addColorStop(1, 'rgba(255,210,110,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(cx, cy - 40, 230, 0, Math.PI * 2); ctx.fill();
  rr(ctx, cx - 130, cy - 30, 260, 120, 12);
  ctx.fillStyle = '#5a3d22'; ctx.fill();
  ctx.strokeStyle = '#f2c14e'; ctx.lineWidth = 3; ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx - 130, cy - 30);
  ctx.quadraticCurveTo(cx, cy - 130, cx + 130, cy - 30);
  ctx.closePath();
  ctx.fillStyle = '#6e4a2a'; ctx.fill(); ctx.stroke();
  rr(ctx, cx - 22, cy - 52, 44, 56, 8);
  ctx.fillStyle = '#f2c14e'; ctx.fill();
  text(ctx, '◉', cx, cy - 24, { size: 26, align: 'center', color: '#7a4a12' });

  text(ctx, 'Treasure!', W / 2, 120, { size: 46, align: 'center', weight: 'bold', font: DISPLAY, color: '#f5ead9' });
  const lines = [];
  if (r.gold) lines.push(`+${r.gold} gold`);
  if (r.relic) lines.push(`${RELICS[r.relic].icon} ${RELICS[r.relic].name} — ${RELICS[r.relic].text}`);
  lines.forEach((line, i) => {
    text(ctx, line, W / 2, 176 + i * 30, { size: 19, align: 'center', weight: 'bold', color: '#ffd94d' });
  });
  button(ctx, ui, W / 2 - 140, 540, 280, 60, 'Take it all', { type: 'takeTreasure' }, { primary: true, size: 21 });
}

// Grid of the whole deck, for upgrading / removing / just looking.
export function drawPickCard(ctx, G, ui) {
  drawBackdrop(ctx, ui, 0.25);
  drawHud(ctx, G, ui);
  const pick = G.pickCard;
  const titles = { upgrade: 'Choose a card to upgrade', remove: 'Choose a card to remove', view: 'Your deck' };
  text(ctx, titles[pick.purpose], W / 2, 84, { size: 36, align: 'center', weight: 'bold', font: DISPLAY, color: '#f5ead9' });
  if (pick.purpose === 'upgrade') {
    text(ctx, 'Upgraded cards hit harder and guard better.', W / 2, 118, { size: 15, align: 'center', color: '#cbb9a3' });
  }

  const deck = [...G.player.deck].sort((a, b) => cardDef(a).name.localeCompare(cardDef(b).name));
  const perRow = 7;
  const cw = 148, ch = 208, gapX = 18, gapY = 18;
  const rows = Math.ceil(deck.length / perRow);
  const scale = rows > 2 ? Math.min(1, 430 / (rows * (ch + gapY))) : 1;
  const startX = W / 2 - (perRow * (cw + gapX) * scale) / 2;
  deck.forEach((entry, i) => {
    const col = i % perRow;
    const row = Math.floor(i / perRow);
    const x = startX + col * (cw + gapX) * scale;
    const y = 142 + row * (ch + gapY) * scale;
    const w = cw * scale, h = ch * scale;
    const eligible = pick.purpose === 'view' || pick.purpose === 'remove' || !entry.up;
    const hover = eligible && ui.mouse.x >= x && ui.mouse.x <= x + w && ui.mouse.y >= y && ui.mouse.y <= y + h;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    drawCard(ctx, entry, 0, hover ? -8 / scale : 0, cw, ch, { hover, dim: !eligible });
    ctx.restore();
    if (eligible && pick.purpose !== 'view') {
      ui.buttons.push({ x, y, w, h, action: { type: 'pickedCard', entry } });
    }
  });
  button(ctx, ui, W / 2 - 110, 636, 220, 52, pick.purpose === 'view' ? 'Back' : 'Cancel',
    { type: 'cancelPick' }, { size: 18 });
}

export function drawEnd(ctx, G, ui, won) {
  drawBackdrop(ctx, ui, won ? 0.15 : 0.8);
  if (won) {
    drawPlayer(ctx, W / 2, 430, 250, ui.time, 0);
    text(ctx, 'THE HEART IS SNUFFED', W / 2, 120, { size: 56, align: 'center', weight: 'bold', font: DISPLAY, color: '#ffd94d' });
    text(ctx, 'Ash settles. Somewhere below, rain begins to fall on a mountain that can finally rest.',
      W / 2, 168, { size: 17, align: 'center', color: '#e8ded2' });
  } else {
    drawCreature(ctx, 'heart', W / 2, 470, 360, '#7d2a1e', '#fff3b0', ui.time, 0);
    text(ctx, 'THE MOUNTAIN KEEPS YOU', W / 2, 120, { size: 56, align: 'center', weight: 'bold', font: DISPLAY, color: '#ff8c6b' });
    text(ctx, `You fell on floor ${G.stats.floorsClimbed + 1}. Your sigils scatter into the ash, waiting for the next climber.`,
      W / 2, 168, { size: 17, align: 'center', color: '#e8ded2' });
  }
  const s = G.stats;
  const rows = [
    ['Floors climbed', `${Math.min(16, s.floorsClimbed + (won ? 1 : 0))} / 16`],
    ['Enemies slain', String(s.kills)],
    ['Elites slain', String(s.elitesSlain)],
    ['Cards played', String(s.cardsPlayed)],
    ['Deck size', String(G.player.deck.length)],
    ['Relics held', String(G.player.relics.length)],
    ['Gold earned', String(s.goldEarned)],
  ];
  panel(ctx, W / 2 - 230, 452, 460, 44 + rows.length * 26);
  rows.forEach(([label, value], i) => {
    const y = 482 + i * 26;
    text(ctx, label, W / 2 - 196, y, { size: 16, color: '#cbb9a3' });
    text(ctx, value, W / 2 + 196, y, { size: 16, align: 'right', weight: 'bold' });
  });
  button(ctx, ui, W / 2 - 170, 452 + 58 + rows.length * 26, 340, 60,
    '↻  Climb Again', { type: 'restart' }, { primary: true, size: 22 });
}
