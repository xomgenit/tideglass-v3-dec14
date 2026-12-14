// TIDEGLASS BANNER — input, screens, and screenshot presets.
// Keyboard + mouse: click hero, click green tile to move, red ring to attack,
// 1-3 abilities, H hint search, U undo, E end turn, Tab next hero.

import { createBattle, doMove, doAttack, doAbility, enemyTurn, findHint, snapshot, undo,
  forecast, unitAt, heroes, draftChoices, applyBoon, feedFlood } from "./engine.js";
import { ABILITIES } from "./data.js";
import { drawGame, BOARD, VIEW_W, VIEW_H } from "./render.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
canvas.width = VIEW_W; canvas.height = VIEW_H;

const app = {
  screen: "campaign", mode: "campaign", tick: 0, buttons: [],
  campaign: { mission: 0, boons: [], squad: ["banneret", "tidecaller", "harpooner", "warden", "lantern"] },
  state: null, selected: null, forecast: null, hint: null, pendingAbility: null, draft: [],
};
window.__tideglass = app; // lets tests and screenshot presets drive the real game

function startBattle(missionIndex = app.campaign.mission) {
  app.state = createBattle({ mode: app.mode, missionIndex, boons: app.campaign.boons, squad: app.campaign.squad, seed: 14 });
  app.screen = "battle";
  app.selected = heroes(app.state)[0] || null;
  app.forecast = null; app.hint = null; app.pendingAbility = null;
}

function afterAction() {
  app.forecast = null;
  if (app.selected && (app.selected.hp <= 0 || app.selected.acted)) {
    app.selected = heroes(app.state).find((h) => !h.acted) || app.selected;
  }
}

function endTurn() {
  if (!app.state || app.state.over) return;
  enemyTurn(app.state);
  app.selected = heroes(app.state)[0] || null;
  app.hint = null; app.forecast = null;
}

function useAbility(id) {
  const u = app.selected, ab = ABILITIES[id];
  if (!u || u.side !== "hero" || u.acted || (u.cd[id] || 0) > 0) return;
  if (ab.kind === "hint") { app.hint = findHint(app.state); return; }
  const needsTarget = ["pull", "slow", "heal", "dry", "strike", "lunge", "blast", "mark", "freeze", "swap"].includes(ab.kind);
  if (needsTarget) { app.pendingAbility = id; return; }
  snapshot(app.state);
  doAbility(app.state, u, id, null);
  afterAction();
}

function clickBoard(x, y) {
  const s = app.state;
  const gx = Math.floor((x - BOARD.x) / BOARD.tile), gy = Math.floor((y - BOARD.y) / BOARD.tile);
  if (gx < 0 || gy < 0 || gx > 9 || gy > 6 || s.over) return;
  const clicked = unitAt(s, gx, gy);
  if (app.pendingAbility && app.selected) {
    snapshot(s);
    doAbility(s, app.selected, app.pendingAbility, clicked || { x: gx, y: gy });
    app.pendingAbility = null; afterAction(); return;
  }
  if (clicked && clicked.side === "hero") { app.selected = clicked; app.forecast = null; return; }
  if (!app.selected || app.selected.side !== "hero") return;
  if (clicked && clicked.side === "enemy") {
    if (Math.abs(clicked.x - app.selected.x) + Math.abs(clicked.y - app.selected.y) <= app.selected.range && !app.selected.acted) {
      snapshot(s); doAttack(s, app.selected, clicked); afterAction();
    } else app.forecast = forecast(s, app.selected, clicked);
    return;
  }
  snapshot(s);
  if (!doMove(s, app.selected, gx, gy)) undo(s);
  app.forecast = null;
}

function clickButton(id) {
  if (id.startsWith("mode:")) { app.mode = id.slice(5); if (app.mode !== "campaign") startBattle(0); return; }
  if (id.startsWith("mission:")) { app.mode = "campaign"; startBattle(Number(id.slice(8))); return; }
  if (id.startsWith("ability:")) { useAbility(id.slice(8)); return; }
  if (id.startsWith("boon:")) {
    applyBoon(app.campaign, id.slice(5));
    app.campaign.mission = Math.min(9, app.campaign.mission + 1);
    app.screen = "campaign"; return;
  }
  if (id === "hint") { app.hint = findHint(app.state); return; }
  if (id === "undo") { undo(app.state); app.selected = heroes(app.state)[0] || null; return; }
  if (id === "endturn") { endTurn(); return; }
  if (id === "continue") {
    if (app.state.won && app.mode === "campaign" && app.campaign.mission < 9) {
      app.draft = draftChoices(app.state, () => 0.42);
      app.screen = "draft";
    } else if (app.state.won) { app.screen = "campaign"; }
    else startBattle(app.state.missionIndex);
  }
}

canvas.addEventListener("click", (ev) => {
  const r = canvas.getBoundingClientRect();
  const x = (ev.clientX - r.left) * VIEW_W / r.width, y = (ev.clientY - r.top) * VIEW_H / r.height;
  const b = app.buttons.find((b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h);
  if (b) clickButton(b.id);
  else if (app.screen === "battle") clickBoard(x, y);
});
canvas.addEventListener("mousemove", (ev) => {
  if (app.screen !== "battle" || !app.selected) return;
  const r = canvas.getBoundingClientRect();
  const x = (ev.clientX - r.left) * VIEW_W / r.width, y = (ev.clientY - r.top) * VIEW_H / r.height;
  const gx = Math.floor((x - BOARD.x) / BOARD.tile), gy = Math.floor((y - BOARD.y) / BOARD.tile);
  const u = gx >= 0 && gy >= 0 && gx <= 9 && gy <= 6 ? unitAt(app.state, gx, gy) : null;
  app.forecast = u && u.side === "enemy" && app.selected.side === "hero" ? forecast(app.state, app.selected, u) : app.forecast;
});
window.addEventListener("keydown", (ev) => {
  const k = ev.key.toLowerCase();
  if (app.screen === "draft" && ["1", "2", "3"].includes(k)) { const b = app.draft[Number(k) - 1]; if (b) clickButton(`boon:${b.id}`); return; }
  if (app.screen === "campaign" && (k === "enter" || k === " ")) { startBattle(); return; }
  if (app.screen !== "battle") return;
  if (k === "e") endTurn();
  else if (k === "h") app.hint = findHint(app.state);
  else if (k === "u") { undo(app.state); app.selected = heroes(app.state)[0] || null; }
  else if (k === "tab") { ev.preventDefault(); const hs = heroes(app.state).filter((h) => !h.acted);
    const i = hs.indexOf(app.selected); app.selected = hs[(i + 1) % hs.length] || app.selected; }
  else if (["1", "2", "3"].includes(k) && app.selected?.abilities[Number(k) - 1]) useAbility(app.selected.abilities[Number(k) - 1]);
  else if (k === "escape") { app.screen = "campaign"; }
});

function frame(t) {
  app.tick = t;
  app.buttons = drawGame(ctx, app);
  requestAnimationFrame(frame);
}

// Screenshot presets: real game states, arranged mid-battle so the flood,
// forecast, draft and boss read instantly. ?shot=battle|draft|campaign|boss
const shot = new URLSearchParams(location.search).get("shot");
if (shot === "campaign") { app.campaign.mission = 4; app.campaign.boons = ["gills", "banner_cloth"]; }
else if (shot === "draft") {
  startBattle(2); app.state.over = true; app.state.won = true;
  app.draft = draftChoices(app.state, () => 0.13); app.screen = "draft";
} else if (shot === "boss") {
  app.campaign.mission = 9; startBattle(9);
  const s = app.state;
  s.round = 4; feedFlood(s, 4, "kill"); // flood level 2: shore drowned
  const tyrant = s.units.find((u) => u.kind === "tyrant");
  tyrant.hp = 44; // phase 2 threshold crossed on its next turn
  s.log.push("♛ TIDE TYRANT at 44 HP — phase 2 imminent: flood surge + summon!");
  app.selected = s.units.find((u) => u.kind === "tidecaller");
  app.hint = findHint(s);
} else if (shot === "battle") {
  startBattle(4); // Glass Steps terraces
  const s = app.state;
  s.round = 3; feedFlood(s, 6, "kill"); // flood 2, clock 2/4
  const harp = s.units.find((u) => u.kind === "harpooner");
  harp.x = 4; harp.y = 3;
  const brute = s.units.find((u) => u.kind === "brute");
  brute.x = 6; brute.y = 3; brute.hp = 21;
  const minnow = s.units.find((u) => u.kind === "minnow");
  if (minnow) { minnow.x = 6; minnow.y = 5; }
  app.selected = harp;
  app.forecast = forecast(s, harp, brute);
  s.log.push("Harpooner can DRAG the Brute down into the flood!");
} else if (shot === "play") startBattle(0);

requestAnimationFrame(frame);
