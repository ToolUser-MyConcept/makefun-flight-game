// All scenery is drawn procedurally on canvas: dusk sky, glittering sea,
// silhouetted isles with lit windows, Mount Vesper smoking, amber ring gates,
// rock spires, clouds, rain — and the flying boat herself, seen from astern.
import { clamp, lerp, TAU } from './rng.js';

export function project(st, wx, wy, wz) {
  const dz = wz - st.plane.z;
  if (dz < 12) return null;
  const s = 560 / dz;
  return {
    x: st.W / 2 + (wx - st.plane.x) * s,
    y: st.horizon + (st.plane.y - wy) * s,
    s, dz,
  };
}

function skyAndSea(ctx, st) {
  const { W, H, sortie, horizon } = st;
  const g = ctx.createLinearGradient(0, 0, 0, horizon + 40);
  g.addColorStop(0, sortie.sky[0]); g.addColorStop(0.45, sortie.sky[1]);
  g.addColorStop(0.78, sortie.sky[2]); g.addColorStop(1, sortie.sky[3]);
  ctx.fillStyle = g; ctx.fillRect(-W * 0.3, -H * 0.3, W * 1.6, horizon + H * 0.3 + 2);
  // Stars fade in with night.
  if (sortie.night > 0.15) {
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 130; i++) {
      const sx = ((i * 173.3) % W), sy = ((i * 97.7) % (horizon * 0.85));
      const tw = 0.35 + 0.65 * Math.abs(Math.sin(st.t * 1.7 + i * 2.3));
      ctx.globalAlpha = sortie.night * tw * (1 - sy / horizon);
      ctx.fillRect(sx, sy, i % 7 === 0 ? 2.4 : 1.4, i % 7 === 0 ? 2.4 : 1.4);
    }
    ctx.globalAlpha = 1;
  }
  // Sun low over the water, or the moon at night.
  const sunX = W * 0.62 - st.plane.x * 0.04, sunY = horizon - 26 - sortie.sun * 130;
  const glow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 260);
  glow.addColorStop(0, sortie.night > 0.6 ? 'rgba(220,232,255,0.85)' : 'rgba(255,214,150,0.95)');
  glow.addColorStop(0.25, sortie.night > 0.6 ? 'rgba(160,190,255,0.28)' : 'rgba(255,150,80,0.45)');
  glow.addColorStop(1, 'rgba(255,120,60,0)');
  ctx.fillStyle = glow; ctx.fillRect(sunX - 280, sunY - 280, 560, 560);
  ctx.beginPath(); ctx.arc(sunX, sunY, sortie.night > 0.6 ? 26 : 38, 0, TAU);
  ctx.fillStyle = sortie.night > 0.6 ? '#e8efff' : '#ffe3ae'; ctx.fill();
  if (sortie.night > 0.6) { // moon shadow bite
    ctx.beginPath(); ctx.arc(sunX + 13, sunY - 6, 22, 0, TAU);
    ctx.fillStyle = sortie.sky[1]; ctx.globalAlpha = 0.55; ctx.fill(); ctx.globalAlpha = 1;
  }
  // Sea.
  const sg = ctx.createLinearGradient(0, horizon, 0, H);
  sg.addColorStop(0, sortie.sky[3]); sg.addColorStop(0.12, sortie.sea); sg.addColorStop(1, '#0a0f22');
  ctx.fillStyle = sg; ctx.fillRect(-W * 0.3, horizon, W * 1.6, H - horizon + H * 0.3);
  // Sun glitter path.
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 90; i++) {
    const p = i / 90, yy = horizon + 6 + p * p * (H - horizon);
    const spread = 14 + p * 190;
    const xx = sunX + Math.sin(i * 12.9898 + Math.floor(st.t * 3) * 0.7) * spread;
    const len = 8 + p * 70 * (0.4 + ((i * 37) % 10) / 14);
    ctx.globalAlpha = (1 - p) * 0.5 + 0.12;
    ctx.fillStyle = sortie.night > 0.6 ? '#bcd2ff' : '#ffb36b';
    ctx.fillRect(xx - len / 2, yy, len, 1.6 + p * 2.4);
  }
  ctx.restore(); ctx.globalAlpha = 1;
  // Wave streaks rushing past (speed lines on the water).
  ctx.strokeStyle = 'rgba(200,220,255,0.20)'; ctx.lineWidth = 1.6;
  for (let i = 0; i < 46; i++) {
    const lane = ((i * 389) % 1600) - 800;
    const zz = ((i * 733 - st.plane.z * 1.0) % 2400 + 2400) % 2400 + 60;
    const a = project(st, lane, 0, st.plane.z + zz);
    const b = project(st, lane, 0, st.plane.z + zz + 90);
    if (!a || !b) continue;
    ctx.globalAlpha = clamp(1 - zz / 2400, 0, 1) * 0.7;
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

function island(ctx, st, isl) {
  const base = project(st, isl.x, 0, isl.z);
  if (!base || base.dz > 5200) return;
  const w = isl.w * base.s, h = isl.h * base.s;
  if (w < 4) return;
  const fade = clamp(1 - base.dz / 5200, 0.12, 1);
  const top = base.y - h;
  const g = ctx.createLinearGradient(0, top, 0, base.y);
  const warm = isl.hue;
  g.addColorStop(0, warm > 0.5 ? '#4a2c4a' : '#33264d');
  g.addColorStop(1, '#17122b');
  ctx.globalAlpha = fade; ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(base.x - w / 2, base.y);
  ctx.quadraticCurveTo(base.x - w * 0.28, top + h * (0.25 + isl.peak * 0.3), base.x - w * 0.06, top);
  ctx.quadraticCurveTo(base.x + w * 0.2, top + h * 0.35, base.x + w / 2, base.y);
  ctx.closePath(); ctx.fill();
  // Rim light on the sunward slope.
  ctx.strokeStyle = 'rgba(255,170,100,0.5)'; ctx.lineWidth = Math.max(1, 2.2 * base.s);
  ctx.beginPath();
  ctx.moveTo(base.x - w * 0.06, top);
  ctx.quadraticCurveTo(base.x + w * 0.2, top + h * 0.35, base.x + w / 2, base.y);
  ctx.stroke();
  // Harbour town: warm windows along the shore.
  if (isl.town && base.dz < 3000) {
    for (let i = 0; i < 26; i++) {
      const fx = ((i * 61.7) % 100) / 100 - 0.5;
      const fy = ((i * 37.3) % 100) / 100;
      const wx = base.x + fx * w * 0.8;
      const wy = base.y - fy * h * 0.4 - 2;
      const tw = 0.6 + 0.4 * Math.sin(st.t * 2.4 + i * 3.1);
      ctx.globalAlpha = fade * tw;
      ctx.fillStyle = i % 5 === 0 ? '#ffd9a0' : '#ffb36b';
      const sz = Math.max(1.2, 3.4 * base.s);
      ctx.fillRect(wx, wy, sz, sz * 0.8);
    }
  }
  ctx.globalAlpha = 1;
}

function volcano(ctx, st) {
  const vz = st.course.endZ * 0.62, vx = 1150;
  const base = project(st, vx, 0, vz);
  if (!base || base.dz < 200) return;
  const w = 1500 * base.s, h = 640 * base.s, top = base.y - h;
  const g = ctx.createLinearGradient(0, top, 0, base.y);
  g.addColorStop(0, '#3a2440'); g.addColorStop(1, '#150f26');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(base.x - w / 2, base.y); ctx.lineTo(base.x - w * 0.09, top);
  ctx.lineTo(base.x + w * 0.09, top); ctx.lineTo(base.x + w / 2, base.y);
  ctx.closePath(); ctx.fill();
  // Lava seams.
  ctx.strokeStyle = 'rgba(255,110,50,0.85)'; ctx.lineWidth = Math.max(1, 3 * base.s);
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(base.x + (i - 1.5) * w * 0.04, top + 4);
    ctx.quadraticCurveTo(base.x + (i - 1.5) * w * 0.1, top + h * 0.45, base.x + (i - 1.2) * w * 0.16, base.y);
    ctx.stroke();
  }
  ctx.beginPath(); ctx.ellipse(base.x, top, w * 0.09, h * 0.03, 0, 0, TAU);
  ctx.fillStyle = '#ff8a3d'; ctx.fill();
  // Smoke column drifting with the wind.
  for (let i = 0; i < 16; i++) {
    const p = ((st.t * 0.05 + i / 16) % 1);
    const sx = base.x + p * (160 + st.sortie.wind * 6) * base.s + Math.sin(i * 7 + st.t) * 8 * base.s;
    const sy = top - p * 330 * base.s;
    const r = (16 + p * 90) * base.s;
    ctx.globalAlpha = 0.34 * (1 - p);
    ctx.fillStyle = st.sortie.ash ? '#6a5a66' : '#8a7a8e';
    ctx.beginPath(); ctx.arc(sx, sy, r, 0, TAU); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function spire(ctx, st, sp) {
  const base = project(st, sp.x, 0, sp.z);
  if (!base || base.dz > 3600) return;
  const w = sp.w * base.s, h = sp.h * base.s;
  ctx.fillStyle = '#1d1733';
  ctx.beginPath();
  ctx.moveTo(base.x - w, base.y); ctx.lineTo(base.x - w * 0.25, base.y - h);
  ctx.lineTo(base.x + w * 0.3, base.y - h * 0.92); ctx.lineTo(base.x + w, base.y);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,170,100,0.45)'; ctx.lineWidth = Math.max(1, 1.8 * base.s);
  ctx.beginPath(); ctx.moveTo(base.x + w * 0.3, base.y - h * 0.92); ctx.lineTo(base.x + w, base.y); ctx.stroke();
  // Foam collar.
  ctx.strokeStyle = 'rgba(220,235,255,0.5)';
  ctx.beginPath(); ctx.ellipse(base.x, base.y, w * 1.25, Math.max(1.5, w * 0.16), 0, 0, TAU); ctx.stroke();
}

function clouds(ctx, st) {
  for (const c of st.course.clouds) {
    const p = project(st, c.x, c.y, c.z);
    if (!p || p.dz > 4200) continue;
    const r = c.s * p.s;
    if (r < 6) continue;
    const dark = st.sortie.rain ? 0.55 : 0;
    ctx.globalAlpha = c.a * clamp(1 - p.dz / 4200, 0, 1) * 0.8;
    for (let i = 0; i < 5; i++) {
      const ox = (i - 2) * r * 0.55, oy = Math.sin(i * 2.1) * r * 0.14;
      const g = ctx.createRadialGradient(p.x + ox, p.y + oy - r * 0.2, 2, p.x + ox, p.y + oy, r * 0.75);
      g.addColorStop(0, dark ? 'rgba(70,80,105,0.95)' : 'rgba(255,190,150,0.9)');
      g.addColorStop(0.6, dark ? 'rgba(45,52,78,0.8)' : 'rgba(200,120,130,0.55)');
      g.addColorStop(1, 'rgba(120,80,120,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(p.x + ox, p.y + oy, r * 0.75, 0, TAU); ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}

function ring(ctx, st, r, isNext) {
  const p = project(st, r.x, r.y, r.z);
  if (!p) return;
  const rad = r.r * p.s;
  if (rad < 2) return;
  const lamp = st.refits.lamp ? 1.6 : 1;
  const glowA = clamp(lamp * 900 / p.dz, 0.15, 1);
  const done = r.hit === true, missed = r.hit === false;
  const col = done ? '#7dffb0' : missed ? 'rgba(160,160,180,0.5)' : '#ffc46b';
  ctx.save();
  ctx.globalAlpha = glowA;
  ctx.shadowColor = col; ctx.shadowBlur = isNext ? 26 : 12;
  ctx.strokeStyle = col; ctx.lineWidth = Math.max(2, rad * 0.09);
  ctx.beginPath(); ctx.ellipse(p.x, p.y, rad, rad * 0.94, 0, 0, TAU); ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(255,240,210,0.9)'; ctx.lineWidth = Math.max(1, rad * 0.03);
  ctx.beginPath(); ctx.ellipse(p.x, p.y, rad * 0.92, rad * 0.87, 0, 0, TAU); ctx.stroke();
  // Lanterns around the rim.
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * TAU + st.t * 0.4;
    const lx = p.x + Math.cos(a) * rad, ly = p.y + Math.sin(a) * rad * 0.94;
    ctx.fillStyle = done ? '#baffd2' : '#ffe3ae';
    ctx.beginPath(); ctx.arc(lx, ly, Math.max(1.4, rad * 0.045), 0, TAU); ctx.fill();
  }
  if (isNext && !done) { // pulsing beacon + distance tag
    const pulse = 1 + 0.06 * Math.sin(st.t * 5);
    ctx.strokeStyle = 'rgba(255,196,107,0.55)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(p.x, p.y, rad * pulse, rad * pulse * 0.94, 0, 0, TAU); ctx.stroke();
    ctx.fillStyle = 'rgba(20,14,34,0.72)';
    const label = `${Math.max(0, Math.round(p.dz))} m`;
    ctx.font = '600 15px system-ui, sans-serif';
    const tw = ctx.measureText(label).width;
    ctx.beginPath(); ctx.roundRect(p.x - tw / 2 - 8, p.y - rad - 34, tw + 16, 22, 6); ctx.fill();
    ctx.fillStyle = '#ffe3ae'; ctx.textAlign = 'center';
    ctx.fillText(label, p.x, p.y - rad - 19);
  }
  ctx.restore();
}

function jettyAndStrip(ctx, st) {
  const { course } = st;
  if (course.drop && !course.drop.done) {
    const p = project(st, course.drop.x, 0, course.drop.z);
    if (p && p.dz < 3000) {
      const w = 190 * p.s;
      ctx.fillStyle = '#241a38';
      ctx.fillRect(p.x - w / 2, p.y - 14 * p.s, w, 14 * p.s);
      for (let i = 0; i < 7; i++) { // jetty lamps
        ctx.fillStyle = '#ffd9a0';
        ctx.beginPath(); ctx.arc(p.x - w / 2 + (i / 6) * w, p.y - 22 * p.s, Math.max(1.6, 4 * p.s), 0, TAU); ctx.fill();
      }
      ctx.strokeStyle = 'rgba(255,196,107,0.8)'; ctx.setLineDash([6, 6]); ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(p.x, p.y, w * 0.62, Math.max(3, w * 0.1), 0, 0, TAU); ctx.stroke();
      ctx.setLineDash([]);
    }
  }
  if (course.strip) {
    // Harbour strip: perspective trapezoid with threshold lights and centreline.
    const near = project(st, 0, 0, course.strip.z + 420);
    const far = project(st, 0, 0, course.strip.z - 500);
    if (near && far) {
      const nw = 150 * near.s, fw = 150 * far.s;
      ctx.fillStyle = '#453a52';
      ctx.beginPath();
      ctx.moveTo(near.x - nw, near.y); ctx.lineTo(far.x - fw, far.y);
      ctx.lineTo(far.x + fw, far.y); ctx.lineTo(near.x + nw, near.y);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(255,227,174,0.9)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(near.x, near.y); ctx.lineTo(far.x, far.y); ctx.stroke();
      for (let i = 0; i <= 8; i++) {
        const z = course.strip.z - 500 + i * 115;
        const l = project(st, -150, 0, z), r = project(st, 150, 0, z);
        if (!l || !r) continue;
        ctx.fillStyle = i === 8 ? '#7dffb0' : '#ffd9a0';
        for (const q of [l, r]) { ctx.beginPath(); ctx.arc(q.x, q.y, Math.max(1.8, 5 * q.s), 0, TAU); ctx.fill(); }
      }
    }
  }
}

function lighthouse(ctx, st) {
  if (st.sortie.night < 0.5) return;
  const p = project(st, -780, 0, st.course.endZ * 0.45);
  if (!p || p.dz < 100) return;
  const h = 300 * p.s, w = 46 * p.s;
  ctx.fillStyle = '#141126';
  ctx.beginPath();
  ctx.moveTo(p.x - w / 2, p.y); ctx.lineTo(p.x - w * 0.28, p.y - h);
  ctx.lineTo(p.x + w * 0.28, p.y - h); ctx.lineTo(p.x + w / 2, p.y);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,240,200,0.85)';
  for (let i = 0; i < 3; i++) ctx.fillRect(p.x - w * (0.42 - i * 0.06), p.y - h * (0.3 + i * 0.28), w * (0.84 - i * 0.12), h * 0.1);
  const lampY = p.y - h - 8 * p.s;
  ctx.beginPath(); ctx.arc(p.x, lampY, Math.max(3, 12 * p.s), 0, TAU);
  ctx.fillStyle = '#fff3cf'; ctx.fill();
  // Sweeping beam.
  const ang = Math.sin(st.t * 0.55) * 0.9;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const bg = ctx.createLinearGradient(p.x, lampY, p.x + Math.cos(ang) * 700 * p.s, lampY + Math.sin(ang) * 120 * p.s);
  bg.addColorStop(0, 'rgba(255,240,190,0.5)'); bg.addColorStop(1, 'rgba(255,240,190,0)');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.moveTo(p.x, lampY);
  ctx.lineTo(p.x + Math.cos(ang - 0.07) * 760 * p.s, lampY + Math.sin(ang - 0.07) * 760 * p.s * 0.4);
  ctx.lineTo(p.x + Math.cos(ang + 0.07) * 760 * p.s, lampY + Math.sin(ang + 0.07) * 760 * p.s * 0.4);
  ctx.closePath(); ctx.fill(); ctx.restore();
}

export function drawWorld(ctx, st) {
  ctx.save();
  ctx.translate(st.W / 2, st.H / 2);
  ctx.rotate(-st.plane.bank * 0.38);
  ctx.translate(-st.W / 2, -st.H / 2);
  if (st.shake > 0) ctx.translate((Math.random() - 0.5) * st.shake, (Math.random() - 0.5) * st.shake);
  skyAndSea(ctx, st);
  volcano(ctx, st);
  const sorted = [...st.course.islands].sort((a, b) => b.z - a.z);
  for (const isl of sorted) island(ctx, st, isl);
  lighthouse(ctx, st);
  jettyAndStrip(ctx, st);
  for (const sp of [...st.course.spires].sort((a, b) => b.z - a.z)) spire(ctx, st, sp);
  clouds(ctx, st);
  const next = st.course.rings.find(r => r.hit === null);
  for (const r of [...st.course.rings].sort((a, b) => b.z - a.z)) ring(ctx, st, r, r === next);
  // Particles (exhaust, spray, sparks, ash).
  for (const pt of st.particles) {
    const p = project(st, pt.x, pt.y, pt.z);
    if (!p) continue;
    ctx.globalAlpha = clamp(pt.life, 0, 1) * 0.8;
    ctx.fillStyle = pt.col;
    ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(1, pt.r * p.s), 0, TAU); ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.restore();
  // Weather overlays sit above the roll.
  if (st.sortie.rain) {
    ctx.strokeStyle = 'rgba(190,215,255,0.4)'; ctx.lineWidth = 1.4;
    ctx.beginPath();
    for (let i = 0; i < 170; i++) {
      const rx = (i * 197.3 + st.t * 620) % (st.W + 80) - 40;
      const ry = (i * 131.7 + st.t * 1500) % (st.H + 40) - 20;
      ctx.moveTo(rx, ry); ctx.lineTo(rx - 7, ry + 24);
    }
    ctx.stroke();
  }
  if (st.sortie.ash) {
    ctx.fillStyle = 'rgba(200,185,190,0.5)';
    for (let i = 0; i < 130; i++) {
      const ax = (i * 167.3 + st.t * 90) % st.W;
      const ay = (i * 113.7 + st.t * 260) % st.H;
      ctx.fillRect(ax, ay, 2.2, 2.2);
    }
    const vg = ctx.createRadialGradient(st.W / 2, st.H / 2, st.H * 0.25, st.W / 2, st.H / 2, st.H * 0.85);
    vg.addColorStop(0, 'rgba(90,75,85,0)'); vg.addColorStop(1, 'rgba(90,75,85,0.42)');
    ctx.fillStyle = vg; ctx.fillRect(0, 0, st.W, st.H);
  }
  if (st.flash > 0) { ctx.fillStyle = `rgba(230,238,255,${st.flash * 0.55})`; ctx.fillRect(0, 0, st.W, st.H); }
}

// The flying boat from astern: cedar hull, brass fittings, mail sacks,
// spinning prop disc, blinking wing lamps, spray when she skims the sea.
export function drawPlane(ctx, st) {
  const { W, H, plane, t } = st;
  const cx = W / 2 + plane.bank * 46;
  const cy = (st.mode === 'title' ? H * 0.47 : H * 0.68) + Math.sin(t * 2.1) * 4 - plane.pitch * 26;
  const s = 1 + plane.speed / 900;
  ctx.save();
  ctx.translate(cx, cy); ctx.rotate(plane.bank * 0.55); ctx.scale(s, s);
  // Wings with dihedral.
  for (const side of [-1, 1]) {
    const g = ctx.createLinearGradient(0, -30, side * 300, 10);
    g.addColorStop(0, '#8a4a3a'); g.addColorStop(0.7, '#6e3a34'); g.addColorStop(1, '#4a2a3a');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(side * 26, -26);
    ctx.quadraticCurveTo(side * 180, -52, side * 302, -30);
    ctx.quadraticCurveTo(side * 306, -8, side * 282, -2);
    ctx.quadraticCurveTo(side * 150, 6, side * 30, 16);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,190,120,0.65)'; ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(side * 26, -26);
    ctx.quadraticCurveTo(side * 180, -52, side * 302, -30);
    ctx.stroke();
    // Wing ribs + roundel.
    ctx.strokeStyle = 'rgba(30,16,30,0.35)'; ctx.lineWidth = 1.6;
    for (let i = 1; i <= 5; i++) {
      const rx = side * (50 + i * 44);
      ctx.beginPath(); ctx.moveTo(rx, -34 + i * 1.5); ctx.lineTo(rx, 8 - i); ctx.stroke();
    }
    ctx.beginPath(); ctx.arc(side * 238, -20, 17, 0, TAU);
    ctx.fillStyle = '#e8b34b'; ctx.fill();
    ctx.beginPath(); ctx.arc(side * 238, -20, 10, 0, TAU);
    ctx.fillStyle = '#7a2e4d'; ctx.fill();
    // Wingtip lamp.
    const blink = Math.sin(t * 4.2 + (side > 0 ? 0 : Math.PI)) > 0.55;
    ctx.beginPath(); ctx.arc(side * 300, -24, blink ? 6 : 3.4, 0, TAU);
    ctx.fillStyle = side < 0 ? '#ff5a5a' : '#5aff8a';
    ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = blink ? 18 : 4; ctx.fill(); ctx.shadowBlur = 0;
    // Struts.
    ctx.strokeStyle = 'rgba(40,24,36,0.8)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(side * 34, 34); ctx.lineTo(side * 150, -12); ctx.stroke();
  }
  // Tailplane + fin.
  ctx.fillStyle = '#5e3340';
  ctx.beginPath();
  ctx.moveTo(-92, 66); ctx.quadraticCurveTo(0, 48, 92, 66);
  ctx.quadraticCurveTo(0, 82, -92, 66); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-7, 70); ctx.quadraticCurveTo(-4, 6, 10, -16);
  ctx.quadraticCurveTo(20, 30, 14, 70); ctx.closePath();
  ctx.fillStyle = '#7a2e4d'; ctx.fill();
  ctx.fillStyle = '#e8b34b';
  ctx.beginPath(); ctx.arc(6, 22, 7, 0, TAU); ctx.fill();
  // Hull (boat body) with brass banding and portholes.
  const hg = ctx.createLinearGradient(-46, 0, 46, 0);
  hg.addColorStop(0, '#4a2c34'); hg.addColorStop(0.35, '#96604a');
  hg.addColorStop(0.55, '#b57a52'); hg.addColorStop(1, '#3d2430');
  ctx.fillStyle = hg;
  ctx.beginPath();
  ctx.moveTo(-40, -34);
  ctx.quadraticCurveTo(-48, 30, -26, 78);
  ctx.quadraticCurveTo(0, 96, 26, 78);
  ctx.quadraticCurveTo(48, 30, 40, -34);
  ctx.quadraticCurveTo(0, -52, -40, -34);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(232,179,75,0.8)'; ctx.lineWidth = 3;
  for (const yy of [-6, 26, 56]) {
    ctx.beginPath(); ctx.moveTo(-43 + Math.abs(yy) * 0.12, yy);
    ctx.quadraticCurveTo(0, yy + 10, 43 - Math.abs(yy) * 0.12, yy); ctx.stroke();
  }
  for (const side of [-1, 1]) for (let i = 0; i < 3; i++) {
    ctx.beginPath(); ctx.arc(side * 30, 2 + i * 24, 5.5, 0, TAU);
    ctx.fillStyle = '#ffd9a0'; ctx.fill();
    ctx.strokeStyle = '#2a1a26'; ctx.lineWidth = 1.6; ctx.stroke();
  }
  // Canopy glass with dusk glint, pilot silhouette.
  const cg = ctx.createLinearGradient(-24, -64, 24, -30);
  cg.addColorStop(0, '#ffe0b0'); cg.addColorStop(0.45, '#7a5a7e'); cg.addColorStop(1, '#2c2444');
  ctx.fillStyle = cg;
  ctx.beginPath(); ctx.ellipse(0, -44, 25, 21, 0, Math.PI, TAU); ctx.fill();
  ctx.fillStyle = 'rgba(24,16,34,0.85)';
  ctx.beginPath(); ctx.arc(0, -46, 9, 0, TAU); ctx.fill();
  ctx.fillRect(-11, -40, 22, 12);
  ctx.strokeStyle = 'rgba(255,240,210,0.85)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(0, -44, 25, 21, 0, Math.PI * 1.08, Math.PI * 1.62); ctx.stroke();
  // Mail sacks lashed behind the canopy.
  for (const [mx, my] of [[-20, -18], [18, -16]]) {
    ctx.fillStyle = '#a8845a';
    ctx.beginPath(); ctx.ellipse(mx, my, 15, 12, mx * 0.01, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(70,48,30,0.7)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(mx - 13, my - 4); ctx.lineTo(mx + 13, my + 5); ctx.stroke();
    ctx.fillStyle = '#f3e2c2'; ctx.fillRect(mx - 6, my - 4, 12, 8);
  }
  // Propeller disc + spinner, ahead of the nose (seen through the arc).
  const pr = 58 + plane.throttle * 10;
  ctx.save(); ctx.globalAlpha = 0.16 + plane.throttle * 0.14;
  ctx.beginPath(); ctx.ellipse(0, -58, pr, pr * 0.92, 0, 0, TAU);
  ctx.fillStyle = '#e8ddc8'; ctx.fill(); ctx.restore();
  ctx.save(); ctx.translate(0, -58); ctx.rotate(t * (14 + plane.throttle * 30));
  ctx.fillStyle = 'rgba(40,26,32,0.75)';
  for (let i = 0; i < 3; i++) {
    ctx.rotate(TAU / 3);
    ctx.beginPath(); ctx.ellipse(0, -pr * 0.55, 7, pr * 0.5, 0, 0, TAU); ctx.fill();
  }
  ctx.restore();
  ctx.beginPath(); ctx.arc(0, -58, 10, 0, TAU);
  ctx.fillStyle = '#e8b34b'; ctx.fill();
  ctx.restore();
  // Sea spray when skimming low.
  if (plane.y < 130) {
    ctx.fillStyle = 'rgba(225,240,255,0.75)';
    for (let i = 0; i < 34; i++) {
      const px = cx + (Math.sin(i * 12.3 + t * 9) * 150);
      const py = cy + 92 + ((i * 29 + t * 260) % 46);
      ctx.globalAlpha = 0.7 - ((i * 29 + t * 260) % 46) / 70;
      ctx.beginPath(); ctx.arc(px, py, 2.4, 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  return { cx, cy };
}
