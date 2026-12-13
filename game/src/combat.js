// Combat engine: pure logic, no DOM. Every action returns a list of
// events ({type:'dmg'|'text'|'sfx'|'shake'|'lunge'|'death', ...}) that
// main.js turns into floating numbers, sounds and screen shake.

import { CARDS, cardDef } from './cards.js';
import { ENEMIES, intentText } from './enemies.js';

function spawnEnemy(id) {
  const def = ENEMIES[id];
  return {
    id, name: def.name, kind: def.kind, tint: def.tint, eye: def.eye, scale: def.scale,
    hp: def.hp, maxHp: def.hp, block: 0, burn: 0, vuln: 0, weak: 0,
    strength: 0, thorns: def.startThorns || 0,
    moveIdx: 0, elite: !!def.elite, boss: !!def.boss, dead: false, flash: 0, phase2: false,
  };
}

export function currentMove(enemy) {
  return ENEMIES[enemy.id].moves[enemy.moveIdx % ENEMIES[enemy.id].moves.length];
}
export function intentOf(enemy) {
  const move = currentMove(enemy);
  return { move, text: intentText(move, enemy) };
}

export function startCombat(G, enemyIds) {
  const deck = G.rng.shuffle(G.player.deck.map((c) => ({ ...c })));
  const c = {
    enemies: enemyIds.map(spawnEnemy),
    drawPile: deck, hand: [], discard: [], exhausted: [],
    energy: 3, maxEnergy: 3, turn: 1,
    playerBlock: 0, playerStrength: 0, playerThorns: 0,
    playerWeak: 0, playerVuln: 0,
    powers: { mantle: 0, emberheart: 0, eternal: 0, rebirth: 0 },
    cardsThisTurn: 0, firstAttackUsed: false,
    over: null, nodeType: 'battle',
  };
  const relics = G.player.relics;
  if (relics.includes('emberIdol')) c.playerStrength += 1;
  if (relics.includes('ashCloak')) c.playerBlock += 8;
  if (relics.includes('thornRing')) c.playerThorns += 2;
  G.combat = c;
  drawCards(G, 5 + (relics.includes('kindling') ? 1 : 0));
  return c;
}

export function drawCards(G, n) {
  const c = G.combat;
  for (let i = 0; i < n; i++) {
    if (c.hand.length >= 10) return;
    if (c.drawPile.length === 0) {
      if (c.discard.length === 0) return;
      c.drawPile = G.rng.shuffle(c.discard);
      c.discard = [];
    }
    c.hand.push(c.drawPile.pop());
  }
}

function checkOver(G, events) {
  const c = G.combat;
  if (c.over) return;
  if (c.enemies.every((e) => e.dead)) {
    c.over = 'won';
    events.push({ type: 'sfx', name: 'victory' });
  } else if (G.player.hp <= 0) {
    if (c.powers.rebirth > 0) {
      G.player.hp = c.powers.rebirth;
      c.powers.rebirth = 0;
      events.push({ type: 'text', target: 'player', text: 'REBORN!', color: '#ffd94d' });
      events.push({ type: 'sfx', name: 'heal' });
    } else {
      G.player.hp = 0;
      c.over = 'lost';
      events.push({ type: 'sfx', name: 'defeat' });
    }
  }
}

// Damage from the player to one enemy, through Block. Returns HP lost.
function hitEnemy(G, enemy, raw, events) {
  const c = G.combat;
  let dmg = raw + c.playerStrength;
  if (c.playerWeak > 0) dmg = Math.floor(dmg * 0.75);
  if (enemy.vuln > 0) dmg = Math.floor(dmg * 1.5);
  dmg = Math.max(0, dmg);
  const blocked = Math.min(enemy.block, dmg);
  enemy.block -= blocked;
  const hpLoss = dmg - blocked;
  enemy.hp -= hpLoss;
  enemy.flash = 1;
  events.push({ type: 'dmg', target: enemy, n: hpLoss, blocked });
  if (enemy.hp <= 0 && !enemy.dead) {
    enemy.dead = true;
    enemy.hp = 0;
    G.stats.kills++;
    if (enemy.elite) G.stats.elitesSlain++;
    events.push({ type: 'death', target: enemy });
    events.push({ type: 'sfx', name: 'death' });
  }
  return hpLoss;
}

// Damage from an enemy (or the mountain) to the player, through Block.
function hitPlayer(G, raw, events, source = null) {
  const c = G.combat;
  let dmg = raw;
  if (source && source.weak > 0) dmg = Math.floor(dmg * 0.75);
  if (c.playerVuln > 0) dmg = Math.floor(dmg * 1.5);
  dmg = Math.max(0, dmg);
  const blocked = Math.min(c.playerBlock, dmg);
  c.playerBlock -= blocked;
  const hpLoss = dmg - blocked;
  G.player.hp -= hpLoss;
  G.flash = Math.min(1, G.flash + 0.7);
  events.push({ type: 'dmg', target: 'player', n: hpLoss, blocked });
  if (hpLoss >= 8) events.push({ type: 'shake', n: 7 });
  if (source && c.playerThorns > 0 && !source.dead && dmg > 0) {
    source.hp -= c.playerThorns;
    source.flash = 1;
    events.push({ type: 'text', target: source, text: `Thorns ${c.playerThorns}`, color: '#9be15d' });
    if (source.hp <= 0 && !source.dead) {
      source.dead = true; source.hp = 0; G.stats.kills++;
      events.push({ type: 'death', target: source });
    }
  }
  checkOver(G, events);
  return hpLoss;
}

export function canPlay(G, entry) {
  const c = G.combat;
  return !c.over && cardDef(entry).cost <= c.energy;
}

// Play hand[handIdx] at enemies[targetIdx] (ignored for self/all cards).
export function playCard(G, handIdx, targetIdx) {
  const c = G.combat;
  const entry = c.hand[handIdx];
  if (!entry || c.over) return [];
  const def = cardDef(entry);
  if (def.cost > c.energy) return [];
  const events = [];
  c.energy -= def.cost;
  c.hand.splice(handIdx, 1);
  c.cardsThisTurn++;
  G.stats.cardsPlayed++;

  const targets = def.target === 'all'
    ? c.enemies.filter((e) => !e.dead)
    : def.target === 'enemy'
      ? [c.enemies[targetIdx]].filter((e) => e && !e.dead)
      : [];
  if (def.target === 'enemy' && targets.length === 0) {
    // Target died mid-choice: refund and put the card back.
    c.energy += def.cost;
    c.hand.splice(handIdx, 0, entry);
    c.cardsThisTurn--;
    G.stats.cardsPlayed--;
    return [];
  }

  const warDrum = def.type === 'attack' && !c.firstAttackUsed && G.player.relics.includes('warDrum');
  if (def.type === 'attack') c.firstAttackUsed = true;
  events.push({ type: 'sfx', name: def.type === 'attack' ? 'slash' : def.type === 'power' ? 'power' : 'skill' });

  for (const fx of def.fx) {
    switch (fx.op) {
      case 'dmg': {
        const hits = fx.hits || 1;
        for (const t of targets) {
          for (let h = 0; h < hits && !t.dead; h++) {
            hitEnemy(G, t, fx.n + (warDrum && h === 0 ? 4 : 0), events);
          }
        }
        if (fx.n >= 14) events.push({ type: 'shake', n: 6 });
        break;
      }
      case 'detonate':
        for (const t of targets) {
          const total = fx.base + fx.mult * t.burn;
          t.burn = 0;
          events.push({ type: 'text', target: t, text: 'DETONATE', color: '#ff8c42' });
          events.push({ type: 'shake', n: 5 });
          hitEnemy(G, t, total, events);
        }
        break;
      case 'execute':
        for (const t of targets) hitEnemy(G, t, t.vuln > 0 ? fx.n * 2 : fx.n, events);
        break;
      case 'storm':
        for (const t of targets) hitEnemy(G, t, fx.base + fx.per * (c.cardsThisTurn - 1), events);
        break;
      case 'block':
        c.playerBlock += fx.n;
        events.push({ type: 'text', target: 'player', text: `🛡 ${fx.n}`, color: '#aee6ff' });
        break;
      case 'draw': drawCards(G, fx.n); break;
      case 'energy':
        c.energy += fx.n;
        events.push({ type: 'text', target: 'player', text: `+${fx.n} Energy`, color: '#ffd94d' });
        break;
      case 'burn':
        for (const t of targets) {
          t.burn += fx.n;
          events.push({ type: 'text', target: t, text: `Burn ${t.burn}`, color: '#ff8c42' });
        }
        break;
      case 'vuln':
        for (const t of targets) { t.vuln += fx.n; events.push({ type: 'text', target: t, text: 'Vulnerable', color: '#ff9db0' }); }
        break;
      case 'weak':
        for (const t of targets) { t.weak += fx.n; events.push({ type: 'text', target: t, text: 'Weak', color: '#c9c2b8' }); }
        break;
      case 'strength':
        c.playerStrength += fx.n;
        events.push({ type: 'text', target: 'player', text: `+${fx.n} Strength`, color: '#ffb347' });
        break;
      case 'thorns':
        c.playerThorns += fx.n;
        events.push({ type: 'text', target: 'player', text: `+${fx.n} Thorns`, color: '#9be15d' });
        break;
      case 'heal': {
        const before = G.player.hp;
        G.player.hp = Math.min(G.player.maxHp, G.player.hp + fx.n);
        events.push({ type: 'text', target: 'player', text: `+${G.player.hp - before} HP`, color: '#9be15d' });
        events.push({ type: 'sfx', name: 'heal' });
        break;
      }
      case 'loseHp':
        G.player.hp -= fx.n;
        events.push({ type: 'dmg', target: 'player', n: fx.n, blocked: 0 });
        break;
      case 'power':
        c.powers[fx.id] += fx.n;
        events.push({ type: 'text', target: 'player', text: def.name + '!', color: '#b48ce0' });
        break;
    }
  }

  if (def.type === 'power' || def.exhaust) c.exhausted.push(entry);
  else c.discard.push(entry);
  checkOver(G, events);
  return events;
}

// End the player's turn: enemies act on their announced intents, Burn
// ticks, statuses fade, then a fresh hand is drawn.
export function endTurn(G) {
  const c = G.combat;
  if (c.over) return [];
  const events = [];
  c.discard.push(...c.hand);
  c.hand = [];
  if (c.playerWeak > 0) c.playerWeak--;
  if (c.playerVuln > 0) c.playerVuln--;

  for (const enemy of c.enemies) {
    if (enemy.dead || c.over) continue;
    const move = currentMove(enemy);
    enemy.moveIdx++;
    enemy.block = 0;
    events.push({ type: 'lunge', target: enemy });
    switch (move.kind) {
      case 'attack': {
        const hits = move.hits || 1;
        for (let h = 0; h < hits && !c.over; h++) {
          hitPlayer(G, move.n + enemy.strength, events, enemy);
        }
        if (move.weak) c.playerWeak += move.weak;
        events.push({ type: 'sfx', name: 'hurt' });
        break;
      }
      case 'defend':
        enemy.block += move.n;
        events.push({ type: 'text', target: enemy, text: `🛡 ${move.n}`, color: '#aee6ff' });
        break;
      case 'buff':
        if (move.strength) enemy.strength += move.strength;
        if (move.thorns) enemy.thorns += move.thorns;
        events.push({ type: 'text', target: enemy, text: move.strength ? `+${move.strength} Str` : `+${move.thorns} Thorns`, color: '#ffb347' });
        events.push({ type: 'sfx', name: 'power' });
        break;
      case 'debuff':
        if (move.weak) c.playerWeak += move.weak;
        if (move.vuln) c.playerVuln += move.vuln;
        events.push({ type: 'text', target: 'player', text: move.weak ? 'Weak!' : 'Vulnerable!', color: '#ff9db0' });
        break;
      case 'heal':
        enemy.hp = Math.min(enemy.maxHp, enemy.hp + move.n);
        events.push({ type: 'text', target: enemy, text: `+${move.n} HP`, color: '#9be15d' });
        break;
      case 'summon':
        if (c.enemies.filter((e) => !e.dead).length < 3) {
          const minion = spawnEnemy(move.id);
          c.enemies.push(minion);
          events.push({ type: 'text', target: minion, text: 'Summoned!', color: '#b48ce0' });
        } else {
          enemy.strength += 2;
          events.push({ type: 'text', target: enemy, text: '+2 Str', color: '#ffb347' });
        }
        break;
    }
    // The Cinderheart cracks open at half health.
    if (enemy.boss && !enemy.phase2 && enemy.hp <= enemy.maxHp / 2 && !enemy.dead) {
      enemy.phase2 = true;
      enemy.strength += 3;
      events.push({ type: 'text', target: enemy, text: 'THE HEART CRACKS!', color: '#ff5e4d' });
      events.push({ type: 'shake', n: 10 });
      events.push({ type: 'sfx', name: 'roar' });
    }
    checkOver(G, events);
  }
  if (c.over) return events;

  // Burn ticks after enemies act; then it smoulders down by one.
  for (const enemy of c.enemies) {
    if (enemy.dead) continue;
    if (enemy.vuln > 0) enemy.vuln--;
    if (enemy.weak > 0) enemy.weak--;
    if (enemy.burn <= 0) continue;
    enemy.hp -= enemy.burn;
    enemy.flash = 1;
    events.push({ type: 'dmg', target: enemy, n: enemy.burn, blocked: 0, burn: true });
    enemy.burn = Math.max(0, enemy.burn - 1);
    if (enemy.hp <= 0 && !enemy.dead) {
      enemy.dead = true; enemy.hp = 0; G.stats.kills++;
      if (enemy.elite) G.stats.elitesSlain++;
      events.push({ type: 'death', target: enemy });
      events.push({ type: 'sfx', name: 'death' });
    }
  }
  checkOver(G, events);
  if (c.over) return events;

  // New player turn.
  c.turn++;
  c.cardsThisTurn = 0;
  c.playerBlock = 0;
  c.energy = c.maxEnergy + c.powers.eternal;
  if (c.powers.mantle > 0) c.playerBlock += c.powers.mantle;
  if (c.powers.emberheart > 0) {
    for (const enemy of c.enemies) {
      if (enemy.dead) continue;
      enemy.burn += c.powers.emberheart;
      events.push({ type: 'text', target: enemy, text: `Burn ${enemy.burn}`, color: '#ff8c42' });
    }
  }
  drawCards(G, 5);
  events.push({ type: 'sfx', name: 'draw' });
  return events;
}

export { CARDS };
