// TIDEGLASS BANNER data: every kill raises the flood, so low ground drowns.
// 10 hero classes, 26 abilities, 11 enemy kinds, 18 draft boons, 5 modes.

export const CLASSES = [
  { id: "banneret", name: "Banneret", glyph: "B", color: "#f59e0b", hp: 30, move: 4, range: 1, dmg: 9, armor: 2, speed: 6, role: "Leader: nearby allies hit harder", abilities: ["rally", "banner_slam", "hold_high"] },
  { id: "tidecaller", name: "Tidecaller", glyph: "T", color: "#0284c7", hp: 22, move: 4, range: 3, dmg: 7, armor: 0, speed: 7, role: "Raises or drains the flood itself", abilities: ["surge", "ebb", "undertow"] },
  { id: "harpooner", name: "Harpooner", glyph: "H", color: "#0d9488", hp: 24, move: 5, range: 3, dmg: 8, armor: 1, speed: 8, role: "Drags enemies down into the water", abilities: ["drag_down", "pin_shot"] },
  { id: "warden", name: "Warden", glyph: "W", color: "#65a30d", hp: 38, move: 3, range: 1, dmg: 8, armor: 4, speed: 4, role: "Wall of stone: shields the squad", abilities: ["stonewall", "quake"] },
  { id: "lantern", name: "Lantern", glyph: "L", color: "#eab308", hp: 21, move: 4, range: 2, dmg: 5, armor: 0, speed: 6, role: "Healer whose light dries drowned tiles", abilities: ["mend", "dry_light", "second_dawn"] },
  { id: "duelist", name: "Duelist", glyph: "D", color: "#db2777", hp: 25, move: 6, range: 1, dmg: 10, armor: 1, speed: 10, role: "Fast blade, strikes twice on kills", abilities: ["riposte", "lunge"] },
  { id: "mortar", name: "Mortar", glyph: "M", color: "#7c3aed", hp: 20, move: 3, range: 4, dmg: 9, armor: 0, speed: 5, role: "Lobs shells over cover, splashes groups", abilities: ["cluster", "flare"] },
  { id: "frost", name: "Frostbinder", glyph: "F", color: "#38bdf8", hp: 22, move: 4, range: 3, dmg: 6, armor: 1, speed: 7, role: "Freezes floodwater into safe ice", abilities: ["freeze", "shatter"] },
  { id: "beast", name: "Beastfriend", glyph: "K", color: "#ea580c", hp: 26, move: 5, range: 2, dmg: 7, armor: 1, speed: 8, role: "Calls a crab ally from the shallows", abilities: ["call_crab", "pack_bite"] },
  { id: "oracle", name: "Oracle", glyph: "O", color: "#9333ea", hp: 20, move: 4, range: 3, dmg: 6, armor: 0, speed: 9, role: "Sees the flood clock, swaps fates", abilities: ["foresee", "swap_fate", "still_water"] },
];

export const ABILITIES = {
  rally:      { name: "Rally Banner", kind: "buff", power: 3, range: 2, cd: 3, text: "Allies in 2 tiles: +3 damage this round" },
  banner_slam:{ name: "Banner Slam", kind: "aoe", power: 7, range: 1, cd: 3, text: "7 damage to all adjacent enemies, push them downhill" },
  hold_high:  { name: "Hold the High", kind: "shield", power: 10, range: 0, cd: 4, text: "Gain 10 shield; flood cannot hurt you this round" },
  surge:      { name: "Surge", kind: "flood_up", power: 2, range: 0, cd: 4, text: "+2 flood progress: drown the low ground NOW" },
  ebb:        { name: "Ebb", kind: "flood_down", power: 2, range: 0, cd: 4, text: "-2 flood progress: buy your squad breathing room" },
  undertow:   { name: "Undertow", kind: "pull", power: 5, range: 3, cd: 2, text: "Pull an enemy 2 tiles toward you, 5 damage" },
  drag_down:  { name: "Drag Down", kind: "pull", power: 6, range: 3, cd: 2, text: "Harpoon an enemy into lower ground, 6 damage" },
  pin_shot:   { name: "Pin Shot", kind: "slow", power: 6, range: 3, cd: 2, text: "6 damage and the target is slowed (move 1)" },
  stonewall:  { name: "Stonewall", kind: "shield_all", power: 6, range: 0, cd: 4, text: "Whole squad gains 6 shield" },
  quake:      { name: "Quake Step", kind: "aoe", power: 6, range: 1, cd: 3, text: "6 damage around you; cracked tiles drop 1 height" },
  mend:       { name: "Mend", kind: "heal", power: 12, range: 3, cd: 2, text: "Heal an ally for 12" },
  dry_light:  { name: "Dry Light", kind: "dry", power: 0, range: 2, cd: 3, text: "Raise tiles around an ally by 1 height" },
  second_dawn:{ name: "Second Dawn", kind: "heal_all", power: 7, range: 0, cd: 5, text: "Heal the whole squad for 7" },
  riposte:    { name: "Riposte", kind: "strike", power: 11, range: 1, cd: 2, text: "11 damage; if it kills, act again" },
  lunge:      { name: "Lunge", kind: "lunge", power: 8, range: 3, cd: 3, text: "Dash to an enemy and strike for 8" },
  cluster:    { name: "Cluster Shell", kind: "blast", power: 8, range: 4, cd: 3, text: "8 splash damage in a plus shape, ignores cover" },
  flare:      { name: "Flare", kind: "mark", power: 4, range: 4, cd: 2, text: "Mark an enemy: +4 damage taken, cover removed" },
  freeze:     { name: "Freeze Flood", kind: "freeze", power: 0, range: 3, cd: 3, text: "Freeze drowned tiles around a point into safe ice" },
  shatter:    { name: "Shatter", kind: "strike", power: 9, range: 3, cd: 2, text: "9 damage, +5 more if the target stands in water" },
  call_crab:  { name: "Call Crab", kind: "summon", power: 0, range: 1, cd: 5, text: "Summon a loyal Shore Crab beside you" },
  pack_bite:  { name: "Pack Bite", kind: "strike", power: 7, range: 2, cd: 2, text: "7 damage, +3 per ally beside the target" },
  foresee:    { name: "Foresee", kind: "hint", power: 0, range: 0, cd: 1, text: "The Oracle searches every move: best play glows" },
  swap_fate:  { name: "Swap Fate", kind: "swap", power: 0, range: 4, cd: 3, text: "Swap places with any unit: rescue or doom them" },
  still_water:{ name: "Still Water", kind: "freeze_all", power: 0, range: 0, cd: 5, text: "Freeze the flood clock for 2 rounds" },
  crab_snap:  { name: "Crab Snap", kind: "strike", power: 6, range: 1, cd: 1, text: "The crab snaps for 6" },
  banner_wave:{ name: "Banner Wave", kind: "buff", power: 2, range: 3, cd: 3, text: "Allies in 3 tiles: +2 damage, +1 move" },
};
export const ABILITY_COUNT = Object.keys(ABILITIES).length; // 26

export const ENEMIES = {
  minnow:   { name: "Minnow", glyph: "m", color: "#fb7185", hp: 12, move: 5, range: 1, dmg: 5, armor: 0, speed: 8, ai: "charger", text: "Fast swarm fish" },
  brute:    { name: "Reef Brute", glyph: "B", color: "#dc2626", hp: 40, move: 3, range: 1, dmg: 12, armor: 3, speed: 3, ai: "brute", text: "Slow wall of coral" },
  spitter:  { name: "Spitter", glyph: "s", color: "#f97316", hp: 18, move: 4, range: 3, dmg: 7, armor: 0, speed: 6, ai: "sniper", text: "Keeps its distance" },
  eel:      { name: "Eel Lancer", glyph: "e", color: "#a855f7", hp: 20, move: 6, range: 2, dmg: 8, armor: 1, speed: 9, ai: "flanker", text: "Hunts your back line" },
  mender:   { name: "Tide Mender", glyph: "✚", color: "#f43f5e", hp: 20, move: 4, range: 3, dmg: 4, armor: 0, speed: 6, ai: "healer", text: "Heals the enemy force" },
  spawner:  { name: "Broodmother", glyph: "Ω", color: "#be123c", hp: 30, move: 2, range: 2, dmg: 6, armor: 2, speed: 4, ai: "summoner", text: "Spawns Minnows" },
  shell:    { name: "Shellguard", glyph: "◉", color: "#b91c1c", hp: 34, move: 3, range: 1, dmg: 8, armor: 5, speed: 4, ai: "shielder", text: "Shields nearby allies" },
  bomber:   { name: "Powder Crab", glyph: "✸", color: "#ea580c", hp: 14, move: 5, range: 1, dmg: 6, armor: 0, speed: 7, ai: "bomber", text: "Explodes on death" },
  drainer:  { name: "Drainer", glyph: "Ψ", color: "#7e22ce", hp: 22, move: 4, range: 3, dmg: 6, armor: 1, speed: 7, ai: "drainer", text: "Steals life, feeds flood" },
  captain:  { name: "Drowned Captain", glyph: "♟", color: "#991b1b", hp: 46, move: 4, range: 2, dmg: 11, armor: 3, speed: 6, ai: "captain", text: "Buffs its crew" },
  tyrant:   { name: "TIDE TYRANT", glyph: "♛", color: "#7f1d1d", hp: 95, move: 3, range: 3, dmg: 13, armor: 4, speed: 5, ai: "boss", text: "Two phases: at half health the flood surges" },
};
export const ENEMY_COUNT = Object.keys(ENEMIES).length; // 11

export const BOONS = [
  { id: "high_boots", name: "High-Ground Boots", icon: "▲", text: "Squad +1 move uphill and on high tiles" },
  { id: "gills", name: "Glass Gills", icon: "≋", text: "Drowning damage halved for your squad" },
  { id: "banner_cloth", name: "Sun Banner Cloth", icon: "⚑", text: "All heroes +2 damage" },
  { id: "stone_skin", name: "Stone Skin", icon: "⬢", text: "All heroes +2 armor" },
  { id: "slow_tide", name: "Slow Tide Charm", icon: "◐", text: "Flood needs +2 progress to rise" },
  { id: "swift_tide", name: "Hungry Tide", icon: "🌊", text: "Kills give +1 extra flood progress (drown them faster)" },
  { id: "medic", name: "Field Medic Kit", icon: "✚", text: "Heal 30% after every mission" },
  { id: "recruit_duelist", name: "Recruit: Duelist", icon: "D", text: "The Duelist joins, replacing your weakest hero" },
  { id: "recruit_mortar", name: "Recruit: Mortar", icon: "M", text: "The Mortar joins, replacing your weakest hero" },
  { id: "recruit_frost", name: "Recruit: Frostbinder", icon: "F", text: "The Frostbinder joins, replacing your weakest hero" },
  { id: "recruit_beast", name: "Recruit: Beastfriend", icon: "K", text: "The Beastfriend joins, replacing your weakest hero" },
  { id: "recruit_oracle", name: "Recruit: Oracle", icon: "O", text: "The Oracle joins, replacing your weakest hero" },
  { id: "second_wind", name: "Second Wind", icon: "↺", text: "Once per mission, a fallen hero rises at 1 HP" },
  { id: "glass_blades", name: "Glass Blades", icon: "◆", text: "+4 damage from higher ground" },
  { id: "deep_pockets", name: "Deep Pockets", icon: "●", text: "Ability cooldowns -1 (minimum 1)" },
  { id: "tide_shield", name: "Tide Shield", icon: "⛨", text: "Start each mission with 8 shield each" },
  { id: "flood_feast", name: "Flood Feast", icon: "♥", text: "When the flood rises, heal 4 if you stand high" },
  { id: "last_banner", name: "Last Banner", icon: "⚑", text: "If only one hero stands, they deal double damage" },
];
export const BOON_COUNT = BOONS.length; // 18

export const MODES = [
  { id: "campaign", name: "CAMPAIGN", text: "10 missions up the drowning coast" },
  { id: "skirmish", name: "SKIRMISH", text: "Random map, random enemy force" },
  { id: "endless", name: "ENDLESS FLOOD", text: "Waves until the water takes you" },
  { id: "bossrush", name: "BOSS RUSH", text: "Captains and the Tyrant, back to back" },
  { id: "puzzle", name: "FLOOD PUZZLE", text: "Win in 3 rounds: use the water as a weapon" },
];
