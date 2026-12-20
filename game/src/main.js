// GLOAMWING — dusk mail over the Ember Isles.
// A complete original flight game: six sorties, amber ring gates, crosswinds,
// ash, night flying, a storm line, mail drops, harbour refits and a graded
// homecoming landing. Static files only; no network, no external assets.
import { SORTIES, REFITS, buildCourse } from './world.js';
import { drawWorld, drawPlane } from './render.js';
import { drawHud, drawTitle, drawBriefing, drawRefit, drawDebrief, drawPause } from './hud.js';
import { Sound } from './audio.js';
import { clamp, lerp, makeRng } from './rng.js';

const cv = document.getElementById('cv');
const ctx = cv.getContext('2d');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 7);
const shot = params.get('shot');

const st = {
  W: 1280, H: 800, t: 0, mode: 'title', sortieIdx: 0,
  sortie: SORTIES[0], course: null,
  plane: { x: 0, y: 320, z: 0, speed: 150, bank: 0, pitch: 0, throttle: 0.62, heading: 42 },
  fuel: 100, fuelMax: 100, hull: 100, hullMax: 100,
  score: 0, coins: 0, streak: 0, bestStreak: 0, mail: true,
  refits: {}, refitSel: 0, particles: [], shake: 0, flash: 0,
  msg: '', msgUntil: 0, msgCol: '#ffe3ae', objective: '',
  windNow: 0, horizon: 368, debrief: null, pouches: [],
  stats: { rings: 0, ringsTotal: 0, drops: 0, sorties: 0 },
};
const sound = new Sound();
const keys = {};
let mouse = null, lastFlash = 0;

function fit() {
  const s = Math.min(innerWidth / st.W, innerHeight / st.H);
  cv.style.width = `${Math.floor(st.W * s)}px`;
  cv.style.height = `${Math.floor(st.H * s)}px`;
}
addEventListener('resize', fit); fit();

function say(text, col = '#ffe3ae', dur = 2.2) {
  st.msg = text; st.msgCol = col; st.msgUntil = st.t + dur;
}

function startSortie(idx) {
  st.sortieIdx = idx;
  st.sortie = SORTIES[idx];
  st.course = buildCourse(st.sortie, seed + idx * 17);
  st.fuelMax = st.sortie.fuel + (st.refits.tank ? 25 : 0);
  st.hullMax = 100 + (st.refits.hull ? 30 : 0);
  st.fuel = st.fuelMax; st.hull = st.hullMax;
  st.plane = { x: 0, y: 320, z: 0, speed: 150, bank: 0, pitch: 0, throttle: 0.62, heading: 42 };
  st.streak = 0; st.mail = true; st.pouches = []; st.particles = [];
  st.objective = st.sortie.drop ? 'Thread the rings, drop the pouch on the jetty'
    : st.sortie.landing ? 'Thread the rings, then land on the strip'
    : 'Thread every amber ring';
  st.mode = 'brief';
}

function beginFlight() {
  st.mode = 'fly';
  sound.start();
  say(st.sortie.name, '#ffe3ae', 2.4);
}

function endSortie(kind, detail) {
  const ringsHit = st.course.rings.filter(r => r.hit === true).length;
  const ringsAll = st.course.rings.length;
  const earned = ringsHit * 40 + (st.mail ? 0 : 90) + Math.round(st.hull) + Math.round(st.fuel);
  if (kind === 'done') {
    st.coins += earned; st.stats.sorties++;
    st.stats.rings += ringsHit; st.stats.ringsTotal += ringsAll;
    if (!st.mail) st.stats.drops++;
  }
  const last = st.sortieIdx === SORTIES.length - 1;
  if (kind === 'done' && last) {
    const total = st.score;
    const grade = total > 5200 ? 'S — Postmaster of the Isles' : total > 4200 ? 'A — Dawn Courier'
      : total > 3200 ? 'B — Steady Wing' : 'C — The mail got through';
    st.debrief = {
      title: 'Dawn Delivered',
      text: `Six sorties, one long night, and every harbour lamp lit behind you. ${detail || ''}`,
      rows: [['Final score', total.toLocaleString('en-US')],
        ['Rings threaded', `${st.stats.rings}/${st.stats.ringsTotal}`],
        ['Mail drops', String(st.stats.drops)],
        ['Best streak', `×${st.bestStreak}`],
        ['Grade', grade]],
      next: 'ENTER — FLY THE NIGHT AGAIN',
    };
    st.mode = 'final'; sound.fanfare();
    return;
  }
  st.debrief = {
    title: kind === 'done' ? 'Sortie Complete' : kind === 'crash' ? 'Down in the Drink' : 'Out of Fuel',
    text: detail || (kind === 'done'
      ? `${st.sortie.place.split('→')[1].trim()} takes the mail sacks and lights the kettle.`
      : 'The harbour launch tows Gloamwing home. The mail, mostly, is dry.'),
    rows: [['Rings', `${ringsHit}/${ringsAll}`],
      ['Mail', st.mail ? 'still aboard' : 'delivered'],
      ['Hull / fuel left', `${Math.max(0, Math.round(st.hull))} / ${Math.max(0, Math.round(st.fuel))}`],
      ['Coins earned', kind === 'done' ? `◉ ${earned}` : '—'],
      ['Score', st.score.toLocaleString('en-US')]],
    next: kind === 'done' ? 'ENTER — HARBOUR REFIT' : 'ENTER — FLY IT AGAIN',
  };
  st.mode = kind === 'done' ? 'debrief' : 'failed';
  if (kind === 'done') sound.fanfare();
}

function burst(x, y, z, n, col, spread = 60, r = 7) {
  for (let i = 0; i < n; i++) {
    st.particles.push({
      x: x + (Math.random() - 0.5) * spread, y: y + (Math.random() - 0.5) * spread,
      z: z + (Math.random() - 0.5) * 40, life: 0.6 + Math.random() * 0.7,
      col, r: r * (0.5 + Math.random()),
    });
  }
}

function update(dt) {
  st.t += dt;
  st.shake = Math.max(0, st.shake - dt * 26);
  st.flash = Math.max(0, st.flash - dt * 5);
  for (const p of st.particles) { p.life -= dt * 0.8; p.y -= dt * 22; }
  st.particles = st.particles.filter(p => p.life > 0);
  if (st.mode !== 'fly') { sound.engine(0, 0, false); return; }

  const pl = st.plane, s = st.sortie;
  // Steering: keys, or hold the mouse and she banks toward the pointer.
  let bankIn = (keys.ArrowRight || keys.KeyD ? 1 : 0) - (keys.ArrowLeft || keys.KeyA ? 1 : 0);
  let pitchIn = (keys.ArrowUp || keys.KeyW ? 1 : 0) - (keys.ArrowDown || keys.KeyS ? 1 : 0);
  if (mouse) {
    bankIn = clamp((mouse.x - st.W / 2) / 260, -1, 1);
    pitchIn = clamp((st.H * 0.55 - mouse.y) / 220, -1, 1);
  }
  pl.bank = lerp(pl.bank, bankIn * 0.85, 1 - Math.pow(0.0018, dt));
  pl.pitch = lerp(pl.pitch, pitchIn, 1 - Math.pow(0.0025, dt));
  if (keys.ShiftLeft || keys.ShiftRight) pl.throttle = clamp(pl.throttle + dt * 0.55, 0.12, 1);
  if (keys.ControlLeft || keys.ControlRight) pl.throttle = clamp(pl.throttle - dt * 0.55, 0.12, 1);
  const maxSpeed = st.refits.engine ? 248 : 220;
  const target = 84 + pl.throttle * (maxSpeed - 84) - pl.pitch * 16;
  pl.speed = lerp(pl.speed, target, 1 - Math.pow(0.01, dt));
  // Crosswind with gusts; storm gusts shove harder.
  const gust = Math.sin(st.t * 0.7 + pl.z * 0.001) + Math.sin(st.t * 2.3) * 0.5;
  st.windNow = s.wind * (0.7 + 0.45 * gust);
  pl.x += (pl.bank * 235 + st.windNow * 2.6) * dt;
  pl.y += pl.pitch * 205 * dt - (pl.speed < 105 ? (105 - pl.speed) * 0.55 * dt : 0);
  pl.heading = 42 + pl.bank * 38;
  const prevZ = pl.z;
  pl.z += pl.speed * 2.35 * dt;
  pl.x = clamp(pl.x, -640, 640);
  pl.y = clamp(pl.y, 26, 680);
  st.horizon = st.H * 0.46 + pl.pitch * 74;
  st.fuel -= dt * (0.55 + pl.throttle * 0.85);
  sound.engine(pl.throttle, pl.speed, true);
  // Exhaust puffs.
  if (Math.random() < 0.75) {
    st.particles.push({ x: pl.x + (Math.random() - 0.5) * 26, y: pl.y - 14, z: pl.z - 30,
      life: 0.55, col: 'rgba(230,215,200,0.8)', r: 9 });
  }
  // Lightning in the storm.
  if (s.rain && st.t - lastFlash > 2.6 + Math.random() * 3) {
    lastFlash = st.t; st.flash = 1; setTimeout(() => sound.thunder(), 420);
  }
  // Ash eats the hull.
  if (s.ash) {
    st.hull -= dt * (st.refits.hull ? 0.55 : 0.95);
    if (Math.random() < 0.3) burst(pl.x, pl.y, pl.z + 120, 2, 'rgba(190,170,175,0.9)', 160, 5);
  }
  // Rings: judged as she crosses the gate plane.
  for (const r of st.course.rings) {
    if (r.hit !== null || prevZ >= r.z || pl.z < r.z) continue;
    const dx = pl.x - r.x, dy = pl.y - r.y;
    if (dx * dx + dy * dy <= r.r * r.r) {
      r.hit = true; st.streak++; st.bestStreak = Math.max(st.bestStreak, st.streak);
      const pts = 150 + st.streak * 25;
      st.score += pts; st.fuel = Math.min(st.fuelMax, st.fuel + 3);
      say(`Ring! +${pts}${st.streak > 2 ? `  streak ×${st.streak}` : ''}`, '#7dffb0', 1.5);
      sound.chime(st.streak);
      burst(r.x, r.y, r.z, 26, '#ffc46b', 110, 7);
    } else {
      r.hit = false; st.streak = 0;
      say('Missed the gate', '#ff9a7a', 1.4); sound.miss();
    }
  }
  // Rock spires bite.
  for (const sp of st.course.spires) {
    if (Math.abs(pl.z - sp.z) < 26 && Math.abs(pl.x - sp.x) < sp.w && pl.y < sp.h) {
      if (!sp.hitAt || st.t - sp.hitAt > 1.2) {
        sp.hitAt = st.t; st.hull -= 16; st.shake = 15; st.streak = 0;
        say('Rock strike!', '#ff7a5a', 1.6); sound.thud();
        burst(pl.x, pl.y, pl.z + 40, 22, '#ffb36b', 90, 6);
      }
    }
  }
  // Sea strike.
  if (pl.y <= 30 && pl.speed > 0) {
    if (st.course.strip && pl.z > st.course.strip.z - 520) return land();
    st.hull -= dt * 26; st.shake = Math.max(st.shake, 6);
    if (st.hull <= 0) return endSortie('crash', 'She settles onto the swell, mail sacks bobbing beside her.');
  }
  // Mail pouch physics.
  for (const pouch of st.pouches) {
    pouch.vy -= 300 * dt; pouch.y += pouch.vy * dt;
    pouch.z += pl.speed * 1.7 * dt; pouch.x += st.windNow * 1.4 * dt;
    if (pouch.y <= 4 && !pouch.landed) {
      pouch.landed = true;
      const d = st.course.drop;
      const dist = d ? Math.hypot(pouch.x - d.x, (pouch.z - d.z) * 0.55) : 999;
      if (d && dist < 190) {
        d.done = true; st.score += 400; say('Mail delivered! +400', '#7dffb0', 2.2);
        sound.chime(6); burst(d.x, 30, d.z, 30, '#7dffb0', 130, 7);
      } else {
        say('Pouch in the sea…', '#ff9a7a', 1.8); sound.miss();
        burst(pouch.x, 12, pouch.z, 18, '#cfe4ff', 70, 6);
      }
    }
  }
  st.pouches = st.pouches.filter(p => !p.landed);
  // End of the line.
  if (pl.z >= st.course.endZ) {
    if (st.course.strip) return land(true);
    return endSortie('done');
  }
  if (st.fuel <= 0) return endSortie('fuel');
  if (st.hull <= 0) return endSortie('crash');
}

function land(overshot = false) {
  const pl = st.plane;
  const centre = Math.abs(pl.x);
  const gentle = pl.pitch > -0.55;
  const speedOk = pl.speed < 178;
  if (centre < 150 && gentle && speedOk && pl.y < 115) {
    const grade = centre < 55 && pl.speed < 150 ? 'Greased it — the harbour cheers!'
      : centre < 100 ? 'A tidy arrival, spray over the bow.' : 'Bumpy, but she is home.';
    st.score += centre < 55 ? 600 : centre < 100 ? 400 : 220;
    say('Touchdown!', '#7dffb0', 2.4);
    burst(pl.x, 20, pl.z + 60, 40, '#cfe4ff', 180, 8);
    return endSortie('done', grade);
  }
  const why = overshot && pl.y >= 115 ? 'You sail clean over the strip into the dark — descend earlier.'
    : centre >= 150 ? 'Too far off the centreline — the mooring posts win.'
    : !speedOk ? 'Too hot: she bounces off the harbour chop.'
    : 'Nose down at the water. The launch crew winces.';
  st.hull = Math.min(st.hull, 12);
  return endSortie('crash', why);
}

function dropMail() {
  if (st.mode !== 'fly' || !st.mail) return;
  st.mail = false;
  st.pouches.push({ x: st.plane.x, y: st.plane.y - 16, z: st.plane.z + 30, vy: 0, landed: false });
  sound.whistle();
  say('Pouch away!', '#ffe3ae', 1.4);
}

function draw() {
  ctx.clearRect(0, 0, st.W, st.H);
  drawWorld(ctx, st);
  if (st.mode !== 'title') drawPlane(ctx, st);
  else drawPlane(ctx, st);
  if (st.mode === 'fly' || st.mode === 'pause') drawHud(ctx, st);
  if (st.mode === 'title') drawTitle(ctx, st);
  if (st.mode === 'brief') { drawHud(ctx, st); drawBriefing(ctx, st); }
  if (st.mode === 'refit') drawRefit(ctx, st);
  if (['debrief', 'failed', 'final'].includes(st.mode)) drawDebrief(ctx, st);
  if (st.mode === 'pause') drawPause(ctx, st);
  // Pouches in flight.
  for (const pouch of st.pouches) {
    const dz = pouch.z - st.plane.z;
    if (dz < 10) continue;
    const s = 560 / dz;
    const x = st.W / 2 + (pouch.x - st.plane.x) * s;
    const y = st.horizon + (st.plane.y - pouch.y) * s;
    ctx.fillStyle = '#a8845a';
    ctx.beginPath(); ctx.ellipse(x, y, 13 * s * 8, 10 * s * 8, 0.4, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,227,174,0.8)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(x, y - 8); ctx.lineTo(x - 14, y - 30); ctx.moveTo(x, y - 8); ctx.lineTo(x + 14, y - 30); ctx.stroke();
  }
  // Vignette.
  const vg = ctx.createRadialGradient(st.W / 2, st.H / 2, st.H * 0.42, st.W / 2, st.H / 2, st.H * 0.95);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(5,3,14,0.42)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, st.W, st.H);
}

addEventListener('keydown', (e) => {
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
  if (e.repeat) { keys[e.code] = true; return; }
  keys[e.code] = true;
  sound.start();
  if (e.code === 'KeyM') { sound.muted = !sound.muted; say(sound.muted ? 'Sound off' : 'Sound on'); }
  if (st.mode === 'title' && (e.code === 'Enter' || e.code === 'Space')) {
    st.score = 0; st.coins = 0; st.refits = {}; st.bestStreak = 0;
    st.stats = { rings: 0, ringsTotal: 0, drops: 0, sorties: 0 };
    startSortie(0);
  } else if (st.mode === 'brief' && e.code === 'Enter') beginFlight();
  else if (st.mode === 'fly') {
    if (e.code === 'Space') dropMail();
    if (e.code === 'KeyP' || e.code === 'Escape') st.mode = 'pause';
  } else if (st.mode === 'pause') {
    if (e.code === 'KeyP' || e.code === 'Escape') st.mode = 'fly';
    if (e.code === 'KeyR') startSortie(st.sortieIdx);
    if (e.code === 'KeyQ') { st.mode = 'title'; startSortie(0); st.mode = 'title'; }
  } else if (st.mode === 'debrief' && e.code === 'Enter') { st.mode = 'refit'; st.refitSel = 0; }
  else if (st.mode === 'failed' && e.code === 'Enter') startSortie(st.sortieIdx);
  else if (st.mode === 'final' && e.code === 'Enter') { st.mode = 'title'; startSortie(0); st.mode = 'title'; }
  else if (st.mode === 'refit') {
    if (e.code === 'ArrowUp' || e.code === 'KeyW') st.refitSel = (st.refitSel + REFITS.length - 1) % REFITS.length;
    if (e.code === 'ArrowDown' || e.code === 'KeyS') st.refitSel = (st.refitSel + 1) % REFITS.length;
    if (e.code === 'Enter') {
      const r = REFITS[st.refitSel];
      if (!st.refits[r.id] && st.coins >= r.cost) {
        st.coins -= r.cost; st.refits[r.id] = true; sound.chime(4);
      } else sound.miss();
    }
    if (e.code === 'Space') startSortie(st.sortieIdx + 1);
  }
});
addEventListener('keyup', (e) => { keys[e.code] = false; });
cv.addEventListener('pointerdown', (e) => {
  sound.start();
  const r = cv.getBoundingClientRect();
  mouse = { x: (e.clientX - r.left) / r.width * st.W, y: (e.clientY - r.top) / r.height * st.H };
  if (st.mode === 'title') { st.score = 0; st.coins = 0; st.refits = {}; startSortie(0); }
  else if (st.mode === 'brief') beginFlight();
});
cv.addEventListener('pointermove', (e) => {
  if (!mouse) return;
  const r = cv.getBoundingClientRect();
  mouse = { x: (e.clientX - r.left) / r.width * st.W, y: (e.clientY - r.top) / r.height * st.H };
});
addEventListener('pointerup', () => { mouse = null; });

// Deterministic screenshot states: ?shot=start|play|storm|land&seed=1
function setupShot(name) {
  const rng = makeRng(seed);
  if (name === 'start') {
    startSortie(0); st.mode = 'title'; st.t = 2.4;
    st.plane.z = 120; st.plane.y = 330; st.plane.bank = 0.18;
  } else if (name === 'play') {
    startSortie(1); st.mode = 'fly'; st.t = 6.2;
    st.score = 1250; st.coins = 180; st.streak = 4; st.bestStreak = 4;
    st.plane.z = st.course.rings[2].z - 400; st.plane.x = st.course.rings[2].x * 0.6;
    st.plane.y = st.course.rings[2].y; st.plane.bank = 0.34; st.plane.speed = 186;
    st.course.rings[0].hit = true; st.course.rings[1].hit = true;
    st.fuel = 71; st.hull = 88; st.windNow = 15;
    say('Ring! +250  streak ×4', '#7dffb0', 99);
  } else if (name === 'storm') {
    startSortie(4); st.mode = 'fly'; st.t = 9.7;
    st.score = 3400; st.coins = 420; st.streak = 6;
    st.refits = { engine: true, lamp: true };
    st.plane.z = st.course.rings[3].z - 420; st.plane.x = st.course.rings[3].x * 0.5;
    st.plane.y = st.course.rings[3].y + 30; st.plane.bank = -0.42;
    st.plane.speed = 204; st.plane.throttle = 0.9;
    st.course.rings[0].hit = true; st.course.rings[1].hit = true; st.course.rings[2].hit = true;
    st.fuel = 54; st.hull = 67; st.windNow = -24; st.flash = 0.22;
    say('Storm Gate — hold her steady', '#ffe3ae', 99);
  } else if (name === 'land') {
    startSortie(5); st.mode = 'fly'; st.t = 4.8;
    st.score = 4650; st.coins = 610; st.streak = 5;
    st.refits = { engine: true, tank: true, hull: true, lamp: true };
    st.plane.z = st.course.strip.z - 980; st.plane.x = 26; st.plane.y = 118;
    st.plane.bank = 0.08; st.plane.pitch = -0.18; st.plane.speed = 142; st.plane.throttle = 0.34;
    st.course.rings.forEach((r, i) => { if (i < 6) r.hit = true; });
    st.fuel = 38; st.hull = 82; st.windNow = 9;
    say('Harbour strip ahead — centre her', '#ffe3ae', 99);
  }
  st.horizon = st.H * 0.46 + st.plane.pitch * 74;
  void rng;
  draw();
}

startSortie(0);
st.mode = 'title';
if (shot) {
  setupShot(shot);
} else {
  let last = performance.now();
  const frame = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    update(dt);
    draw();
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
// Exposed for automated play-testing.
window.__gloamwing = { st, startSortie, beginFlight };
