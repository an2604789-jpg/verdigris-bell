// art-characters.js — three people and six objects, drawn from paths. Corin reads by his wide
// storm hat and the lantern he carries low; Ivo by a stooped hood and a ledger against his chest;
// Mara by a leather apron and the queue of hair she ties back with wire. Cloth is shaded with a
// directional gradient and outlined in a bright rim, so each figure holds up when the screenshot
// is shrunk. The same shapes are reused at portrait size.

import { PALETTE as C } from './config.js';

const rim = (ctx, colour, width = 2.8) => {
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.stroke();
};

const cloth = (ctx, x0, y0, x1, y1, stops) => {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  for (const [at, colour] of stops) g.addColorStop(at, colour);
  return g;
};

const glow = (ctx, x, y, radius, inner, outer) => {
  const g = ctx.createRadialGradient(x, y, 0, x, y, radius);
  g.addColorStop(0, inner);
  g.addColorStop(0.55, outer);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
};

/** Corin, boots on the flagstones at (x, y): waxed coat, wide hat, lantern swinging. */
export function drawCorin(ctx, x, y, opts = {}) {
  const t = opts.time ?? 0;
  const s = (opts.height ?? 182) / 182;
  const walk = opts.walking ? Math.sin(t * 11) : 0;
  const bob = opts.walking ? Math.abs(Math.sin(t * 11)) * 2.2 : Math.sin(t * 1.6) * 0.7;
  const coat = opts.silhouette ?? cloth(ctx, -30, -120, 30, -20, [[0, '#245058'], [0.45, '#132a32'], [1, '#060e12']]);
  const body = opts.silhouette ?? cloth(ctx, -26, -150, 26, -100, [[0, '#1d3e46'], [1, '#0a171d']]);

  ctx.save();
  ctx.translate(x, y - bob);
  ctx.scale((opts.facing ?? 1) * s, s);
  glow(ctx, -30, -46, 92, 'rgba(255,196,116,0.34)', 'rgba(255,150,60,0.10)');

  // boots, then the long waxed coat with its hem kicked by the walk
  ctx.fillStyle = '#07111600';
  ctx.fillStyle = opts.silhouette ?? '#0a141a';
  ctx.beginPath();
  ctx.moveTo(-16, 0);
  ctx.lineTo(-16, -30 - walk * 4);
  ctx.lineTo(-20, -30 - walk * 4);
  ctx.lineTo(-22, 0);
  ctx.closePath();
  ctx.moveTo(10, 0);
  ctx.lineTo(10, -30 + walk * 4);
  ctx.lineTo(14, -30 + walk * 4);
  ctx.lineTo(18, 0);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.moveTo(-22, -26);
  ctx.quadraticCurveTo(-30 - walk * 3, -70, -26 - walk * 5, -112);
  ctx.lineTo(22 + walk * 3, -112);
  ctx.quadraticCurveTo(28 + walk * 2, -70, 20, -26);
  ctx.closePath();
  ctx.fill();
  rim(ctx, 'rgba(143,214,196,0.9)', 2.8);

  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(-24, -110);
  ctx.quadraticCurveTo(-30, -132, -14, -140);
  ctx.lineTo(14, -140);
  ctx.quadraticCurveTo(30, -132, 24, -110);
  ctx.closePath();
  ctx.fill();
  rim(ctx, 'rgba(143,214,196,0.75)', 2.4);

  // the lantern arm and the lantern itself
  const swing = Math.sin(t * 2.2) * 3;
  const lampX = -30 + swing;
  ctx.strokeStyle = 'rgba(240,206,132,0.95)';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(-24, -116);
  ctx.quadraticCurveTo(-34, -96, lampX, -74);
  ctx.stroke();
  ctx.fillStyle = '#0a141a';
  ctx.beginPath();
  ctx.arc(lampX, -72, 4.6, 0, Math.PI * 2);
  ctx.fill();
  glow(ctx, lampX, -58, 58, 'rgba(255,222,164,0.9)', 'rgba(255,150,60,0.26)');
  ctx.fillStyle = 'rgba(38,24,12,0.96)';
  ctx.beginPath();
  ctx.roundRect(lampX - 8, -68, 16, 20, 3);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,232,180,0.98)';
  ctx.beginPath();
  ctx.roundRect(lampX - 5, -65, 10, 14, 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(240,206,132,0.95)';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(lampX, -68);
  ctx.lineTo(lampX, -75);
  ctx.stroke();

  // head and the wide brim
  ctx.fillStyle = '#08131a';
  ctx.beginPath();
  ctx.arc(0, -152, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = cloth(ctx, -34, -170, 34, -158, [[0, '#2b5a61'], [1, '#08131a']]);
  ctx.beginPath();
  ctx.ellipse(0, -164, 34, 8.5, 0, 0, Math.PI * 2);
  ctx.fill();
  rim(ctx, 'rgba(143,214,196,0.95)', 2.6);
  ctx.beginPath();
  ctx.moveTo(-15, -164);
  ctx.quadraticCurveTo(-16, -186, 0, -188);
  ctx.quadraticCurveTo(16, -186, 15, -164);
  ctx.closePath();
  ctx.fill();
  rim(ctx, 'rgba(143,214,196,0.8)', 2.2);
  ctx.fillStyle = 'rgba(76,155,139,0.85)';
  ctx.fillRect(-15, -172, 30, 4);
  ctx.restore();
}

/** Brother Ivo: hooded, stooped, a ledger clamped under one arm, brazier light on his rim. */
export function drawIvo(ctx, x, y, opts = {}) {
  const t = opts.time ?? 0;
  const sway = Math.sin(t * 1.1) * 1.2;
  const robe = opts.silhouette ?? cloth(ctx, -30, -170, 30, 0, [[0, '#4a4330'], [0.4, '#272a22'], [1, '#0a100e']]);

  ctx.save();
  ctx.translate(x, y);
  ctx.scale((opts.height ?? 196) / 196, (opts.height ?? 196) / 196);
  glow(ctx, 26, -60, 120, 'rgba(255,168,84,0.3)', 'rgba(220,110,40,0.10)');

  ctx.fillStyle = robe;
  ctx.beginPath();
  ctx.moveTo(-26, 0);
  ctx.quadraticCurveTo(-32, -60, -22, -122);
  ctx.lineTo(22, -122);
  ctx.quadraticCurveTo(32, -60, 26, 0);
  ctx.closePath();
  ctx.fill();
  rim(ctx, 'rgba(220,198,152,0.9)', 2.8);

  ctx.beginPath();
  ctx.moveTo(-24, -118);
  ctx.quadraticCurveTo(-30 + sway, -146, -12, -152);
  ctx.lineTo(12, -152);
  ctx.quadraticCurveTo(30 + sway, -146, 24, -118);
  ctx.closePath();
  ctx.fill();
  rim(ctx, 'rgba(220,198,152,0.7)', 2.2);

  // hood, and the face inside it
  ctx.beginPath();
  ctx.moveTo(-16, -150);
  ctx.quadraticCurveTo(-20, -188, 0, -192);
  ctx.quadraticCurveTo(20, -188, 16, -150);
  ctx.quadraticCurveTo(0, -140, -16, -150);
  ctx.closePath();
  ctx.fill();
  rim(ctx, 'rgba(236,214,168,0.95)', 2.8);
  ctx.fillStyle = 'rgba(126,106,76,0.7)';
  ctx.beginPath();
  ctx.ellipse(2, -166, 9, 11, 0, 0, Math.PI * 2);
  ctx.fill();

  // the ledger
  ctx.save();
  ctx.translate(-16, -104);
  ctx.rotate(-0.12);
  ctx.fillStyle = 'rgba(72,48,28,0.98)';
  ctx.beginPath();
  ctx.roundRect(-20, -14, 40, 28, 3);
  ctx.fill();
  ctx.strokeStyle = 'rgba(240,206,132,0.9)';
  ctx.lineWidth = 1.8;
  ctx.stroke();
  ctx.fillStyle = 'rgba(240,226,198,0.92)';
  ctx.fillRect(-16, -10, 32, 20);
  ctx.restore();

  ctx.strokeStyle = 'rgba(99,186,166,0.8)';
  ctx.lineWidth = 5.5;
  ctx.beginPath();
  ctx.moveTo(-10, -140);
  ctx.quadraticCurveTo(-4, -80, -6, -20);
  ctx.stroke();
  ctx.restore();
}

/** Mara: leather apron over a solid bodice, sleeves to the elbow, a wired queue, hammer in hand. */
export function drawMara(ctx, x, y, opts = {}) {
  const t = opts.time ?? 0;
  const apron = opts.silhouette ?? cloth(ctx, -20, -92, 20, -30, [[0, '#6b4226'], [1, '#1c1008']]);
  const bodice = opts.silhouette ?? cloth(ctx, -24, -126, 24, -86, [[0, '#4e3322'], [0.5, '#2d1c11'], [1, '#160c07']]);

  ctx.save();
  ctx.translate(x, y);
  ctx.scale((opts.height ?? 186) / 186, (opts.height ?? 186) / 186);
  glow(ctx, -60, -70, 140, 'rgba(255,140,60,0.24)', 'rgba(180,70,20,0.08)');

  // boots and trews
  ctx.fillStyle = '#0b0f11';
  ctx.beginPath();
  ctx.roundRect(-18, -26, 13, 26, 3);
  ctx.moveTo(6, 0);
  ctx.roundRect(6, -26, 13, 26, 3);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-20, -24);
  ctx.lineTo(-18, -96);
  ctx.lineTo(18, -96);
  ctx.lineTo(20, -24);
  ctx.closePath();
  ctx.fill();

  // the bodice: a solid torso from the shoulders to the waist, so she is never sliced in half
  ctx.fillStyle = bodice;
  ctx.beginPath();
  ctx.moveTo(-23, -88);
  ctx.lineTo(-25, -118);
  ctx.quadraticCurveTo(-26, -132, -12, -136);
  ctx.lineTo(12, -136);
  ctx.quadraticCurveTo(26, -132, 25, -118);
  ctx.lineTo(23, -88);
  ctx.closePath();
  ctx.fill();
  rim(ctx, 'rgba(232,166,104,0.9)', 2.8);

  // the apron in front of it, hem, and the bib straps over the shoulders
  ctx.fillStyle = apron;
  ctx.beginPath();
  ctx.moveTo(-19, -94);
  ctx.lineTo(19, -94);
  ctx.lineTo(16, -32);
  ctx.quadraticCurveTo(0, -26, -16, -32);
  ctx.closePath();
  ctx.fill();
  rim(ctx, 'rgba(232,166,104,0.85)', 2.6);
  ctx.strokeStyle = 'rgba(232,166,104,0.85)';
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.moveTo(-10, -94);
  ctx.lineTo(-7, -130);
  ctx.moveTo(10, -94);
  ctx.lineTo(7, -130);
  ctx.stroke();
  ctx.fillStyle = 'rgba(240,206,132,0.7)';
  ctx.beginPath();
  ctx.arc(0, -94, 3.4, 0, Math.PI * 2);
  ctx.fill();

  // the arm, and the hammer resting in it
  ctx.strokeStyle = opts.silhouette ?? '#2d1c11';
  ctx.lineWidth = 9.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(18, -130);
  ctx.quadraticCurveTo(32, -110, 28, -88);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(232,166,104,0.8)';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(18, -130);
  ctx.quadraticCurveTo(32, -110, 28, -88);
  ctx.stroke();
  ctx.save();
  ctx.translate(28, -82);
  ctx.rotate(0.18);
  ctx.fillStyle = 'rgba(58,46,34,0.98)';
  ctx.fillRect(-2.6, -18, 5.2, 34);
  ctx.fillStyle = 'rgba(84,102,112,0.98)';
  ctx.beginPath();
  ctx.roundRect(-11, -24, 22, 12, 3);
  ctx.fill();
  ctx.strokeStyle = 'rgba(190,214,224,0.7)';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.restore();

  // head, and the queue wired back
  ctx.fillStyle = '#0d1418';
  ctx.beginPath();
  ctx.arc(0, -160, 12.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = cloth(ctx, -12, -172, 12, -146, [[0, '#4a3220'], [1, '#170e09']]);
  ctx.beginPath();
  ctx.moveTo(-12, -164);
  ctx.quadraticCurveTo(-18, -150, -10, -146);
  ctx.quadraticCurveTo(0, -152, 10, -146);
  ctx.quadraticCurveTo(18, -150, 12, -164);
  ctx.quadraticCurveTo(0, -172, -12, -164);
  ctx.closePath();
  ctx.fill();
  rim(ctx, 'rgba(232,166,104,0.9)', 2.4);
  ctx.strokeStyle = 'rgba(58,44,32,0.98)';
  ctx.lineWidth = 5.4;
  ctx.beginPath();
  ctx.moveTo(11, -168);
  ctx.quadraticCurveTo(22, -158, 16, -142);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(240,206,132,0.85)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(16, -158);
  ctx.lineTo(23, -156);
  ctx.stroke();
  ctx.restore();
}

/** A bespoke icon for one item, drawn inside a size x size box at (x, y). */
export function drawItemIcon(ctx, id, x, y, size) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 56, size / 56);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const line = (colour, width, points) => {
    ctx.strokeStyle = colour;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(points[0], points[1]);
    for (let i = 2; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1]);
    ctx.stroke();
  };
  if (id === 'brassLoupe') {
    ctx.strokeStyle = C.brass2;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(24, 22, 13, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(168,228,216,0.3)';
    ctx.beginPath();
    ctx.arc(24, 22, 11, 0, Math.PI * 2);
    ctx.fill();
    line('rgba(255,255,255,0.85)', 2.6, [17, 26, 20, 17, 27, 14]);
    line(C.brass1, 6, [33, 31, 43, 43]);
  } else if (id === 'saltVial') {
    ctx.fillStyle = 'rgba(160,222,206,0.6)';
    ctx.beginPath();
    ctx.roundRect(21, 16, 15, 30, 5);
    ctx.fill();
    ctx.fillStyle = 'rgba(130,212,190,0.95)';
    ctx.beginPath();
    ctx.roundRect(22.5, 26, 12, 18, 3);
    ctx.fill();
    line('#e6f7ef', 2.8, [21, 16, 21, 9, 36, 9, 36, 16]);
    ctx.fillStyle = 'rgba(102,78,48,0.98)';
    ctx.beginPath();
    ctx.roundRect(23, 4, 11, 6, 2);
    ctx.fill();
    line('rgba(255,255,255,0.85)', 2.4, [25, 21, 25, 38]);
  } else if (id === 'tideRubbing') {
    ctx.save();
    ctx.rotate(-0.12);
    ctx.fillStyle = 'rgba(238,228,200,0.98)';
    ctx.beginPath();
    ctx.moveTo(14, 10);
    ctx.lineTo(41, 8);
    ctx.lineTo(43, 46);
    ctx.lineTo(16, 48);
    ctx.closePath();
    ctx.fill();
    line('rgba(96,80,54,0.95)', 1.8, [20, 18, 36, 17, 20, 25, 33, 24, 20, 33, 37, 32]);
    ctx.strokeStyle = 'rgba(168,68,56,0.95)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(30, 38, 5, 0, Math.PI * 1.5);
    ctx.stroke();
    ctx.restore();
  } else if (id === 'tuningFork') {
    line('#6b7f8b', 5, [21, 12, 21, 30, 31, 30, 31, 12, 26, 30, 26, 46]);
    line('#dbe8ee', 2.4, [21, 12, 21, 30, 31, 30, 31, 12, 26, 31, 26, 45]);
  } else if (id === 'starPrism') {
    ctx.fillStyle = 'rgba(158,188,255,0.4)';
    ctx.beginPath();
    ctx.moveTo(28, 8);
    ctx.lineTo(46, 44);
    ctx.lineTo(10, 44);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#c6d6ff';
    ctx.lineWidth = 2.6;
    ctx.stroke();
    line('rgba(255,255,255,0.75)', 1.8, [28, 8, 28, 44, 28, 30, 10, 44]);
  } else if (id === 'gateKey') {
    ctx.strokeStyle = C.brass2;
    ctx.lineWidth = 4.6;
    ctx.beginPath();
    ctx.arc(19, 20, 8, 0, Math.PI * 2);
    ctx.stroke();
    line(C.brass1, 5, [25, 25, 43, 43, 33, 41, 37, 37, 38, 46, 42, 42]);
  }
  ctx.restore();
}

/** A framed bust of a speaker for the dialogue box, in the same silhouette language. */
export function drawPortrait(ctx, who, x, y, w, h) {
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.clip();
  const grad = ctx.createLinearGradient(x, y, x, y + h);
  grad.addColorStop(0, who === 'mara' ? '#33200f' : who === 'ivo' ? '#2a2515' : '#10303a');
  grad.addColorStop(1, '#08131a');
  ctx.fillStyle = grad;
  ctx.fillRect(x, y, w, h);
  const cx = x + w / 2;
  const base = y + h + 4;
  glow(ctx, cx, y + h * 0.5, h * 1.15, who === 'mara' ? 'rgba(255,150,70,0.46)' : who === 'ivo' ? 'rgba(255,196,120,0.44)' : 'rgba(120,220,200,0.42)', 'rgba(0,0,0,0)');
  if (who === 'corin') drawCorin(ctx, cx + 4, base, { height: h * 1.02, facing: 1, time: 0 });
  else if (who === 'ivo') drawIvo(ctx, cx, base, { height: h * 1.02 });
  else if (who === 'mara') drawMara(ctx, cx, base, { height: h * 0.98 });
  ctx.strokeStyle = 'rgba(126,186,172,0.7)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x + 1, y + 1, w - 2, h - 2, 9);
  ctx.stroke();
  ctx.restore();
}
