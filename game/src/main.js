// Ashfall Sigils — bootstrap, input and the screen state machine.
// Screens: title → map → combat / rest / shop / event / treasure →
// reward → map … → victory or defeat at the Cinderheart.

import { cardDef, rollCardRewards, CARDS } from './cards.js';
import { startCombat, playCard, endTurn, canPlay } from './combat.js';
import { encounterFor } from './enemies.js';
import { EVENTS, rollRelic } from './items.js';
import { newRun, nodeById, gainGold, heal } from './state.js';
import { W, H, PLAYER_POS, drawCombat, enemyLayout } from './render.js';
import {
  drawTitle, drawMap, drawReward, drawRest, drawShop,
  drawEvent, drawTreasure, drawPickCard, drawEnd,
} from './screens.js';
import { initAudio, sfx, toggleMute, isMuted } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const params = new URLSearchParams(location.search);
const seedParam = Number(params.get('seed'));
let G = newRun(Number.isFinite(seedParam) && seedParam > 0 ? seedParam : (Date.now() % 100000) + 1);

const ui = {
  mouse: { x: -100, y: -100 },
  buttons: [],
  cardRects: [],
  enemyRects: [],
  hoverCard: null,
  selected: null,
  floaters: [],
  particles: [],
  lunges: new Map(),
  playerLunge: 0,
  tooltip: null,
  muted: false,
  busyUntil: 0,
  time: 0,
  motes: Array.from({ length: 90 }, (_, i) => ({
    x: (i * 173) % W, y: (i * 269) % H,
    r: 0.8 + (i % 5) * 0.45, a: 0.14 + (i % 7) * 0.05,
    drift: 6 + (i % 5) * 3, fall: 9 + (i % 6) * 4,
  })),
};
window.__game = { get G() { return G; }, ui };

// ---- layout / scaling ----------------------------------------------------
let scale = 1, offsetX = 0, offsetY = 0;
function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = innerWidth * dpr;
  canvas.height = innerHeight * dpr;
  scale = Math.min(canvas.width / W, canvas.height / H);
  offsetX = (canvas.width - W * scale) / 2;
  offsetY = (canvas.height - H * scale) / 2;
}
addEventListener('resize', resize);
resize();

function toGame(ev) {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  return {
    x: (ev.clientX * dpr - offsetX) / scale,
    y: (ev.clientY * dpr - offsetY) / scale,
  };
}

// ---- effects from combat events ------------------------------------------
function spawnFloater(x, y, textStr, color, size = 26, delay = 0) {
  ui.floaters.push({ x, y, text: textStr, color, size, age: -delay, life: 1.15 });
}
function burst(x, y, color, n = 14) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = 40 + Math.random() * 150;
    ui.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 70,
      r: 1.6 + Math.random() * 2.6, color, age: 0, life: 0.55 + Math.random() * 0.4,
    });
  }
}

function applyEvents(events, stagger = 0) {
  const layout = G.combat ? enemyLayout(G.combat.enemies) : new Map();
  let delay = 0;
  for (const ev of events) {
    if (ev.type === 'sfx') { sfx(ev.name); continue; }
    if (ev.type === 'shake') { G.shake = Math.max(G.shake, ev.n); continue; }
    if (ev.type === 'lunge') { ui.lunges.set(ev.target, 1); delay += stagger; continue; }
    const pos = ev.target === 'player'
      ? { x: PLAYER_POS.x, y: PLAYER_POS.y - 190 }
      : layout.get(ev.target);
    if (!pos) continue;
    const fx = pos.x + (Math.random() * 36 - 18);
    const fy = ev.target === 'player' ? pos.y : pos.y - pos.s * 0.72;
    if (ev.type === 'dmg') {
      if (ev.n > 0) {
        spawnFloater(fx, fy, `-${ev.n}`, ev.burn ? '#ff8c42' : ev.target === 'player' ? '#ff6b5e' : '#ffe9a8',
          ev.n >= 14 ? 40 : 28, delay);
        burst(fx, fy + 30, ev.burn ? '#ff8c42' : '#ffb347', ev.n >= 14 ? 22 : 12);
      } else if (ev.blocked > 0) {
        spawnFloater(fx, fy, 'Blocked', '#aee6ff', 20, delay);
        sfx('block');
      }
    } else if (ev.type === 'text') {
      spawnFloater(fx, fy - 26, ev.text, ev.color, 21, delay);
    } else if (ev.type === 'death') {
      burst(pos.x, pos.y - pos.s * 0.45, '#ff8c42', 30);
      spawnFloater(pos.x, pos.y - pos.s * 0.8, 'SLAIN', '#ffd94d', 30, delay);
    }
  }
}

// ---- run flow --------------------------------------------------------------
function announce(msg) { statusEl.textContent = msg; }

function enterNode(id) {
  const node = nodeById(G, id);
  G.atNode = id;
  G.visited.add(id);
  G.stats.floorsClimbed = node.floor;
  ui.selected = null;
  sfx('select');
  if (node.type === 'battle' || node.type === 'elite' || node.type === 'boss') {
    const enemies = encounterFor(G.rng, node.floor, node.type);
    startCombat(G, enemies);
    G.combat.nodeType = node.type;
    G.screen = 'combat';
    announce(`Combat: ${G.combat.enemies.map((e) => e.name).join(', ')}`);
  } else if (node.type === 'rest') {
    G.screen = 'rest';
  } else if (node.type === 'shop') {
    const tier = node.floor > 9 ? 1 : 0;
    G.shop = {
      cards: rollCardRewards(G.rng, tier).concat(rollCardRewards(G.rng, tier).slice(0, 2))
        .map((entry) => ({
          entry,
          price: Math.round(({ common: 48, uncommon: 74, rare: 148 }[CARDS[entry.id].rarity]) * (0.9 + G.rng.next() * 0.25)),
          sold: false,
        })),
      relic: (() => {
        const id2 = rollRelic(G.rng, G.player.relics);
        return id2 ? { id: id2, price: 165, sold: false } : null;
      })(),
      removePrice: 75,
    };
    G.screen = 'shop';
  } else if (node.type === 'event') {
    G.event = G.rng.pick(EVENTS);
    G.screen = 'event';
  } else if (node.type === 'treasure') {
    const relic = rollRelic(G.rng, G.player.relics);
    G.reward = { gold: gainGold(G, G.rng.int(35, 65)), relic, choices: [] };
    if (relic) grantRelic(relic);
    G.screen = 'treasure';
  }
}

function grantRelic(id) {
  G.player.relics.push(id);
  if (id === 'ironHeart') { G.player.maxHp += 12; heal(G, 12); }
}

function combatWon() {
  const nodeType = G.combat.nodeType;
  if (nodeType === 'boss') {
    G.screen = 'victory';
    announce('Victory! The Cinderheart is snuffed.');
    return;
  }
  if (G.player.relics.includes('bloodVial')) heal(G, 2);
  const gold = gainGold(G, nodeType === 'elite' ? G.rng.int(55, 80) : G.rng.int(18, 38));
  let relic = null;
  if (nodeType === 'elite') {
    relic = rollRelic(G.rng, G.player.relics);
    if (relic) grantRelic(relic);
  }
  const tier = nodeType === 'elite' ? 1 : G.stats.floorsClimbed > 9 ? 1 : 0;
  let choices = rollCardRewards(G.rng, tier);
  if (G.player.relics.includes('deepPockets')) {
    const extra = rollCardRewards(G.rng, tier).find((c) => !choices.some((x) => x.id === c.id));
    if (extra) choices.push(extra);
  }
  if (G.player.relics.includes('luckyFlint') && !choices.some((c) => CARDS[c.id].rarity === 'rare') && G.rng.chance(0.5)) {
    const rares = Object.keys(CARDS).filter((id) => CARDS[id].rarity === 'rare');
    choices[choices.length - 1] = { id: G.rng.pick(rares), up: false };
  }
  G.reward = {
    title: nodeType === 'elite' ? 'Elite Slain!' : 'Victory!',
    gold, relic, choices,
  };
  G.screen = 'reward';
  announce('Combat won. Choose a card reward.');
}

function afterCombatCheck() {
  if (!G.combat || !G.combat.over) return;
  if (G.combat.over === 'won') {
    ui.busyUntil = performance.now() + 650;
    setTimeout(() => { if (G.screen === 'combat') combatWon(); }, 680);
  } else {
    ui.busyUntil = performance.now() + 650;
    setTimeout(() => { if (G.screen === 'combat') G.screen = 'defeat'; }, 680);
  }
}

function tryPlayCard(handIdx, targetIdx = null) {
  const c = G.combat;
  const entry = c.hand[handIdx];
  if (!entry || !canPlay(G, entry)) { sfx('click'); return; }
  const def = cardDef(entry);
  if (def.target === 'enemy' && targetIdx === null) {
    const alive = c.enemies.map((e, i) => (e.dead ? -1 : i)).filter((i) => i >= 0);
    if (alive.length === 1) targetIdx = alive[0];
    else {
      ui.selected = ui.selected === handIdx ? null : handIdx;
      sfx('select');
      return;
    }
  }
  ui.selected = null;
  ui.playerLunge = def.type === 'attack' ? 1 : 0.4;
  applyEvents(playCard(G, handIdx, targetIdx));
  afterCombatCheck();
}

function doEndTurn() {
  if (G.screen !== 'combat' || G.combat.over) return;
  ui.selected = null;
  ui.busyUntil = performance.now() + 420;
  applyEvents(endTurn(G), 0.16);
  afterCombatCheck();
}

// ---- actions ---------------------------------------------------------------
function handleAction(action) {
  initAudio();
  switch (action.type) {
    case 'start':
      G.screen = 'map';
      sfx('select');
      announce('Choose a room on the map.');
      break;
    case 'restart': {
      const seed = (Date.now() % 100000) + 1;
      G = newRun(seed);
      G.screen = 'map';
      ui.floaters = []; ui.particles = []; ui.selected = null;
      break;
    }
    case 'enterNode': enterNode(action.id); break;
    case 'endTurn': doEndTurn(); break;
    case 'takeCard': {
      const entry = G.reward.choices[action.idx];
      G.player.deck.push(entry);
      sfx('coin');
      G.screen = 'map';
      announce(`${cardDef(entry).name} added to your deck.`);
      break;
    }
    case 'skipCard': G.screen = 'map'; sfx('click'); break;
    case 'restHeal':
      heal(G, Math.round(G.player.maxHp * 0.3));
      sfx('heal');
      G.screen = 'map';
      break;
    case 'restUpgrade':
      G.pickCard = { purpose: 'upgrade', returnTo: 'map' };
      G.screen = 'pick';
      break;
    case 'viewDeck':
      G.pickCard = { purpose: 'view', returnTo: 'map' };
      G.screen = 'pick';
      break;
    case 'pickedCard': {
      const entry = action.entry;
      if (G.pickCard.purpose === 'upgrade') {
        entry.up = true;
        sfx('power');
        announce(`${cardDef(entry).name} upgraded.`);
        G.screen = 'map';
      } else if (G.pickCard.purpose === 'remove') {
        G.player.deck.splice(G.player.deck.indexOf(entry), 1);
        sfx('coin');
        G.screen = 'shop';
      }
      break;
    }
    case 'cancelPick':
      G.screen = G.pickCard.returnTo;
      break;
    case 'buyCard': {
      const item = G.shop.cards[action.idx];
      if (G.player.gold >= item.price && !item.sold) {
        G.player.gold -= item.price;
        item.sold = true;
        G.player.deck.push(item.entry);
        sfx('coin');
      }
      break;
    }
    case 'buyRelic': {
      const r = G.shop.relic;
      if (r && !r.sold && G.player.gold >= r.price) {
        G.player.gold -= r.price;
        r.sold = true;
        grantRelic(r.id);
        sfx('power');
      }
      break;
    }
    case 'buyRemove':
      if (G.player.gold >= G.shop.removePrice) {
        G.player.gold -= G.shop.removePrice;
        G.shop.removePrice += 25;
        G.pickCard = { purpose: 'remove', returnTo: 'shop' };
        G.screen = 'pick';
      }
      break;
    case 'leaveShop': G.screen = 'map'; sfx('click'); break;
    case 'takeTreasure': G.screen = 'map'; sfx('coin'); break;
    case 'eventChoice': {
      const fx = G.event.choices[action.idx].fx;
      applyEventFx(fx);
      break;
    }
    case 'noop': break;
  }
}

function applyEventFx(fx) {
  const p = G.player;
  switch (fx) {
    case 'shrineRelic': {
      p.hp = Math.max(1, p.hp - 8);
      const relic = rollRelic(G.rng, p.relics);
      if (relic) { grantRelic(relic); announce(`Gained relic: ${relic}`); }
      sfx('power');
      break;
    }
    case 'heal12': heal(G, 12); sfx('heal'); break;
    case 'heal18': heal(G, 18); sfx('heal'); break;
    case 'upgradeRandom': {
      const options = p.deck.filter((c) => !c.up);
      if (options.length) { G.rng.pick(options).up = true; sfx('power'); }
      break;
    }
    case 'gold60': gainGold(G, 60); sfx('coin'); break;
    case 'gold40': gainGold(G, 40); sfx('coin'); break;
    case 'gold75': gainGold(G, 75); sfx('coin'); break;
    case 'gamble':
      if (p.gold >= 50) {
        p.gold -= 50;
        if (G.rng.chance(0.5)) { gainGold(G, 110); sfx('coin'); announce('The stones favour you: +110 gold.'); }
        else { sfx('defeat'); announce('The mountain takes your coin.'); }
      }
      break;
    case 'rareCard': {
      const rares = Object.keys(CARDS).filter((id) => CARDS[id].rarity === 'rare');
      const id = G.rng.pick(rares);
      p.deck.push({ id, up: false });
      sfx('power');
      announce(`Learned ${CARDS[id].name}.`);
      break;
    }
    default: sfx('click');
  }
  G.screen = 'map';
}

// ---- input -----------------------------------------------------------------
canvas.addEventListener('pointermove', (ev) => {
  ui.mouse = toGame(ev);
  ui.hoverCard = null;
  if (G.screen === 'combat') {
    for (const rect of ui.cardRects) {
      if (ui.mouse.x >= rect.x && ui.mouse.x <= rect.x + rect.w &&
          ui.mouse.y >= rect.y && ui.mouse.y <= rect.y + rect.h) {
        ui.hoverCard = rect.idx;
      }
    }
  }
});

canvas.addEventListener('pointerdown', (ev) => {
  initAudio();
  ui.mouse = toGame(ev);
  if (performance.now() < ui.busyUntil) return;
  const { x, y } = ui.mouse;

  if (G.screen === 'combat') {
    // Enemy target first when a card is selected
    if (ui.selected !== null) {
      for (const rect of ui.enemyRects) {
        if (x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h) {
          tryPlayCard(ui.selected, rect.idx);
          return;
        }
      }
    }
    for (const rect of ui.cardRects) {
      if (x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h) {
        if (ui.selected === rect.idx) ui.selected = null;
        else tryPlayCard(rect.idx);
        return;
      }
    }
  }
  // Buttons last drawn are on top
  for (let i = ui.buttons.length - 1; i >= 0; i--) {
    const b = ui.buttons[i];
    if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
      handleAction(b.action);
      return;
    }
  }
  if (G.screen === 'combat') ui.selected = null;
});

addEventListener('keydown', (ev) => {
  initAudio();
  const key = ev.key.toLowerCase();
  if (key === 'm') { ui.muted = toggleMute(); return; }
  if (performance.now() < ui.busyUntil) return;
  if (G.screen === 'title' && (key === 'enter' || key === ' ')) { handleAction({ type: 'start' }); return; }
  if (G.screen !== 'combat') return;
  if (key === 'escape') ui.selected = null;
  else if (key === 'e' || key === 'enter' || key === ' ') { ev.preventDefault(); doEndTurn(); }
  else if (/^[1-9]$/.test(key)) {
    const idx = Number(key) - 1;
    if (idx < G.combat.hand.length) tryPlayCard(idx);
  }
});

// ---- screenshot staging ------------------------------------------------------
// ?shot=combat|map|boss|reward&seed=N stages a rich mid-run moment so the
// entry screenshots show the real game at its best.
function stageShot(kind) {
  G.player.hp = 54;
  G.player.gold = 187;
  G.player.relics = ['emberIdol', 'ashCloak', 'kindling'];
  G.player.deck.push(
    { id: 'wildfire', up: false }, { id: 'detonate', up: true },
    { id: 'veil', up: false }, { id: 'anvil', up: false },
    { id: 'mantle', up: false }, { id: 'twin', up: true },
  );
  G.stats.floorsClimbed = 8;
  G.stats.kills = 11;
  if (kind === 'map') {
    // Walk a plausible path up the mountain
    let node = G.map.rows[0].find((n) => n.present);
    for (let f = 0; f < 7 && node; f++) {
      G.visited.add(node.id);
      G.atNode = node.id;
      const nexts = node.next.filter((id) => id !== 'boss');
      node = nexts.length ? nodeById(G, nexts[Math.min(1, nexts.length - 1)]) : null;
    }
    G.stats.floorsClimbed = 6;
    G.screen = 'map';
  } else if (kind === 'reward') {
    G.reward = {
      title: 'Elite Slain!', gold: 72, relic: 'warDrum',
      choices: [{ id: 'emberheart', up: false }, { id: 'detonate', up: false }, { id: 'execution', up: false }],
    };
    G.player.relics.push('warDrum');
    G.screen = 'reward';
  } else {
    const enemies = kind === 'boss' ? ['cinderheart', 'imp'] : ['golem', 'cultist'];
    startCombat(G, enemies);
    G.combat.nodeType = kind === 'boss' ? 'boss' : 'battle';
    G.combat.turn = 3;
    G.combat.enemies[0].hp = Math.round(G.combat.enemies[0].maxHp * 0.62);
    G.combat.enemies[0].burn = 4;
    G.combat.enemies[0].vuln = 1;
    if (G.combat.enemies[1]) G.combat.enemies[1].hp = Math.round(G.combat.enemies[1].maxHp * 0.8);
    G.combat.playerBlock = 11;
    G.combat.playerStrength = 2;
    G.combat.powers.mantle = 3;
    G.combat.energy = 2;
    G.combat.hand = [
      { id: 'detonate', up: true }, { id: 'wildfire', up: false },
      { id: 'veil', up: false }, { id: 'jab', up: false }, { id: 'guard', up: true },
    ];
    G.screen = 'combat';
  }
}
const shot = params.get('shot');
if (shot) stageShot(shot);

// ---- frame loop --------------------------------------------------------------
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  ui.time += dt;
  ui.buttons = [];
  ui.tooltip = null;

  for (const f of ui.floaters) f.age += dt;
  ui.floaters = ui.floaters.filter((f) => f.age < f.life);
  for (const p of ui.particles) p.age += dt;
  ui.particles = ui.particles.filter((p) => p.age < p.life);
  for (const [enemy, v] of ui.lunges) {
    const nv = v - dt * 2.4;
    if (nv <= 0) ui.lunges.delete(enemy); else ui.lunges.set(enemy, nv);
  }
  ui.playerLunge = Math.max(0, ui.playerLunge - dt * 2.6);
  G.shake = Math.max(0, G.shake - dt * 26);

  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#120d0e';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  const shakeX = G.shake ? (Math.random() - 0.5) * G.shake : 0;
  const shakeY = G.shake ? (Math.random() - 0.5) * G.shake : 0;
  ctx.setTransform(scale, 0, 0, scale, offsetX + shakeX * scale, offsetY + shakeY * scale);
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, W, H);
  ctx.clip();

  switch (G.screen) {
    case 'title': drawTitle(ctx, G, ui); break;
    case 'map': drawMap(ctx, G, ui); break;
    case 'combat': drawCombat(ctx, G, ui); break;
    case 'reward': drawReward(ctx, G, ui); break;
    case 'rest': drawRest(ctx, G, ui); break;
    case 'shop': drawShop(ctx, G, ui); break;
    case 'event': drawEvent(ctx, G, ui); break;
    case 'treasure': drawTreasure(ctx, G, ui); break;
    case 'pick': drawPickCard(ctx, G, ui); break;
    case 'victory': drawEnd(ctx, G, ui, true); break;
    case 'defeat': drawEnd(ctx, G, ui, false); break;
  }
  ctx.restore();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
