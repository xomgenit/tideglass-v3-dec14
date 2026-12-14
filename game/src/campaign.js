// The 10-mission campaign: a coast that drowns a little more every map.
// Heights 0 (seabed) .. 3 (cliff). Flood level N drowns every tile below N.

export const MISSIONS = [
  { name: "1. First Water", goal: "Defeat the Minnows. Watch the flood bar!", floodStart: 1,
    heights: ["1122332211","1112222111","0111222110","0112222110","1112222111","1122332211","1112222111"],
    cover:   ["..........","..T....T..","..........","...R..R...","..........","..T....T..",".........."],
    enemies: [["minnow",8,1],["minnow",8,3],["minnow",8,5],["spitter",9,3]] },
  { name: "2. The Sunken Road", goal: "The road floods first. Hold the causeway.", floodStart: 1,
    heights: ["2221111222","2211111122","2210000122","3310000133","2210000122","2211111122","2221111222"],
    cover:   ["..T....T..","..........","....RR....","..........","....RR....","..........","..T....T.."],
    enemies: [["minnow",7,2],["eel",8,4],["spitter",9,1],["spitter",9,5],["brute",8,3]] },
  { name: "3. Powder Shore", goal: "Powder Crabs explode. Kill them in the water.", floodStart: 1,
    heights: ["1112223332","1112222221","0011122211","0011122211","1112222221","1112223332","1111111111"],
    cover:   ["..........","...T..R...","..........","..R....T..","..........","...T..R...",".........."],
    enemies: [["bomber",7,2],["bomber",7,4],["minnow",8,3],["mender",9,3],["spitter",9,1]] },
  { name: "4. Broodmother's Pool", goal: "She spawns Minnows. Drown the pool or rush her.", floodStart: 1,
    heights: ["2222111122","2221000122","2211000112","3311000133","2211000112","2221000122","2222111122"],
    cover:   ["..T....T..","..........","....TT....","..........","....TT....","..........","..T....T.."],
    enemies: [["spawner",8,3],["minnow",7,2],["minnow",7,4],["shell",7,3],["eel",9,1]] },
  { name: "5. The Glass Steps", goal: "Terraces: every kill floods the step below.", floodStart: 1,
    heights: ["3332221110","3332221110","2221110000","2221110000","2221110000","3332221110","3332221110"],
    cover:   ["...T......","......R...","..........","..R....T..","..........","......R...","...T......"],
    enemies: [["spitter",9,1],["spitter",9,5],["eel",8,3],["brute",7,2],["mender",9,3],["minnow",8,5]] },
  { name: "6. Drainer Fen", goal: "Drainers feed the flood with every hit.", floodStart: 2,
    heights: ["2222222222","2211111122","2211001122","3311001133","2211001122","2211111122","2222222222"],
    cover:   ["..T.T..T..","..........","...R..R...","..........","...R..R...","..........","..T.T..T.."],
    enemies: [["drainer",8,2],["drainer",8,4],["eel",7,3],["shell",7,1],["spitter",9,3]] },
  { name: "7. Captain's Wreck", goal: "The Drowned Captain buffs his crew. Sink him first.", floodStart: 1,
    heights: ["1112222111","1122332211","0122332210","0123333210","0122332210","1122332211","1112222111"],
    cover:   ["..........","..R....R..","..........","...T..T...","..........","..R....R..",".........."],
    enemies: [["captain",8,3],["brute",7,2],["brute",7,4],["mender",9,2],["spitter",9,4],["minnow",6,3]] },
  { name: "8. Two Rivers", goal: "Two channels, one high island. Choose your ground.", floodStart: 2,
    heights: ["1100220011","1100220011","2211331122","2211331122","2211331122","1100220011","1100220011"],
    cover:   ["..........","..T....T..","..........","....RR....","..........","..T....T..",".........."],
    enemies: [["eel",8,1],["eel",8,5],["drainer",9,3],["bomber",7,3],["shell",8,3],["spitter",9,0]] },
  { name: "9. The Last Lighthouse", goal: "Hold the light rock. The flood starts at level 2.", floodStart: 2,
    heights: ["1111111111","1122222211","1123332211","1123332211","1123332211","1122222211","1111111111"],
    cover:   ["..T....T..","..........","....TT....","..........","....TT....","..........","..T....T.."],
    enemies: [["captain",8,3],["spawner",9,1],["drainer",9,5],["brute",7,3],["eel",8,5],["mender",9,3]] },
  { name: "10. THE TIDE TYRANT", goal: "Two phases. At half health, the flood SURGES.", floodStart: 1,
    heights: ["2221111222","2211111122","2211000122","3311000133","2211000122","2211111122","2221111222"],
    cover:   ["..T....T..","..........","....RR....","...T..T...","....RR....","..........","..T....T.."],
    enemies: [["tyrant",8,3],["captain",9,1],["mender",9,5],["eel",7,2],["eel",7,4],["minnow",6,3]] },
];

export function missionByIndex(i) { return MISSIONS[Math.max(0, Math.min(MISSIONS.length - 1, i))]; }

export function randomSkirmish(seed) {
  let s = seed >>> 0 || 1;
  const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  const heights = [], cover = [];
  for (let y = 0; y < 7; y++) {
    let h = "", c = "";
    for (let x = 0; x < 10; x++) {
      const base = x < 3 ? 2 : x > 6 ? 1 : Math.floor(rnd() * 4);
      h += String(Math.max(0, Math.min(3, base)));
      c += rnd() < 0.08 ? (rnd() < 0.5 ? "T" : "R") : ".";
    }
    heights.push(h); cover.push(c);
  }
  const kinds = ["minnow", "brute", "spitter", "eel", "mender", "bomber", "drainer", "shell"];
  const enemies = [];
  for (let i = 0; i < 6; i++) enemies.push([kinds[Math.floor(rnd() * kinds.length)], 7 + Math.floor(rnd() * 3), Math.floor(rnd() * 7)]);
  return { name: "Skirmish", goal: "Defeat the enemy force before the flood takes the map.", floodStart: 1, heights, cover, enemies };
}
