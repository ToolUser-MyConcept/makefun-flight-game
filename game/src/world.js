// The Ember Isles: six dusk sorties for the night-mail flying boat Gloamwing.
// Palettes, weather and ring lines are generated per sortie from the run seed.
import { makeRng } from './rng.js';

export const SORTIES = [
  { name: 'First Light Run', place: 'Kestrel Harbour → Brine Cay', rings: 6, wind: 0, rain: 0,
    ash: 0, night: 0, fuel: 100, brief: 'Thread the harbour rings before the lamps come on. Gentle air, warm light.',
    sky: ['#2b1b4d', '#7a2e5e', '#e2603f', '#ffb36b'], sea: '#27355e', sun: 0.72 },
  { name: 'Saltwind Post', place: 'Brine Cay → Gullspire', rings: 8, wind: 14, rain: 0,
    ash: 0, night: 0.25, fuel: 95, brief: 'A crosswind off the salt flats pushes you sideways. Crab into it, drop the mail pouch on the lit jetty (SPACE).',
    sky: ['#1d1b45', '#5e2a63', '#c94f4f', '#ff9e5e'], sea: '#1f2c52', sun: 0.55, drop: true },
  { name: 'Ashfall Courier', place: 'Gullspire → Mount Vesper', rings: 8, wind: 6, rain: 0,
    ash: 1, night: 0.4, fuel: 95, brief: 'Mount Vesper is breathing ash. Grey veils eat hull and hide the rings — fly the lit line.',
    sky: ['#241a33', '#4a2c44', '#8a4a3a', '#d98a52'], sea: '#232741', sun: 0.4 },
  { name: 'Night Ferry', place: 'Mount Vesper → Lantern Rock', rings: 9, wind: 8, rain: 0,
    ash: 0, night: 1, fuel: 90, brief: 'Full dark. The lighthouse sweeps the channel; rings burn amber. Drop the pouch on the rock jetty (SPACE).',
    sky: ['#050914', '#0d1633', '#1c2a52', '#31497a'], sea: '#0a1226', sun: 0.08, drop: true },
  { name: 'Storm Gate', place: 'Lantern Rock → The Teeth', rings: 10, wind: 26, rain: 1,
    ash: 0, night: 0.7, fuel: 92, brief: 'A squall line sits on the Teeth. Gusts, rain, lightning — hold her steady and punch through.',
    sky: ['#0a1024', '#1a2340', '#33415e', '#5a6a86'], sea: '#101a30', sun: 0.18 },
  { name: 'Homecoming', place: 'The Teeth → Kestrel Harbour', rings: 7, wind: 10, rain: 0,
    ash: 0, night: 0.15, fuel: 100, brief: 'Dawn again. Thread the last rings, then put her down on the harbour strip: centred, gentle, not too fast.',
    sky: ['#2e2150', '#8a3a63', '#e8703f', '#ffc46b'], sea: '#2b3a66', sun: 0.85, landing: true },
];

export const REFITS = [
  { id: 'engine', name: 'Brassheart Engine', desc: '+12% top speed, quicker throttle', cost: 120 },
  { id: 'tank', name: 'Long Tank', desc: '+25 fuel every sortie', cost: 100 },
  { id: 'hull', name: 'Cedar Hull Plating', desc: '+30 hull, ash bites less', cost: 110 },
  { id: 'lamp', name: 'Storm Lanterns', desc: 'Rings glow sooner in dark & ash', cost: 80 },
];

// Build one sortie's course: rings down the line, islands and spires beside it,
// a mail-drop jetty or a landing strip at the end.
export function buildCourse(sortie, seed) {
  const rng = makeRng(seed * 7919 + sortie.rings * 131);
  const rings = [];
  let x = 0, y = 300;
  for (let i = 0; i < sortie.rings; i++) {
    x = Math.max(-260, Math.min(260, x + (rng() - 0.5) * 340));
    y = Math.max(150, Math.min(520, y + (rng() - 0.5) * 260));
    rings.push({ z: 900 + i * 780, x, y, r: 62, hit: null });
  }
  const endZ = 900 + sortie.rings * 780 + 700;
  const islands = [];
  for (let i = 0; i < 46; i++) {
    const side = rng() < 0.5 ? -1 : 1;
    islands.push({
      z: rng() * (endZ + 1600), x: side * (420 + rng() * 1500),
      w: 260 + rng() * 620, h: 60 + rng() * 240, hue: rng(),
      town: rng() < 0.4, peak: rng(),
    });
  }
  const spires = [];
  for (let i = 0; i < 14; i++) {
    spires.push({ z: 700 + rng() * endZ, x: (rng() - 0.5) * 900, h: 180 + rng() * 300, w: 40 + rng() * 50 });
  }
  const clouds = [];
  for (let i = 0; i < 60; i++) {
    clouds.push({ z: rng() * (endZ + 2000), x: (rng() - 0.5) * 2600, y: 480 + rng() * 420, s: 90 + rng() * 220, a: 0.25 + rng() * 0.5 });
  }
  return { rings, islands, spires, clouds, endZ,
    drop: sortie.drop ? { z: endZ - 500, x: (rng() - 0.5) * 300, done: false } : null,
    strip: sortie.landing ? { z: endZ - 300 } : null };
}
