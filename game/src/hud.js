// Cockpit dashboard with lit brass gauges, compass tape, route strip,
// and the parchment-style panels for title, briefing, refit and debrief.
import { clamp, TAU } from './rng.js';
import { SORTIES, REFITS } from './world.js';

const INK = '#f3e2c2', DIM = 'rgba(243,226,194,0.62)', AMBER = '#ffc46b';

export function panel(ctx, x, y, w, h, alpha = 0.78) {
  ctx.save();
  ctx.fillStyle = `rgba(18,12,32,${alpha})`;
  ctx.strokeStyle = 'rgba(232,179,75,0.55)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 14); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = 'rgba(232,179,75,0.22)';
  ctx.beginPath(); ctx.roundRect(x + 5, y + 5, w - 10, h - 10, 10); ctx.stroke();
  ctx.restore();
}

function gauge(ctx, x, y, r, frac, label, value, danger) {
  ctx.save();
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU);
  ctx.fillStyle = '#191128'; ctx.fill();
  ctx.strokeStyle = '#c9963f'; ctx.lineWidth = 3; ctx.stroke();
  ctx.beginPath(); ctx.arc(x, y, r - 5, 0, TAU);
  ctx.strokeStyle = 'rgba(255,214,150,0.25)'; ctx.lineWidth = 1.4; ctx.stroke();
  for (let i = 0; i <= 10; i++) {
    const a = Math.PI * 0.75 + (i / 10) * Math.PI * 1.5;
    const inner = i % 5 === 0 ? r - 13 : r - 9;
    ctx.strokeStyle = i >= 8 && danger ? '#ff7a5a' : 'rgba(243,226,194,0.75)';
    ctx.lineWidth = i % 5 === 0 ? 2.4 : 1.3;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * inner, y + Math.sin(a) * inner);
    ctx.lineTo(x + Math.cos(a) * (r - 6), y + Math.sin(a) * (r - 6));
    ctx.stroke();
  }
  const a = Math.PI * 0.75 + clamp(frac, 0, 1) * Math.PI * 1.5;
  ctx.strokeStyle = danger && frac > 0.82 ? '#ff7a5a' : AMBER;
  ctx.lineWidth = 3.4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x, y);
  ctx.lineTo(x + Math.cos(a) * (r - 12), y + Math.sin(a) * (r - 12)); ctx.stroke();
  ctx.beginPath(); ctx.arc(x, y, 4.6, 0, TAU); ctx.fillStyle = '#e8b34b'; ctx.fill();
  ctx.fillStyle = INK; ctx.textAlign = 'center';
  ctx.font = '700 17px system-ui, sans-serif';
  ctx.fillText(value, x, y + r * 0.52);
  ctx.font = '600 10.5px system-ui, sans-serif'; ctx.fillStyle = DIM;
  ctx.fillText(label, x, y + r * 0.52 + 14);
  ctx.restore();
}

export function drawHud(ctx, st) {
  const { W, H, plane } = st;
  // Top-left: sortie + objective.
  panel(ctx, 22, 20, 352, 86, 0.62);
  ctx.textAlign = 'left'; ctx.fillStyle = AMBER;
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.fillText(`SORTIE ${st.sortieIdx + 1}/6 · ${st.sortie.name.toUpperCase()}`, 40, 46);
  ctx.fillStyle = INK; ctx.font = '600 19px system-ui, sans-serif';
  const ringsDone = st.course.rings.filter(r => r.hit === true).length;
  ctx.fillText(`Rings ${ringsDone}/${st.course.rings.length}   Mail ${st.mail ? 'aboard' : 'delivered'}`, 40, 74);
  ctx.fillStyle = DIM; ctx.font = '500 14px system-ui, sans-serif';
  ctx.fillText(st.objective, 40, 95);
  // Top-right: score, coins, streak.
  panel(ctx, W - 300, 20, 278, 86, 0.62);
  ctx.textAlign = 'right'; ctx.fillStyle = INK;
  ctx.font = '800 30px system-ui, sans-serif';
  ctx.fillText(st.score.toLocaleString('en-US'), W - 44, 58);
  ctx.font = '600 15px system-ui, sans-serif'; ctx.fillStyle = AMBER;
  ctx.fillText(`◉ ${st.coins} coins${st.streak > 1 ? `   streak ×${st.streak}` : ''}`, W - 44, 84);
  // Compass tape.
  const heading = ((Math.round(plane.heading) % 360) + 360) % 360;
  panel(ctx, W / 2 - 190, 20, 380, 46, 0.55);
  ctx.save(); ctx.beginPath(); ctx.roundRect(W / 2 - 182, 26, 364, 34, 8); ctx.clip();
  ctx.textAlign = 'center'; ctx.font = '700 15px system-ui, sans-serif';
  const names = { 0: 'N', 45: 'NE', 90: 'E', 135: 'SE', 180: 'S', 225: 'SW', 270: 'W', 315: 'NW' };
  for (let d = -45; d <= 45; d += 15) {
    const hd = ((heading + d) % 360 + 360) % 360;
    const x = W / 2 + d * 3.1;
    ctx.fillStyle = names[hd] ? AMBER : DIM;
    ctx.fillText(names[hd] || String(hd), x, 49);
  }
  ctx.restore();
  ctx.fillStyle = '#ff7a5a';
  ctx.beginPath(); ctx.moveTo(W / 2 - 7, 62); ctx.lineTo(W / 2 + 7, 62); ctx.lineTo(W / 2, 72); ctx.fill();
  ctx.fillStyle = INK; ctx.font = '700 14px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(`${String(heading).padStart(3, '0')}°`, W / 2, 88);
  // Wind sock readout.
  if (st.sortie.wind) {
    ctx.fillStyle = DIM; ctx.font = '600 14px system-ui, sans-serif';
    ctx.fillText(`crosswind ${st.windNow >= 0 ? '→' : '←'} ${Math.abs(Math.round(st.windNow))} kt`, W / 2, 112);
  }
  // Route strip: progress along the course with ring pips.
  const rx = W / 2 - 260, rw = 520, ry = H - 26;
  ctx.strokeStyle = 'rgba(243,226,194,0.4)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx + rw, ry); ctx.stroke();
  for (const r of st.course.rings) {
    const x = rx + clamp(r.z / st.course.endZ, 0, 1) * rw;
    ctx.beginPath(); ctx.arc(x, ry, 5, 0, TAU);
    ctx.fillStyle = r.hit === true ? '#7dffb0' : r.hit === false ? '#6a6a7e' : AMBER; ctx.fill();
  }
  const px = rx + clamp(plane.z / st.course.endZ, 0, 1) * rw;
  ctx.fillStyle = '#fff3cf';
  ctx.beginPath(); ctx.moveTo(px, ry - 11); ctx.lineTo(px + 7, ry + 5); ctx.lineTo(px - 7, ry + 5); ctx.fill();
  // Dashboard: dark cowl with five lit gauges.
  const dashY = H - 118;
  const dg = ctx.createLinearGradient(0, dashY - 30, 0, H);
  dg.addColorStop(0, 'rgba(26,17,40,0)'); dg.addColorStop(0.35, 'rgba(26,17,40,0.88)');
  dg.addColorStop(1, '#120c22');
  ctx.fillStyle = dg; ctx.fillRect(0, dashY - 30, W, 148);
  ctx.strokeStyle = 'rgba(201,150,63,0.5)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, dashY + 6);
  ctx.quadraticCurveTo(W / 2, dashY - 26, W, dashY + 6); ctx.stroke();
  const maxSpeed = st.refits.engine ? 248 : 220;
  gauge(ctx, 120, dashY + 52, 52, plane.speed / maxSpeed, 'KNOTS', String(Math.round(plane.speed)), true);
  gauge(ctx, 252, dashY + 52, 52, plane.y / 700, 'ALT FT', String(Math.round(plane.y * 1.6)), false);
  gauge(ctx, W - 252, dashY + 52, 52, st.fuel / st.fuelMax, 'FUEL', String(Math.max(0, Math.round(st.fuel))), false);
  gauge(ctx, W - 120, dashY + 52, 52, st.hull / st.hullMax, 'HULL', String(Math.max(0, Math.round(st.hull))), false);
  // Throttle lever.
  const tx = W / 2 - 130, tw = 260;
  ctx.fillStyle = 'rgba(243,226,194,0.18)';
  ctx.beginPath(); ctx.roundRect(tx, dashY + 78, tw, 12, 6); ctx.fill();
  const tg = ctx.createLinearGradient(tx, 0, tx + tw, 0);
  tg.addColorStop(0, '#7a2e4d'); tg.addColorStop(1, '#ffb36b');
  ctx.fillStyle = tg;
  ctx.beginPath(); ctx.roundRect(tx, dashY + 78, tw * plane.throttle, 12, 6); ctx.fill();
  ctx.fillStyle = DIM; ctx.font = '600 12px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('THROTTLE  SHIFT / CTRL', W / 2, dashY + 108);
  // Centre message.
  if (st.msg && st.t < st.msgUntil) {
    ctx.save();
    ctx.globalAlpha = clamp((st.msgUntil - st.t) / 0.5, 0, 1);
    ctx.font = '800 34px Georgia, serif'; ctx.textAlign = 'center';
    ctx.shadowColor = 'rgba(0,0,0,0.7)'; ctx.shadowBlur = 12;
    ctx.fillStyle = st.msgCol || '#ffe3ae';
    ctx.fillText(st.msg, W / 2, H * 0.3);
    ctx.restore();
  }
  // Low fuel / hull warnings.
  ctx.font = '800 17px system-ui, sans-serif'; ctx.textAlign = 'center';
  if (st.fuel < 22 && Math.sin(st.t * 6) > -0.2) {
    ctx.fillStyle = '#ff9a5a'; ctx.fillText('⚠ FUEL LOW — FLY THE LINE HOME', W / 2, 140);
  }
  if (st.hull < 30 && Math.sin(st.t * 6) > -0.2) {
    ctx.fillStyle = '#ff7a5a'; ctx.fillText('⚠ HULL STRAINING', W / 2, 164);
  }
}

function title(ctx, st, text, y, size = 74) {
  ctx.save(); ctx.textAlign = 'center';
  ctx.font = `800 ${size}px Georgia, 'Times New Roman', serif`;
  ctx.shadowColor = 'rgba(0,0,0,0.75)'; ctx.shadowBlur = 18;
  const g = ctx.createLinearGradient(0, y - size, 0, y);
  g.addColorStop(0, '#fff0cd'); g.addColorStop(0.6, '#ffc46b'); g.addColorStop(1, '#e8703f');
  ctx.fillStyle = g; ctx.fillText(text, st.W / 2, y);
  ctx.restore();
}

export function drawTitle(ctx, st) {
  title(ctx, st, 'GLOAMWING', 168, 92);
  ctx.textAlign = 'center'; ctx.fillStyle = INK;
  ctx.font = 'italic 600 24px Georgia, serif';
  ctx.shadowColor = 'rgba(0,0,0,0.8)'; ctx.shadowBlur = 10;
  ctx.fillText('dusk mail over the Ember Isles', st.W / 2, 206);
  ctx.shadowBlur = 0;
  panel(ctx, st.W / 2 - 330, 512, 660, 196, 0.72);
  ctx.fillStyle = INK; ctx.font = '600 19px system-ui, sans-serif';
  const lines = [
    'Six sorties before dawn: thread the amber rings,',
    'drop the mail, ride the storm — and bring her home.',
    '',
    '← → / A D   bank        ↑ ↓ / W S   climb & dive',
    'SHIFT / CTRL   throttle        SPACE   drop mail pouch',
    'Hold mouse to steer · P pause · M mute',
  ];
  lines.forEach((l, i) => ctx.fillText(l, st.W / 2, 548 + i * 27));
  ctx.fillStyle = AMBER; ctx.font = '800 25px system-ui, sans-serif';
  if (Math.sin(st.t * 3.4) > -0.35) ctx.fillText('PRESS ENTER TO FLY', st.W / 2, 756);
}

export function drawBriefing(ctx, st) {
  const s = st.sortie;
  panel(ctx, st.W / 2 - 360, 150, 720, 380, 0.8);
  ctx.textAlign = 'center';
  ctx.fillStyle = DIM; ctx.font = '700 16px system-ui, sans-serif';
  ctx.fillText(`SORTIE ${st.sortieIdx + 1} OF 6`, st.W / 2, 196);
  title(ctx, st, s.name, 252, 52);
  ctx.fillStyle = AMBER; ctx.font = '600 20px system-ui, sans-serif';
  ctx.fillText(s.place, st.W / 2, 292);
  ctx.fillStyle = INK; ctx.font = '500 19px system-ui, sans-serif';
  wrap(ctx, s.brief, st.W / 2, 340, 600, 27);
  ctx.fillStyle = DIM; ctx.font = '600 17px system-ui, sans-serif';
  ctx.fillText(`${s.rings} rings · fuel ${st.fuelMax} · hull ${st.hullMax}` +
    (s.wind ? ` · crosswind ${s.wind} kt` : ' · calm air') +
    (s.drop ? ' · mail drop' : '') + (s.landing ? ' · graded landing' : ''), st.W / 2, 452);
  ctx.fillStyle = AMBER; ctx.font = '800 23px system-ui, sans-serif';
  if (Math.sin(st.t * 3.4) > -0.35) ctx.fillText('ENTER — TAKE OFF', st.W / 2, 500);
}

export function drawRefit(ctx, st) {
  panel(ctx, st.W / 2 - 400, 128, 800, 470, 0.84);
  ctx.textAlign = 'center';
  title(ctx, st, 'Harbour Refit', 196, 48);
  ctx.fillStyle = AMBER; ctx.font = '700 20px system-ui, sans-serif';
  ctx.fillText(`◉ ${st.coins} coins in the mail pouch`, st.W / 2, 234);
  REFITS.forEach((r, i) => {
    const y = 292 + i * 66;
    const owned = st.refits[r.id];
    const sel = st.refitSel === i;
    if (sel) {
      ctx.fillStyle = 'rgba(255,196,107,0.14)';
      ctx.beginPath(); ctx.roundRect(st.W / 2 - 356, y - 34, 712, 56, 10); ctx.fill();
      ctx.strokeStyle = 'rgba(255,196,107,0.6)'; ctx.stroke();
    }
    ctx.textAlign = 'left';
    ctx.fillStyle = owned ? '#7dffb0' : INK;
    ctx.font = '700 21px system-ui, sans-serif';
    ctx.fillText(`${sel ? '▸ ' : '  '}${r.name}`, st.W / 2 - 330, y);
    ctx.fillStyle = DIM; ctx.font = '500 16px system-ui, sans-serif';
    ctx.fillText(r.desc, st.W / 2 - 330, y + 22);
    ctx.textAlign = 'right';
    ctx.fillStyle = owned ? '#7dffb0' : st.coins >= r.cost ? AMBER : '#ff7a5a';
    ctx.font = '800 20px system-ui, sans-serif';
    ctx.fillText(owned ? 'FITTED' : `◉ ${r.cost}`, st.W / 2 + 330, y + 4);
  });
  ctx.textAlign = 'center'; ctx.fillStyle = DIM;
  ctx.font = '600 16px system-ui, sans-serif';
  ctx.fillText('↑ ↓ choose · ENTER buy · SPACE fly the next sortie', st.W / 2, 578);
}

export function drawDebrief(ctx, st) {
  panel(ctx, st.W / 2 - 370, 138, 740, 440, 0.84);
  ctx.textAlign = 'center';
  const d = st.debrief;
  title(ctx, st, d.title, 214, 50);
  ctx.fillStyle = INK; ctx.font = '500 20px system-ui, sans-serif';
  wrap(ctx, d.text, st.W / 2, 262, 620, 29);
  ctx.font = '600 19px system-ui, sans-serif'; ctx.fillStyle = DIM;
  d.rows.forEach((row, i) => {
    ctx.textAlign = 'left'; ctx.fillText(row[0], st.W / 2 - 250, 348 + i * 34);
    ctx.textAlign = 'right'; ctx.fillStyle = INK; ctx.fillText(row[1], st.W / 2 + 250, 348 + i * 34);
    ctx.fillStyle = DIM;
  });
  ctx.textAlign = 'center'; ctx.fillStyle = AMBER;
  ctx.font = '800 23px system-ui, sans-serif';
  if (Math.sin(st.t * 3.4) > -0.35) ctx.fillText(d.next, st.W / 2, 548);
}

export function drawPause(ctx, st) {
  ctx.fillStyle = 'rgba(10,6,22,0.55)'; ctx.fillRect(0, 0, st.W, st.H);
  title(ctx, st, 'Holding Pattern', st.H / 2 - 10, 54);
  ctx.textAlign = 'center'; ctx.fillStyle = INK;
  ctx.font = '600 20px system-ui, sans-serif';
  ctx.fillText('P / ESC — resume · R — restart sortie · Q — quit to title', st.W / 2, st.H / 2 + 44);
}

function wrap(ctx, text, cx, y, maxW, lh) {
  const words = text.split(' '); let line = '', yy = y;
  for (const w of words) {
    if (ctx.measureText(line + w).width > maxW && line) {
      ctx.fillText(line.trim(), cx, yy); yy += lh; line = '';
    }
    line += w + ' ';
  }
  if (line.trim()) ctx.fillText(line.trim(), cx, yy);
  return yy;
}

export { SORTIES };
