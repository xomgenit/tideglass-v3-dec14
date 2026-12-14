// TIDEGLASS BANNER engine: pure turn-based tactics logic (no DOM), so a
// headless bot can play whole missions in tests. THE TWIST: every kill and
// every round feeds the flood clock; when it fills, the flood level rises
// and every tile below that height drowns — units standing there are hurt
// and slowed. High ground is safety. Killing faster floods faster.

import { CLASSES, ABILITIES, ENEMIES, BOONS } from "./data.js";
import { MISSIONS, missionByIndex, randomSkirmish } from "./campaign.js";

export const GRID_W = 10, GRID_H = 7;
let nextId = 1;

export function makeHero(classId, x, y, boons = []) {
  const c = CLASSES.find((k) => k.id === classId) || CLASSES[0];
  const u = { id: nextId++, side: "hero", kind: c.id, name: c.name, glyph: c.glyph, color: c.color,
    x, y, hp: c.hp, maxHp: c.hp, move: c.move, range: c.range, dmg: c.dmg, armor: c.armor,
    speed: c.speed, abilities: [...c.abilities], acted: false, moved: false, cd: {}, shield: 0,
    slow: 0, burn: 0, mark: 0, buff: 0, frozenSafe: false, ai: "hero" };
  if (boons.includes("banner_cloth")) u.dmg += 2;
  if (boons.includes("stone_skin")) u.armor += 2;
  if (boons.includes("tide_shield")) u.shield += 8;
  return u;
}

export function makeEnemy(kind, x, y, scale = 1) {
  const e = ENEMIES[kind] || ENEMIES.minnow;
  return { id: nextId++, side: "enemy", kind, name: e.name, glyph: e.glyph, color: e.color,
    x, y, hp: Math.round(e.hp * scale), maxHp: Math.round(e.hp * scale), move: e.move,
    range: e.range, dmg: e.dmg, armor: e.armor, speed: e.speed, abilities: [], acted: false,
    moved: false, cd: {}, shield: 0, slow: 0, burn: 0, mark: 0, buff: 0, ai: e.ai, phase: 1 };
}

export function createBattle(opts = {}) {
  const mode = opts.mode || "campaign";
  const mission = opts.mission || (mode === "skirmish" || mode === "endless" ? randomSkirmish(opts.seed || 7)
    : mode === "bossrush" ? { ...MISSIONS[9], name: "BOSS RUSH", enemies: [["captain", 8, 2], ["tyrant", 8, 4], ["mender", 9, 3]] }
    : mode === "puzzle" ? { ...MISSIONS[4], name: "FLOOD PUZZLE — win in 3 rounds!", enemies: [["bomber", 6, 3], ["brute", 7, 3], ["minnow", 7, 2], ["minnow", 7, 4]] }
    : missionByIndex(opts.missionIndex || 0));
  const boons = opts.boons || [];
  const squadIds = opts.squad || ["banneret", "tidecaller", "harpooner", "warden", "lantern"];
  const spots = [[1, 1], [1, 3], [1, 5], [2, 2], [2, 4]];
  const units = squadIds.map((id, i) => makeHero(id, spots[i][0], spots[i][1], boons));
  for (const [kind, x, y] of mission.enemies) units.push(makeEnemy(kind, x, y, opts.scale || 1));
  const state = {
    mode, missionName: mission.name, goal: mission.goal, missionIndex: opts.missionIndex || 0,
    heights: mission.heights.map((r) => [...r].map(Number)),
    cover: mission.cover.map((r) => [...r]),
    ice: Array.from({ length: GRID_H }, () => Array(GRID_W).fill(false)),
    units, round: 1, phase: "hero", flood: mission.floodStart || 1, floodProgress: 0,
    floodNeed: 4 + (boons.includes("slow_tide") ? 2 : 0), floodFrozen: 0,
    boons: [...boons], log: [`${mission.name} — ${mission.goal}`], kills: 0, drownKills: 0,
    wave: 1, over: false, won: false, undoStack: [], secondWindUsed: false, seed: opts.seed || 7,
  };
  log(state, `Flood level ${state.flood}: tiles below height ${state.flood} are UNDERWATER.`);
  return state;
}

export function log(state, msg) { state.log.push(msg); if (state.log.length > 60) state.log.shift(); }
export function heightAt(state, x, y) { return state.heights[y][x]; }
export function isDrowned(state, x, y) { return heightAt(state, x, y) < state.flood && !state.ice[y][x]; }
export function unitAt(state, x, y) { return state.units.find((u) => u.hp > 0 && u.x === x && u.y === y); }
export function heroes(state) { return state.units.filter((u) => u.side === "hero" && u.hp > 0); }
export function enemies(state) { return state.units.filter((u) => u.side === "enemy" && u.hp > 0); }
export function dist(a, b) { return Math.abs(a.x - b.x) + Math.abs(a.y - b.y); }
export function turnOrder(state) {
  return state.units.filter((u) => u.hp > 0).sort((a, b) => b.speed - a.speed || a.id - b.id);
}

export function moveCost(state, unit, x, y) {
  let cost = 1;
  if (heightAt(state, x, y) > heightAt(state, unit.x, unit.y) && !state.boons.includes("high_boots")) cost += 1;
  if (isDrowned(state, x, y)) cost += 2; // wading through floodwater is slow
  if (state.cover[y][x] !== ".") cost += 1;
  return cost;
}

// Dijkstra over the grid: where can this unit actually walk this turn?
export function legalMoves(state, unit) {
  const budget = unit.slow > 0 ? 1 : unit.move + (unit.buffMove || 0);
  const best = new Map([[`${unit.x},${unit.y}`, 0]]);
  const queue = [[unit.x, unit.y, 0]];
  const out = [];
  while (queue.length) {
    queue.sort((a, b) => a[2] - b[2]);
    const [x, y, c] = queue.shift();
    if (c > (best.get(`${x},${y}`) ?? 99)) continue;
    if (!(x === unit.x && y === unit.y)) out.push({ x, y, cost: c });
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= GRID_W || ny >= GRID_H) continue;
      const occ = unitAt(state, nx, ny);
      if (occ && occ.side !== unit.side) continue; // cannot walk through enemies
      if (occ && occ.side === unit.side && !(nx === unit.x && ny === unit.y)) {
        // may pass through allies but not stop on them (handled below)
      }
      const nc = c + moveCost(state, unit, nx, ny);
      if (nc > budget) continue;
      if (nc < (best.get(`${nx},${ny}`) ?? 99)) { best.set(`${nx},${ny}`, nc); queue.push([nx, ny, nc]); }
    }
  }
  return out.filter((m) => !unitAt(state, m.x, m.y));
}

export function attackTargets(state, unit) {
  return state.units.filter((u) => u.hp > 0 && u.side !== unit.side && dist(unit, u) <= unit.range);
}

// Damage forecast: height, cover, armor, mark, buffs — shown before you commit.
export function forecast(state, attacker, defender, power = null) {
  let dmg = power ?? attacker.dmg;
  dmg += attacker.buff || 0;
  const hDiff = heightAt(state, attacker.x, attacker.y) - heightAt(state, defender.x, defender.y);
  if (hDiff > 0) dmg += 2 + (state.boons.includes("glass_blades") && attacker.side === "hero" ? 4 : 0);
  if (hDiff < 0) dmg -= 2;
  let coverNote = "";
  if (state.cover[defender.y][defender.x] !== "." && !defender.mark) { dmg -= 3; coverNote = "cover -3"; }
  if (defender.mark) dmg += 4;
  if (attacker.side === "hero" && heroes(state).length === 1 && state.boons.includes("last_banner")) dmg *= 2;
  dmg = Math.max(1, dmg - defender.armor);
  const shielded = Math.min(defender.shield, dmg);
  const hpLoss = dmg - shielded;
  const kills = hpLoss >= defender.hp;
  let counter = 0;
  if (!kills && dist(attacker, defender) <= defender.range) {
    counter = Math.max(1, Math.floor(defender.dmg / 2) - attacker.armor);
  }
  return { dmg, hpLoss, shielded, kills, counter, coverNote,
    heightNote: hDiff > 0 ? "high ground +2" : hDiff < 0 ? "uphill -2" : "" };
}

export function snapshot(state) {
  const copy = JSON.parse(JSON.stringify({ ...state, undoStack: [] }));
  state.undoStack.push(copy);
  if (state.undoStack.length > 30) state.undoStack.shift();
}
export function undo(state) {
  const prev = state.undoStack.pop();
  if (!prev) return false;
  const stack = state.undoStack;
  Object.assign(state, prev); state.undoStack = stack;
  log(state, "Undone. The tide forgives one mistake.");
  return true;
}

function hurt(state, unit, amount, source) {
  if (unit.hp <= 0) return;
  const absorbed = Math.min(unit.shield, amount);
  unit.shield -= absorbed;
  unit.hp -= (amount - absorbed);
  if (unit.hp <= 0) onDeath(state, unit, source);
}

function onDeath(state, unit, source) {
  unit.hp = 0;
  if (unit.side === "hero" && state.boons.includes("second_wind") && !state.secondWindUsed) {
    state.secondWindUsed = true; unit.hp = 1;
    log(state, `SECOND WIND! ${unit.name} rises at 1 HP!`);
    return;
  }
  log(state, `${unit.name} ${source === "flood" ? "DROWNS" : "falls"}!`);
  if (unit.kind === "bomber") {
    log(state, "Powder Crab EXPLODES!");
    for (const u of [...state.units]) if (u.hp > 0 && u !== unit && dist(u, unit) <= 1) hurt(state, u, 8, "blast");
  }
  if (unit.side === "enemy") {
    state.kills++;
    if (source === "flood") state.drownKills++;
    feedFlood(state, 2 + (state.boons.includes("swift_tide") ? 1 : 0), "kill");
  }
  checkEnd(state);
}

// THE FLOOD CLOCK: kills and rounds fill it; full = the water rises.
export function feedFlood(state, amount, why) {
  if (state.floodFrozen > 0 && why !== "boss") { log(state, "Still Water holds the flood clock."); return; }
  state.floodProgress += amount;
  while (state.floodProgress >= state.floodNeed && state.flood < 4) {
    state.floodProgress -= state.floodNeed;
    riseFlood(state);
  }
  if (state.flood >= 4) state.floodProgress = 0;
}

export function riseFlood(state) {
  state.flood++;
  log(state, `🌊 THE FLOOD RISES TO LEVEL ${state.flood}! Height ${state.flood - 1} ground DROWNS!`);
  for (const u of [...state.units]) {
    if (u.hp <= 0) continue;
    if (isDrowned(state, u.x, u.y)) {
      let dmg = 5 + state.flood * 2;
      if (u.side === "hero" && state.boons.includes("gills")) dmg = Math.ceil(dmg / 2);
      if (u.floodSafe) { log(state, `${u.name} holds the high banner — flood cannot hurt them.`); continue; }
      log(state, `${u.name} is caught in the flood: ${dmg} damage and slowed!`);
      u.slow = Math.max(u.slow, 1);
      hurt(state, u, dmg, "flood");
    } else if (u.side === "hero" && state.boons.includes("flood_feast")) {
      u.hp = Math.min(u.maxHp, u.hp + 4);
    }
  }
  checkEnd(state);
}

export function doMove(state, unit, x, y) {
  if (unit.moved || unit.acted) return false;
  if (!legalMoves(state, unit).some((m) => m.x === x && m.y === y)) return false;
  unit.x = x; unit.y = y; unit.moved = true;
  if (isDrowned(state, x, y)) log(state, `${unit.name} wades into floodwater (height ${heightAt(state, x, y)} < flood ${state.flood}).`);
  return true;
}

export function doAttack(state, attacker, defender) {
  if (attacker.acted || dist(attacker, defender) > attacker.range) return null;
  const f = forecast(state, attacker, defender);
  attacker.acted = true;
  log(state, `${attacker.name} hits ${defender.name} for ${f.dmg}${f.kills ? " — KILL! The flood stirs (+2)" : ""}.`);
  hurt(state, defender, f.dmg, "attack");
  if (defender.hp > 0 && f.counter > 0) {
    log(state, `${defender.name} counterattacks for ${f.counter}.`);
    hurt(state, attacker, f.counter, "counter");
  }
  if (attacker.kind === "drainer" && attacker.hp > 0) {
    attacker.hp = Math.min(attacker.maxHp, attacker.hp + 3);
    feedFlood(state, 1, "drainer");
  }
  checkEnd(state);
  return f;
}

export function abilityReady(state, unit, abilityId) {
  return (unit.cd[abilityId] || 0) <= 0 && !unit.acted;
}

export function doAbility(state, unit, abilityId, target = null) {
  const ab = ABILITIES[abilityId];
  if (!ab || !abilityReady(state, unit, abilityId)) return false;
  const cdCut = state.boons.includes("deep_pockets") && unit.side === "hero" ? 1 : 0;
  unit.cd[abilityId] = Math.max(1, ab.cd - cdCut);
  unit.acted = true;
  log(state, `${unit.name}: ${ab.name}!`);
  const foesNear = (r) => enemies(state).filter((e) => dist(unit, e) <= r);
  switch (ab.kind) {
    case "buff":
      for (const h of heroes(state)) if (dist(unit, h) <= ab.range) { h.buff = ab.power; h.buffMove = 1; }
      break;
    case "aoe":
      for (const e of foesNear(ab.range)) {
        hurt(state, e, Math.max(1, ab.power - e.armor), "ability");
        if (abilityId === "quake") state.heights[e.y][e.x] = Math.max(0, state.heights[e.y][e.x] - 1);
        if (abilityId === "banner_slam" && e.hp > 0) pushDownhill(state, e);
      }
      break;
    case "shield": unit.shield += ab.power; unit.floodSafe = true; break;
    case "shield_all": for (const h of heroes(state)) h.shield += ab.power; break;
    case "flood_up": feedFlood(state, ab.power, "surge"); break;
    case "flood_down":
      state.floodProgress = Math.max(0, state.floodProgress - ab.power);
      log(state, `The tide ebbs. Flood progress ${state.floodProgress}/${state.floodNeed}.`);
      break;
    case "pull": if (target) { pullToward(state, target, unit, 2); hurt(state, target, Math.max(1, ab.power - target.armor), "ability"); } break;
    case "slow": if (target) { target.slow = 2; hurt(state, target, Math.max(1, ab.power - target.armor), "ability"); } break;
    case "heal": if (target) target.hp = Math.min(target.maxHp, target.hp + ab.power); break;
    case "heal_all": for (const h of heroes(state)) h.hp = Math.min(h.maxHp, h.hp + ab.power); break;
    case "dry":
      if (target) for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const x = target.x + dx, y = target.y + dy;
        if (x >= 0 && y >= 0 && x < GRID_W && y < GRID_H) state.heights[y][x] = Math.min(3, state.heights[y][x] + 1);
      }
      break;
    case "strike": {
      if (target) {
        let p = ab.power;
        if (abilityId === "shatter" && isDrowned(state, target.x, target.y)) p += 5;
        if (abilityId === "pack_bite") p += 3 * heroes(state).filter((h) => h !== unit && dist(h, target) <= 1).length;
        const wasAlive = target.hp > 0;
        hurt(state, target, Math.max(1, p - target.armor), "ability");
        if (abilityId === "riposte" && wasAlive && target.hp <= 0) { unit.acted = false; log(state, "Riposte kill — Duelist acts again!"); }
      }
      break;
    }
    case "lunge": if (target) { moveAdjacent(state, unit, target); hurt(state, target, Math.max(1, ab.power - target.armor), "ability"); } break;
    case "blast":
      if (target) for (const e of enemies(state)) if (dist(e, target) <= 1) hurt(state, e, Math.max(1, ab.power - e.armor), "ability");
      break;
    case "mark": if (target) { target.mark = 2; hurt(state, target, ab.power, "ability"); } break;
    case "freeze":
      if (target) for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const x = target.x + dx, y = target.y + dy;
        if (x >= 0 && y >= 0 && x < GRID_W && y < GRID_H && isDrowned(state, x, y)) state.ice[y][x] = true;
      }
      log(state, "Floodwater freezes into safe ice!");
      break;
    case "freeze_all": state.floodFrozen = 2; log(state, "The flood clock is frozen for 2 rounds."); break;
    case "summon": {
      const spot = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => [unit.x + dx, unit.y + dy])
        .find(([x, y]) => x >= 0 && y >= 0 && x < GRID_W && y < GRID_H && !unitAt(state, x, y));
      if (spot) {
        const crab = makeHero("warden", spot[0], spot[1]);
        Object.assign(crab, { name: "Shore Crab", glyph: "🦀", hp: 20, maxHp: 20, dmg: 6, move: 4, range: 1, abilities: ["crab_snap"] });
        state.units.push(crab); log(state, "A Shore Crab scuttles to your side!");
      }
      break;
    }
    case "swap": if (target) { const x = unit.x, y = unit.y; unit.x = target.x; unit.y = target.y; target.x = x; target.y = y; } break;
    case "hint": unit.acted = false; unit.cd[abilityId] = 0; break; // UI shows the hint search
  }
  checkEnd(state);
  return true;
}

function pushDownhill(state, unit) {
  let best = null;
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const x = unit.x + dx, y = unit.y + dy;
    if (x < 0 || y < 0 || x >= GRID_W || y >= GRID_H || unitAt(state, x, y)) continue;
    if (!best || heightAt(state, x, y) < heightAt(state, best[0], best[1])) best = [x, y];
  }
  if (best) { unit.x = best[0]; unit.y = best[1]; log(state, `${unit.name} is shoved downhill to height ${heightAt(state, best[0], best[1])}.`); }
}
function pullToward(state, unit, toward, steps) {
  for (let i = 0; i < steps; i++) {
    const dx = Math.sign(toward.x - unit.x), dy = Math.sign(toward.y - unit.y);
    const tries = Math.abs(toward.x - unit.x) > Math.abs(toward.y - unit.y) ? [[dx, 0], [0, dy]] : [[0, dy], [dx, 0]];
    let moved = false;
    for (const [mx, my] of tries) {
      const x = unit.x + mx, y = unit.y + my;
      if ((mx || my) && x >= 0 && y >= 0 && x < GRID_W && y < GRID_H && !unitAt(state, x, y)) { unit.x = x; unit.y = y; moved = true; break; }
    }
    if (!moved) break;
  }
  log(state, `${unit.name} is dragged to height ${heightAt(state, unit.x, unit.y)}${isDrowned(state, unit.x, unit.y) ? " — INTO THE FLOOD!" : ""}.`);
}
function moveAdjacent(state, unit, target) {
  const spots = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => [target.x + dx, target.y + dy])
    .filter(([x, y]) => x >= 0 && y >= 0 && x < GRID_W && y < GRID_H && !unitAt(state, x, y));
  if (spots.length) { unit.x = spots[0][0]; unit.y = spots[0][1]; }
}

// Adaptive enemy AI: roles behave differently and ALL of them flee drowning
// ground when the flood is about to rise — positioning is the game.
export function enemyTurn(state) {
  state.phase = "enemy";
  for (const e of turnOrder(state).filter((u) => u.side === "enemy")) {
    if (e.hp <= 0 || state.over) continue;
    enemyAct(state, e);
  }
  endRound(state);
}

function enemyAct(state, e) {
  const hs = heroes(state);
  if (!hs.length) return;
  if (e.ai === "boss" && e.phase === 1 && e.hp <= e.maxHp / 2) {
    e.phase = 2; e.dmg += 4; e.move += 1;
    log(state, "♛ THE TIDE TYRANT ENRAGES — PHASE 2! The flood SURGES!");
    feedFlood(state, state.floodNeed, "boss");
    const spot = [e.x - 1, e.y];
    if (!unitAt(state, spot[0], spot[1])) state.units.push(makeEnemy("eel", spot[0], spot[1]));
  }
  if (e.ai === "healer") {
    const hurtAlly = enemies(state).filter((a) => a !== e && a.hp < a.maxHp).sort((a, b) => a.hp - b.hp)[0];
    if (hurtAlly && dist(e, hurtAlly) <= 3) { hurtAlly.hp = Math.min(hurtAlly.maxHp, hurtAlly.hp + 10); log(state, `${e.name} mends ${hurtAlly.name} +10.`); return; }
  }
  if (e.ai === "summoner" && state.round % 3 === 0 && enemies(state).length < 9) {
    const spot = [[-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => [e.x + dx, e.y + dy])
      .find(([x, y]) => x >= 0 && y >= 0 && x < GRID_W && y < GRID_H && !unitAt(state, x, y));
    if (spot) { state.units.push(makeEnemy("minnow", spot[0], spot[1])); log(state, `${e.name} spawns a Minnow!`); return; }
  }
  if (e.ai === "shielder") for (const a of enemies(state)) if (a !== e && dist(e, a) <= 2) a.shield = Math.max(a.shield, 4);
  if (e.ai === "captain") for (const a of enemies(state)) if (a !== e && dist(e, a) <= 2) a.buff = 2;

  // Pick a target: killable first, then weakest, flankers hunt the back line.
  const scored = hs.map((h) => {
    let s = 100 - h.hp;
    if (forecast(state, e, h).kills) s += 200;
    if (e.ai === "flanker") s += (GRID_W - h.x) * 4 + (h.range > 1 ? 30 : 0);
    if (e.ai === "sniper") s += h.hp < 12 ? 40 : 0;
    s -= dist(e, h) * 3;
    return [s, h];
  }).sort((a, b) => b[0] - a[0]);
  const target = scored[0][1];

  if (dist(e, target) > e.range || isDrowned(state, e.x, e.y)) {
    const moves = legalMoves(state, e);
    let best = null, bestScore = -1e9;
    for (const m of moves) {
      let s = 0;
      const d = Math.abs(m.x - target.x) + Math.abs(m.y - target.y);
      if (e.ai === "sniper" || e.ai === "healer" || e.ai === "drainer") s -= Math.abs(d - e.range) * 12;
      else s -= d * 12;
      s += heightAt(state, m.x, m.y) * 14;             // seek high ground
      if (isDrowned(state, m.x, m.y)) s -= 90;          // never end a turn drowning
      if (heightAt(state, m.x, m.y) === state.flood) s -= 25; // next rise drowns this tile
      if (state.cover[m.y][m.x] !== ".") s += 10;
      if (d <= e.range) s += 60;
      if (s > bestScore) { bestScore = s; best = m; }
    }
    if (best) { e.x = best.x; e.y = best.y; e.moved = true; }
  }
  if (e.hp > 0 && dist(e, target) <= e.range) doAttack(state, e, target);
  e.acted = true;
}

export function endRound(state) {
  if (state.over) return;
  // Standing in floodwater at round end hurts and slows.
  for (const u of [...state.units]) {
    if (u.hp > 0 && isDrowned(state, u.x, u.y)) {
      let dmg = 3 + state.flood;
      if (u.side === "hero" && state.boons.includes("gills")) dmg = Math.ceil(dmg / 2);
      if (!u.floodSafe) { log(state, `${u.name} stands in floodwater: ${dmg} damage.`); hurt(state, u, dmg, "flood"); }
    }
    if (u.burn > 0 && u.hp > 0) { u.burn--; hurt(state, u, 3, "burn"); }
    u.slow = Math.max(0, u.slow - 1); u.mark = Math.max(0, u.mark - 1);
    u.buff = 0; u.buffMove = 0; u.floodSafe = false; u.acted = false; u.moved = false;
    for (const k in u.cd) u.cd[k] = Math.max(0, u.cd[k] - 1);
  }
  state.round++;
  state.phase = "hero";
  if (state.floodFrozen > 0) state.floodFrozen--;
  feedFlood(state, 1, "round");
  log(state, `— Round ${state.round}. Flood ${state.flood}, clock ${state.floodProgress}/${state.floodNeed}. Next rise drowns height ${state.flood}.`);
  if (state.mode === "puzzle" && state.round > 3 && enemies(state).length) {
    state.over = true; state.won = false; log(state, "Puzzle failed: the water took the map.");
  }
  if (state.mode === "endless" && enemies(state).length === 0 && !state.over) {
    state.wave++;
    const kinds = ["minnow", "eel", "spitter", "bomber", "brute", "drainer"];
    for (let i = 0; i < 3 + state.wave; i++)
      state.units.push(makeEnemy(kinds[i % kinds.length], 8 + (i % 2), i % GRID_H, 1 + state.wave * 0.15));
    log(state, `ENDLESS FLOOD wave ${state.wave} arrives!`);
  }
  checkEnd(state);
}

export function checkEnd(state) {
  if (state.over) return;
  if (state.mode === "endless") {
    if (!heroes(state).length) { state.over = true; state.won = false; }
    return;
  }
  if (!enemies(state).length) { state.over = true; state.won = true; log(state, "VICTORY! The banner stands above the water."); }
  else if (!heroes(state).length) { state.over = true; state.won = false; log(state, "DEFEAT. The flood takes the banner."); }
}

// Hint search: try every hero move + attack, score the position, show the best.
export function findHint(state) {
  let best = null;
  for (const h of heroes(state)) {
    if (h.acted) continue;
    const spots = [{ x: h.x, y: h.y }, ...legalMoves(state, h)];
    for (const s of spots) {
      const ox = h.x, oy = h.y; h.x = s.x; h.y = s.y;
      for (const e of attackTargets(state, h)) {
        const f = forecast(state, h, e);
        let score = f.dmg * 3 + (f.kills ? 120 : 0) - f.counter * 2;
        if (isDrowned(state, s.x, s.y)) score -= 60;
        score += heightAt(state, s.x, s.y) * 8;
        if (!best || score > best.score) best = { unitId: h.id, x: s.x, y: s.y, targetId: e.id, score,
          text: `${h.name} → (${s.x},${s.y}) hit ${e.name} for ${f.dmg}${f.kills ? " KILL" : ""}` };
      }
      h.x = ox; h.y = oy;
    }
  }
  return best;
}

export function draftChoices(state, rng = Math.random) {
  const pool = BOONS.filter((b) => !state.boons.includes(b.id));
  const picks = [];
  while (picks.length < 3 && pool.length) picks.push(pool.splice(Math.floor(rng() * pool.length), 1)[0]);
  return picks;
}

export function applyBoon(campaign, boonId) {
  campaign.boons.push(boonId);
  const recruit = { recruit_duelist: "duelist", recruit_mortar: "mortar", recruit_frost: "frost", recruit_beast: "beast", recruit_oracle: "oracle" }[boonId];
  if (recruit && !campaign.squad.includes(recruit)) campaign.squad[campaign.squad.length - 1] = recruit;
}

// Headless bot: plays the hero side greedily (hint search + safe ground).
export function botPlayMission(state, maxRounds = 40) {
  let guard = 0;
  while (!state.over && state.round <= maxRounds && guard++ < 500) {
    for (const h of heroes(state)) {
      if (state.over || h.hp <= 0) continue;
      const hint = findHint(state);
      if (hint && hint.unitId === h.id) {
        if (hint.x !== h.x || hint.y !== h.y) doMove(state, h, hint.x, hint.y);
        const t = state.units.find((u) => u.id === hint.targetId);
        if (t && t.hp > 0) doAttack(state, h, t);
      } else {
        // Walk to the highest safe tile toward the enemy.
        const moves = legalMoves(state, h).filter((m) => !isDrowned(state, m.x, m.y));
        moves.sort((a, b) => (heightAt(state, b.x, b.y) - heightAt(state, a.x, a.y)) || (b.x - a.x));
        if (moves.length && (isDrowned(state, h.x, h.y) || !attackTargets(state, h).length)) doMove(state, h, moves[0].x, moves[0].y);
        const t = attackTargets(state, h)[0];
        if (t) doAttack(state, h, t); else h.acted = true;
      }
    }
    if (!state.over) enemyTurn(state);
  }
  return { won: state.won, over: state.over, rounds: state.round, kills: state.kills, drownKills: state.drownKills, flood: state.flood };
}
