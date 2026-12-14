// Bright, screenshot-first rendering: the flood is readable in 2 seconds.
// Blue = drowned. Orange dashed = drowns on the NEXT rise. Stone = safe.

import { CLASSES, ABILITIES, ENEMIES, MODES } from "./data.js";
import { MISSIONS } from "./campaign.js";
import { GRID_W, GRID_H, heightAt, isDrowned, legalMoves, attackTargets, forecast, turnOrder, heroes, enemies } from "./engine.js";

export const VIEW_W = 1280, VIEW_H = 800;
export const BOARD = { x: 24, y: 104, tile: 80 };
const INK = "#0f2a43", PAPER = "#fff8e7";
const TILE_FILL = ["#7dd3fc", "#fde68a", "#86efac", "#e7e5e4"];
const TILE_EDGE = ["#0284c7", "#d97706", "#16a34a", "#78716c"];
const HEIGHT_NAME = ["SEABED", "SHORE", "HILL", "CLIFF"];

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
}
function text(ctx, s, x, y, size, color = INK, align = "left", weight = 800) {
  ctx.fillStyle = color; ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.textAlign = align; ctx.textBaseline = "middle"; ctx.fillText(s, x, y);
}
function button(ctx, buttons, id, x, y, w, h, label, fill, fg = "#ffffff", size = 19) {
  rr(ctx, x, y, w, h, 12); ctx.fillStyle = fill; ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2 + 1, size, fg, "center");
  buttons.push({ id, x, y, w, h });
}

export function drawGame(ctx, app) {
  const buttons = [];
  ctx.fillStyle = "#fef3c7"; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // sun + sea backdrop stripes
  ctx.fillStyle = "#fde68a"; ctx.beginPath(); ctx.arc(1210, 40, 90, 0, 7); ctx.fill();
  ctx.fillStyle = "#bae6fd"; ctx.fillRect(0, 756, VIEW_W, 44);
  if (app.screen === "campaign") drawCampaign(ctx, app, buttons);
  else if (app.screen === "draft") drawDraft(ctx, app, buttons);
  else drawBattle(ctx, app, buttons);
  return buttons;
}

function drawHeader(ctx, app) {
  text(ctx, "⚑ TIDEGLASS BANNER", 24, 34, 36, INK);
  text(ctx, "every kill raises the flood — low ground drowns", 26, 68, 19, "#0369a1");
}

function drawCampaign(ctx, app, buttons) {
  drawHeader(ctx, app);
  text(ctx, "CAMPAIGN — 10 MISSIONS UP THE DROWNING COAST", 640, 116, 30, INK, "center");
  // winding coast path with mission nodes, water rising behind them
  ctx.fillStyle = "#38bdf8"; ctx.beginPath();
  ctx.moveTo(0, 800); ctx.lineTo(0, 560);
  for (let x = 0; x <= 1280; x += 80) ctx.lineTo(x, 560 + Math.sin(x / 130) * 26);
  ctx.lineTo(1280, 800); ctx.closePath(); ctx.fill();
  text(ctx, "🌊🌊🌊 THE FLOOD IS COMING 🌊🌊🌊", 640, 712, 30, "#ffffff", "center");
  MISSIONS.forEach((m, i) => {
    const x = 90 + i * 122, y = 352 - Math.sin(i / 9 * Math.PI) * 62 + (i % 2) * 40;
    const done = i < app.campaign.mission, current = i === app.campaign.mission;
    ctx.beginPath(); ctx.arc(x, y, current ? 44 : 36, 0, 7);
    ctx.fillStyle = done ? "#22c55e" : current ? "#f59e0b" : "#ffffff"; ctx.fill();
    ctx.lineWidth = current ? 6 : 3; ctx.strokeStyle = INK; ctx.stroke();
    text(ctx, done ? "✓" : String(i + 1), x, y - 6, 34, INK, "center");
    text(ctx, i === 9 ? "♛ BOSS" : `flood ${m.floodStart}`, x, y + 20, 15, "#0369a1", "center");
    if (i < 9) { ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.setLineDash([8, 7]);
      ctx.beginPath(); ctx.moveTo(x + 40, y); ctx.lineTo(x + 82, 352 - Math.sin((i + 1) / 9 * Math.PI) * 62 + ((i + 1) % 2) * 40); ctx.stroke(); ctx.setLineDash([]); }
    buttons.push({ id: `mission:${i}`, x: x - 44, y: y - 44, w: 88, h: 88 });
  });
  const cur = MISSIONS[Math.min(9, app.campaign.mission)];
  rr(ctx, 240, 452, 800, 74, 16); ctx.fillStyle = PAPER; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.stroke();
  text(ctx, `NEXT: ${cur.name} — ${cur.goal}`, 640, 489, 22, INK, "center");
  MODES.forEach((m, i) => {
    button(ctx, buttons, `mode:${m.id}`, 44 + i * 246, 140, 232, 58,
      `${m.name}`, app.mode === m.id ? "#0284c7" : "#ffffff", app.mode === m.id ? "#fff" : INK, 20);
  });
  text(ctx, "10 classes · 26 abilities · 11 enemy kinds · 18 draft boons · 5 modes · forecast & undo · hint search", 640, 640, 21, INK, "center");
  text(ctx, app.campaign.boons.length ? `Boons drafted: ${app.campaign.boons.length} — squad: ${app.campaign.squad.join(", ")}` : "Squad: Banneret · Tidecaller · Harpooner · Warden · Lantern  (draft recruits after each win!)", 640, 668, 18, "#0369a1", "center");
}

function drawDraft(ctx, app, buttons) {
  drawHeader(ctx, app);
  text(ctx, "🏆 VICTORY! DRAFT 1 BOON OF 3", 640, 130, 42, INK, "center");
  text(ctx, "18 boons in the pool — recruits, flood charms, glass blades…", 640, 172, 22, "#0369a1", "center");
  app.draft.forEach((b, i) => {
    const x = 70 + i * 400, y = 220;
    rr(ctx, x, y, 370, 360, 24); ctx.fillStyle = ["#fef9c3", "#dbeafe", "#dcfce7"][i]; ctx.fill();
    ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke();
    text(ctx, b.icon, x + 185, y + 86, 84, INK, "center");
    const words = b.name.split(" ");
    text(ctx, b.name, x + 185, y + 176, b.name.length > 20 ? 27 : 32, INK, "center");
    wrap(ctx, b.text, x + 185, y + 238, 310, 23, "#334155");
    button(ctx, buttons, `boon:${b.id}`, x + 55, y + 292, 260, 52, `TAKE IT  [${i + 1}]`, "#0284c7", "#fff", 22);
  });
  text(ctx, "Then the next mission floods a little higher…", 640, 640, 24, INK, "center");
  ctx.fillStyle = "#38bdf8"; ctx.fillRect(0, 680, 1280, 120);
  text(ctx, "🌊 flood level rises between missions 🌊", 640, 740, 28, "#ffffff", "center");
}

function wrap(ctx, s, cx, y, maxW, size, color) {
  ctx.font = `700 ${size}px system-ui, sans-serif`;
  const words = s.split(" "); let line = "", yy = y;
  for (const w of words) {
    if (ctx.measureText(line + " " + w).width > maxW) { text(ctx, line, cx, yy, size, color, "center", 700); line = w; yy += size + 8; }
    else line = line ? line + " " + w : w;
  }
  text(ctx, line, cx, yy, size, color, "center", 700);
}

function drawBattle(ctx, app, buttons) {
  const s = app.state;
  // Flood banner: the twist, huge, in every screenshot
  rr(ctx, 16, 10, 1248, 82, 16); ctx.fillStyle = "#0284c7"; ctx.fill();
  ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.stroke();
  text(ctx, "⚑ TIDEGLASS", 36, 34, 30, "#ffffff");
  text(ctx, s.missionName, 36, 68, 19, "#bae6fd");
  text(ctx, `🌊 FLOOD LEVEL ${s.flood} — LOW GROUND DROWNS!`, 700, 36, 36, "#ffffff", "center");
  const seg = "▰".repeat(s.floodProgress) + "▱".repeat(Math.max(0, s.floodNeed - s.floodProgress));
  text(ctx, `next rise ${seg}  (${s.floodNeed - s.floodProgress} more) · kills feed it +2 · height ${s.flood} drowns NEXT`, 700, 70, 20, "#e0f2fe", "center");
  text(ctx, `ROUND ${s.round}`, 1190, 34, 30, "#fde68a", "center");
  text(ctx, `${heroes(s).length} heroes vs ${enemies(s).length} foes`, 1190, 68, 18, "#e0f2fe", "center");

  drawBoard(ctx, app);
  drawSidePanel(ctx, app, buttons);

  // bottom strip: legend + controls
  rr(ctx, 16, 676, 808, 112, 14); ctx.fillStyle = PAPER; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.stroke();
  const legend = [["#38bdf8", "DROWNED"], ["#fde68a", "SHORE h1"], ["#86efac", "HILL h2"], ["#e7e5e4", "CLIFF h3 SAFE"]];
  legend.forEach(([c, label], i) => {
    const x = 36 + i * 196;
    rr(ctx, x, 692, 34, 34, 8); ctx.fillStyle = c; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke();
    text(ctx, label, x + 44, 710, 19, INK);
  });
  text(ctx, "Click hero → green = move · red ring = attack · H hint · U undo · E end turn", 36, 748, 20, "#0369a1");
  text(ctx, s.log[s.log.length - 1] || "", 36, 774, 18, INK);

  if (s.over) {
    ctx.fillStyle = "rgba(15,42,67,0.55)"; ctx.fillRect(0, 0, 1280, 800);
    rr(ctx, 290, 250, 700, 280, 28); ctx.fillStyle = PAPER; ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.stroke();
    text(ctx, s.won ? "🏆 VICTORY!" : "🌊 THE FLOOD WINS", 640, 330, 56, INK, "center");
    text(ctx, `${s.kills} kills · ${s.drownKills} drowned by flood · ${s.round} rounds · flood reached level ${s.flood}`, 640, 398, 24, "#0369a1", "center");
    button(ctx, buttons, "continue", 470, 440, 340, 62, s.won ? "DRAFT A BOON →" : "TRY AGAIN", "#16a34a", "#fff", 26);
  }
}

function drawBoard(ctx, app) {
  const s = app.state, { x: bx, y: by, tile } = BOARD;
  const sel = app.selected;
  const moves = sel && !sel.moved && !sel.acted ? legalMoves(s, sel) : [];
  const targets = sel && !sel.acted ? attackTargets(s, sel) : [];
  for (let y = 0; y < GRID_H; y++) for (let x = 0; x < GRID_W; x++) {
    const px = bx + x * tile, py = by + y * tile, h = heightAt(s, x, y);
    const drowned = isDrowned(s, x, y), nextDrown = !drowned && h === s.flood;
    ctx.fillStyle = drowned ? "#0284c7" : TILE_FILL[h];
    ctx.fillRect(px, py, tile, tile);
    if (drowned) { // waves
      ctx.strokeStyle = "rgba(255,255,255,0.75)"; ctx.lineWidth = 3;
      for (let i = 0; i < 2; i++) { ctx.beginPath();
        for (let t = 0; t <= tile - 12; t += 6) ctx.lineTo(px + 6 + t, py + 26 + i * 26 + Math.sin(t / 9 + app.tick / 300) * 4);
        ctx.stroke(); }
      text(ctx, "🌊", px + tile / 2, py + 20, 22, "#fff", "center");
    }
    if (s.ice[y][x]) { ctx.fillStyle = "rgba(224,242,254,0.9)"; ctx.fillRect(px + 4, py + 4, tile - 8, tile - 8); text(ctx, "❄ ICE", px + 40, py + 16, 16, "#0369a1", "center"); }
    ctx.strokeStyle = TILE_EDGE[h]; ctx.lineWidth = 2; ctx.strokeRect(px + 1, py + 1, tile - 2, tile - 2);
    // height pips + number: height is readable at a glance
    for (let i = 0; i <= h; i++) { ctx.fillStyle = drowned ? "#fff" : INK; ctx.fillRect(px + 6 + i * 11, py + tile - 14, 8, 8); }
    text(ctx, `h${h}`, px + tile - 16, py + tile - 12, 16, drowned ? "#fff" : INK, "center");
    if (nextDrown) {
      ctx.strokeStyle = "#ea580c"; ctx.lineWidth = 5; ctx.setLineDash([10, 6]);
      ctx.strokeRect(px + 4, py + 4, tile - 8, tile - 8); ctx.setLineDash([]);
      text(ctx, "⚠ NEXT", px + tile / 2, py + 14, 16, "#9a3412", "center");
    }
    if (s.cover[y][x] === "T") text(ctx, "🌳", px + 20, py + 24, 30, INK, "center");
    if (s.cover[y][x] === "R") text(ctx, "🪨", px + 20, py + 24, 28, INK, "center");
    if (moves.some((m) => m.x === x && m.y === y)) {
      ctx.fillStyle = "rgba(34,197,94,0.45)"; ctx.fillRect(px + 3, py + 3, tile - 6, tile - 6);
      ctx.beginPath(); ctx.arc(px + 40, py + 40, 11, 0, 7); ctx.fillStyle = "#15803d"; ctx.fill();
    }
    if (app.hint && app.hint.x === x && app.hint.y === y) {
      ctx.strokeStyle = "#eab308"; ctx.lineWidth = 7; ctx.strokeRect(px + 6, py + 6, tile - 12, tile - 12);
      text(ctx, "★ HINT", px + 40, py + 14, 17, "#854d0e", "center");
    }
  }
  for (const u of s.units.filter((u) => u.hp > 0)) drawUnit(ctx, app, u, targets.includes(u));
}

function drawUnit(ctx, app, u, isTarget) {
  const { x: bx, y: by, tile } = BOARD;
  const cx = bx + u.x * tile + 40, cy = by + u.y * tile + 38;
  const hero = u.side === "hero";
  if (app.selected === u) { ctx.beginPath(); ctx.arc(cx, cy, 37, 0, 7); ctx.fillStyle = "rgba(255,255,255,0.85)"; ctx.fill(); }
  if (isTarget) { ctx.beginPath(); ctx.arc(cx, cy, 36, 0, 7); ctx.strokeStyle = "#dc2626"; ctx.lineWidth = 6; ctx.stroke();
    text(ctx, "◎", cx + 28, cy - 28, 30, "#dc2626", "center"); }
  // distinct silhouettes: heroes = shield discs, enemies = spiky discs
  ctx.beginPath();
  if (hero) ctx.arc(cx, cy, 29, 0, 7);
  else for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, r = i % 2 ? 24 : 32;
    const px = cx + Math.cos(a) * r, py = cy + Math.sin(a) * r; i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }
  ctx.closePath();
  ctx.fillStyle = u.color; ctx.fill();
  ctx.lineWidth = 4; ctx.strokeStyle = hero ? "#f59e0b" : "#7f1d1d"; ctx.stroke();
  if (u.acted && hero) { ctx.fillStyle = "rgba(15,42,67,0.45)"; ctx.beginPath(); ctx.arc(cx, cy, 29, 0, 7); ctx.fill(); }
  text(ctx, u.glyph, cx, cy + 1, 30, "#ffffff", "center");
  // HP bar + numbers
  rr(ctx, cx - 32, cy + 30, 64, 13, 6); ctx.fillStyle = "#ffffff"; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = INK; ctx.stroke();
  rr(ctx, cx - 30, cy + 32, 60 * Math.max(0, u.hp / u.maxHp), 9, 4);
  ctx.fillStyle = u.hp / u.maxHp > 0.4 ? "#22c55e" : "#ef4444"; ctx.fill();
  text(ctx, `${u.hp}`, cx, cy + 37, 14, INK, "center");
  if (u.shield > 0) text(ctx, `⛨${u.shield}`, cx + 30, cy + 18, 16, "#0369a1", "center");
  if (u.slow > 0) text(ctx, "🐌", cx - 30, cy - 24, 20, INK, "center");
  if (u.kind === "tyrant") { rr(ctx, cx - 38, cy - 52, 76, 22, 8); ctx.fillStyle = "#7f1d1d"; ctx.fill(); text(ctx, "♛ TYRANT", cx, cy - 41, 15, "#fde68a", "center"); }
  if (u.kind === "captain") text(ctx, "CAPTAIN", cx, cy - 40, 13, "#7f1d1d", "center");
}

function drawSidePanel(ctx, app, buttons) {
  const s = app.state;
  rr(ctx, 840, 104, 424, 564, 16); ctx.fillStyle = PAPER; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.stroke();
  text(ctx, "TURN ORDER", 862, 128, 20, INK);
  turnOrder(s).slice(0, 11).forEach((u, i) => {
    const x = 862 + (i % 6) * 66, y = 150 + Math.floor(i / 6) * 52;
    ctx.beginPath(); ctx.arc(x + 22, y + 18, 20, 0, 7);
    ctx.fillStyle = u.color; ctx.fill(); ctx.lineWidth = 3;
    ctx.strokeStyle = app.selected === u ? "#eab308" : u.side === "hero" ? "#f59e0b" : "#7f1d1d"; ctx.stroke();
    text(ctx, u.glyph, x + 22, y + 19, 20, "#fff", "center");
    if (u.acted) text(ctx, "✓", x + 40, y + 4, 18, "#16a34a", "center");
  });
  const sel = app.selected;
  let y = 268;
  if (sel) {
    text(ctx, `${sel.glyph} ${sel.name}`, 862, y, 30, INK); y += 34;
    const cls = CLASSES.find((c) => c.id === sel.kind);
    text(ctx, cls ? cls.role : (ENEMIES[sel.kind]?.text || ""), 862, y, 17, "#0369a1"); y += 30;
    text(ctx, `HP ${sel.hp}/${sel.maxHp} · move ${sel.move} · rng ${sel.range} · dmg ${sel.dmg} · arm ${sel.armor}`, 862, y, 20, INK); y += 28;
    text(ctx, `standing on h${heightAt(s, sel.x, sel.y)} ${isDrowned(s, sel.x, sel.y) ? "🌊 DROWNING!" : heightAt(s, sel.x, sel.y) === s.flood ? "⚠ drowns next rise" : "✓ safe"}`, 862, y, 19,
      isDrowned(s, sel.x, sel.y) ? "#dc2626" : "#16a34a"); y += 38;
    if (sel.side === "hero") sel.abilities.forEach((id, i) => {
      const ab = ABILITIES[id], cd = sel.cd[id] || 0;
      button(ctx, buttons, `ability:${id}`, 862, y, 380, 46,
        `${i + 1}. ${ab.name}${cd ? ` (cd ${cd})` : ""}`, cd || sel.acted ? "#cbd5e1" : "#7c3aed", "#fff", 20);
      y += 54;
    });
  } else {
    text(ctx, "Select a hero!", 862, y + 10, 30, INK);
    text(ctx, "Green tiles = move · red ring = attack", 862, y + 52, 19, "#0369a1");
    y += 90;
  }
  // forecast
  if (app.forecast) {
    const f = app.forecast;
    rr(ctx, 862, y, 380, 92, 12); ctx.fillStyle = "#fee2e2"; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = "#dc2626"; ctx.stroke();
    text(ctx, `FORECAST: ${f.dmg} dmg${f.kills ? " — KILL! flood +2" : ""}`, 1052, y + 26, 24, "#991b1b", "center");
    text(ctx, `${f.heightNote} ${f.coverNote} · counter ${f.counter}`, 1052, y + 58, 19, INK, "center");
    y += 104;
  } else if (app.hint) {
    rr(ctx, 862, y, 380, 64, 12); ctx.fillStyle = "#fef9c3"; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = "#eab308"; ctx.stroke();
    text(ctx, `★ HINT: ${app.hint.text}`, 1052, y + 32, 19, INK, "center");
    y += 76;
  }
  const by = 596;
  button(ctx, buttons, "hint", 862, by, 118, 52, "★ HINT", "#eab308", INK, 20);
  button(ctx, buttons, "undo", 990, by, 118, 52, "↺ UNDO", "#ffffff", INK, 20);
  button(ctx, buttons, "endturn", 1118, by, 124, 52, "END ▶", "#dc2626", "#fff", 20);
  if (!app.forecast && !app.hint) text(ctx, `kills ${s.kills} · drowned ${s.drownKills} · flood clock ${s.floodProgress}/${s.floodNeed}`, 1052, by - 20, 18, "#0369a1", "center");
}
