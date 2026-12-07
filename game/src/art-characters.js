// art-characters.js — Corin, Ivo and Mara as painted figures, the half-body portraits the
// dialogue box shows, and the six satchel props. Every figure stands on a soft contact shadow and
// takes its light from the room it is in: moon-teal on the quay, furnace amber in the foundry,
// silver starlight in the lens-room. The portraits are painted at close range in their own right,
// never a scaled-up sprite, so a face can carry a brow, a nose and a mood.

import { PALETTE as C } from './config.js';

const TAU = Math.PI * 2;

/** Corin: waxed storm coat, wide hat, collar turned up, lantern carried low in front of him. */
export function drawCorin(ctx, x, y, opts = {}) {
  const t = opts.time ?? 0;
  const f = opts.facing ?? 1;
  const k = (opts.height ?? 182) / 182;
  const { dir, rim } = lit(ctx, opts.scene, f, 34);
  const walk = opts.walking ? Math.sin(t * 11) : 0;
  const bob = opts.walking ? Math.abs(Math.sin(t * 11)) * 2 : Math.sin(t * 1.6) * 0.7;
  const lampX = 35 + Math.sin(t * 2.2) * 3;
  ctx.save();
  ctx.translate(x, y);
  shadow(ctx, 32, 7);
  ctx.translate(0, -bob);
  ctx.scale(f * k, k);
  ctx.lineJoin = ctx.lineCap = 'round';
  for (const [bx, lift] of [[-13, -walk * 4], [8, walk * 4]]) {
    paint(ctx, `M${bx - 7} 0 V${-25 + lift} H${bx + 6} V${-9 + lift} Q${bx + 15} ${-6 + lift} ${bx + 16} ${lift} Z`, '#0a1216');
    line(ctx, `M${bx - 7} ${-25 + lift} H${bx + 6}`, 'rgba(150,180,180,0.3)', 1.4);
  }
  paint(ctx, 'M-18 -24 L-17 -52 H17 L18 -24 Z', '#101c21');
  paint(ctx, `M-20 -102 Q${-28 - walk * 3} -62 ${-27 - walk * 4} -24 Q-13 -18 0 -22 Q13 -17 ${26 + walk * 3} -25 Q28 -62 20 -102 Z`, coat(ctx, dir, 26, '#3f7a82', '#1b3f47', '#061116'), rim);
  line(ctx, `M-7 -98 Q${-10 - walk * 2} -60 ${-9 - walk * 3} -24 M7 -98 Q${10 + walk * 2} -60 ${9 + walk * 3} -23`, 'rgba(2,8,11,0.6)', 1.6);
  paint(ctx, 'M-21 -100 Q-28 -128 -15 -138 H15 Q28 -128 21 -100 Z', coat(ctx, dir, 22, '#2f6169', '#1d444c', '#08161b'));
  line(ctx, 'M-21 -101 H21', '#1a120c', 4);
  paint(ctx, 'M-3 -104 H3 V-97 H-3 Z', C.brass2);
  paint(ctx, 'M-28 -124 Q-26 -142 -12 -144 H13 Q26 -142 28 -124 Q2 -112 -28 -124 Z', coat(ctx, dir, 28, '#4a8d95', '#1d444c', '#07141a'), rim);
  line(ctx, 'M-24 -126 Q0 -116 24 -126', 'rgba(2,8,11,0.55)', 1.4);
  line(ctx, 'M-19 -130 Q-31 -112 -25 -92', '#0c1e24', 10);
  paint(ctx, 'M-11 -139 L-16 -154 L-4 -148 L5 -153 L15 -157 L12 -139 Z', lin(ctx, -16, 0, 15, 0, [[0, '#0c1e24'], [1, '#3f7a82']]));
  paint(ctx, 'M-4 -152 H6 V-140 H-4 Z', '#7a5240');
  paint(ctx, 'M-8 -160 Q-10 -175 0 -178 Q10 -179 12 -169 L15 -163 L12 -161 Q13 -154 8 -150 Q-1 -148 -7 -153 Z', skin(ctx, dir, '#eec09a', '#bd8666', '#5e3c32'));
  paint(ctx, 'M-9 -160 Q-12 -174 -3 -178 L-1 -169 Q-6 -165 -5 -157 Z', '#241812');
  line(ctx, 'M5 -168 q3 -1.6 6 0 M6 -164.5 h2.6 M8 -155 h3.4', '#2a1a14', 1.2);
  paint(ctx, 'M2 -157 Q8 -150 12 -157 L12 -153 Q6 -148 -1 -151 Z', 'rgba(40,28,26,0.4)');
  dot(ctx, 8.5, -160, 2.6, `rgba(${RIM[opts.scene] ?? RIM.courtyard},0.5)`);
  ctx.save();
  ctx.translate(1, -174);
  ctx.rotate(-0.06);
  ctx.beginPath();
  ctx.ellipse(0, 0, 34, 6.5, 0, 0, TAU);
  ctx.fillStyle = coat(ctx, dir, 34, '#3f7a82', '#12292f', '#050d10');
  ctx.fill();
  ctx.strokeStyle = rim;
  ctx.lineWidth = 1.3;
  ctx.stroke();
  ctx.restore();
  paint(ctx, 'M-15 -175 Q-16 -193 0 -195 Q16 -193 15 -175 Z', coat(ctx, dir, 15, '#3a727a', '#15313a', '#071318'));
  paint(ctx, 'M-15 -180 Q0 -176 15 -180 V-175 Q0 -171 -15 -175 Z', '#2f8a7c');
  line(ctx, `M15 -130 Q27 -112 ${lampX - 6} -92`, lin(ctx, 12, 0, 32, 0, [[0, '#12303a'], [1, '#3f7a82']]), 11);
  dot(ctx, lampX - 5, -89, 4.6, '#c08a68');
  glow(ctx, lampX, -70, 78, [[0, 'rgba(255,226,170,0.5)'], [0.4, 'rgba(255,160,70,0.16)'], [1, 'rgba(0,0,0,0)']]);
  line(ctx, `M${lampX - 5} -86 Q${lampX} -82 ${lampX} -78`, '#c9a66a', 1.6);
  paint(ctx, `M${lampX - 9} -78 H${lampX + 9} L${lampX + 7} -52 H${lampX - 7} Z`, '#16100c');
  paint(ctx, `M${lampX - 6} -75 H${lampX + 6} L${lampX + 4.6} -56 H${lampX - 4.6} Z`, lin(ctx, 0, -76, 0, -55, [[0, '#fff3cc'], [1, '#ffb45a']]));
  paint(ctx, `M${lampX - 10} -80 H${lampX + 10} L${lampX} -88 Z M${lampX - 8} -52 H${lampX + 8} V-49 H${lampX - 8} Z`, '#241a12');
  ctx.restore();
}

/** Brother Ivo: stooped under a deep cowl, silver-streaked beard, Hesper's ledger under his arm. */
export function drawIvo(ctx, x, y, opts = {}) {
  const f = opts.facing ?? -1;
  const k = (opts.height ?? 196) / 196;
  const { dir, rim } = lit(ctx, opts.scene, f, 38);
  ctx.save();
  ctx.translate(x, y);
  shadow(ctx, 36, 8);
  ctx.scale(f * k, k);
  ctx.lineJoin = ctx.lineCap = 'round';
  paint(ctx, 'M-25 0 Q-34 -60 -23 -122 H22 Q33 -60 27 0 Q0 6 -25 0 Z', coat(ctx, dir, 30, '#8a7650', '#45402e', '#10130f'));
  line(ctx, 'M-25 1 Q0 7 27 1', 'rgba(4,6,4,0.5)', 3);
  line(ctx, 'M-13 -116 Q-17 -60 -15 0 M1 -116 Q3 -60 2 1 M14 -116 Q19 -60 17 -1', 'rgba(4,6,4,0.5)', 1.6);
  paint(ctx, 'M-7 -122 Q-3 -70 -6 -12 H3 Q6 -70 2 -122 Z', coat(ctx, dir, 6, '#5fb8a4', '#3a8a7a', '#1c4a44'));
  line(ctx, 'M-24 -84 Q0 -77 24 -84', '#c2a46a', 2.6);
  line(ctx, 'M4 -81 Q9 -62 4 -46', '#c2a46a', 2.2);
  paint(ctx, 'M-31 -114 L-7 -119 L-3 -91 L-27 -86 Z', '#4e321c');
  paint(ctx, 'M-31 -114 L-7 -119 L-6.4 -115 L-30.4 -110 Z', '#e8dcc0');
  line(ctx, 'M-31 -114 L-7 -119 L-3 -91 L-27 -86 Z', 'rgba(232,197,121,0.6)', 1.3);
  paint(ctx, 'M-23 -118 Q-29 -146 -15 -154 Q-21 -187 -1 -193 Q18 -193 20 -168 Q25 -150 22 -118 Q0 -109 -23 -118 Z', coat(ctx, dir, 24, '#9a855a', '#4d4733', '#12150f'), rim);
  paint(ctx, 'M-2 -168 Q0 -180 8 -178 Q17 -176 17 -164 Q15 -150 6 -149 Q-2 -151 -2 -168 Z', '#100a07');
  paint(ctx, 'M1 -171 Q4 -177 11 -174 L14 -167 L11 -165 Q12 -158 6 -155 Q0 -156 1 -171 Z', skin(ctx, dir, '#f0cba4', '#c79c7a', '#7a5240'));
  paint(ctx, 'M0 -161 Q6 -153 13 -159 Q14 -146 7 -140 Q-3 -143 0 -161 Z', skin(ctx, dir, '#f6f1e4', '#c9c4b8', '#8e897e'));
  line(ctx, 'M5 -170 q3 -1.6 6 -0.4 M7 -167 h2.4', '#3a2a22', 1.1);
  line(ctx, 'M4 -154 Q5 -147 6 -142 M8 -155 Q9 -148 8 -142', 'rgba(120,116,108,0.7)', 0.9);
  paint(ctx, 'M12 -128 Q30 -108 22 -92 Q10 -84 2 -94 Q12 -108 6 -124 Z', coat(ctx, dir, 24, '#8a7650', '#5a5238', '#22241b'), rim);
  dot(ctx, -2, -100, 4.4, '#c49a78');
  ctx.restore();
}

/** Mara: leather apron, sleeves rolled to the elbow, hair wired back, goggles on her brow, hammer in hand. */
export function drawMara(ctx, x, y, opts = {}) {
  const f = opts.facing ?? -1;
  const k = (opts.height ?? 186) / 186;
  const { dir, rim } = lit(ctx, opts.scene, f, 32, 'foundry');
  ctx.save();
  ctx.translate(x, y);
  shadow(ctx, 31, 7);
  ctx.scale(f * k, k);
  ctx.lineJoin = ctx.lineCap = 'round';
  for (const bx of [-11, 9]) {
    paint(ctx, `M${bx - 7} 0 V-26 H${bx + 6} V-9 Q${bx + 14} -6 ${bx + 15} 0 Z`, '#100c0a');
    line(ctx, `M${bx - 7} -26 H${bx + 6}`, 'rgba(190,150,110,0.35)', 1.4);
  }
  paint(ctx, 'M-18 -24 L-17 -94 H17 L18 -24 Z', '#171c20');
  paint(ctx, 'M-22 -90 L-25 -118 Q-26 -133 -12 -136 H12 Q26 -133 25 -118 L22 -90 Z', coat(ctx, dir, 24, '#a8683c', '#55301c', '#190d08'), rim);
  line(ctx, 'M-18 -128 Q-28 -112 -22 -96', '#1c100a', 10);
  paint(ctx, 'M-17 -120 H17 L19 -92 L17 -32 Q0 -25 -17 -32 L-19 -92 Z', coat(ctx, dir, 19, '#c08a4c', '#6e4426', '#24130a'), rim);
  line(ctx, 'M-12 -120 L-9 -136 M12 -120 L9 -136', '#7a4e2a', 3.6);
  for (const [rx, ry] of [[-9, -118], [9, -118], [-13, -86], [13, -86]]) dot(ctx, rx, ry, 1.8, C.brass2);
  line(ctx, 'M-12 -72 H12 V-56 H-12 Z', 'rgba(30,14,6,0.55)', 1.4);
  paint(ctx, 'M-17 -40 Q0 -32 17 -40 L17 -32 Q0 -25 -17 -32 Z', 'rgba(20,10,6,0.6)');
  line(ctx, 'M15 -130 Q26 -120 27 -108', lin(ctx, 10, 0, 30, 0, [[0, '#3a2012'], [1, '#a8683c']]), 11);
  line(ctx, 'M27 -108 Q30 -98 24 -88', lin(ctx, 20, 0, 32, 0, [[0, '#8a5a3c'], [1, '#e6b088']]), 8);
  line(ctx, 'M25 -90 L30 -58', '#5a3c20', 4.5);
  paint(ctx, 'M20 -62 L42 -56 L38 -44 L16 -50 Z', lin(ctx, 16, -62, 42, -44, [[0, '#c6d4dc'], [0.5, '#6c7c86'], [1, '#2a3238']]));
  dot(ctx, 24, -87, 4.6, '#c08a66');
  paint(ctx, 'M-4 -151 H6 V-138 H-4 Z', '#8a5a3c');
  paint(ctx, 'M-8 -158 Q-10 -173 0 -176 Q10 -177 12 -167 L15 -162 L12 -160 Q13 -153 7 -149 Q-2 -148 -8 -153 Z', skin(ctx, dir, '#f0bd90', '#b87c54', '#5c3826'));
  paint(ctx, 'M-10 -156 Q-15 -177 0 -179 Q11 -180 13 -171 Q6 -173 2 -167 Q-3 -160 -4 -153 Z', coat(ctx, dir, 12, '#7a3f20', '#4a2612', '#221008'));
  line(ctx, 'M-11 -166 Q-21 -156 -15 -142', '#3a1c0e', 6);
  line(ctx, 'M-19 -173 L-6 -167', C.brass2, 1.6);
  line(ctx, 'M0 -173 Q6 -177 13 -172', '#b98a3c', 2.8);
  dot(ctx, 6, -175, 2.8, '#9fd0dc');
  line(ctx, 'M4 -168 q3 -1.4 6 0.6 M6 -164.5 h2.4 M8 -154.5 h3.2', '#2a1610', 1.2);
  paint(ctx, 'M3 -158 Q7 -161 11 -158 Q8 -155 3 -158 Z', 'rgba(30,20,14,0.3)');
  ctx.restore();
}

/**
 * A half-body portrait for the dialogue box, painted inside an etched brass oval. `opts.memory`
 * and `opts.mood` set the face: Ivo lifts his brow at 'Read the Ledger First', Mara narrows hers
 * when 'angry' and softens into a half-smile when 'warm'.
 */
export function drawPortrait(ctx, who, x, y, w, h, opts = {}) {
  const cx = x + w / 2;
  const cy = y + h / 2;
  const rx = w / 2 - 2;
  const ry = h / 2 - 2;
  const k = Math.min(w / 100, h / 120);
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, TAU);
  ctx.clip();
  ctx.translate(cx - 50 * k, y + h - 120 * k);
  ctx.scale(k, k);
  ctx.lineJoin = ctx.lineCap = 'round';
  (PORTRAITS[who] ?? portraitCorin)(ctx, opts);
  ctx.fillStyle = radial(ctx, 50, 54, 30, 80, [[0, 'rgba(0,0,0,0)'], [1, 'rgba(2,6,9,0.62)']]);
  ctx.fillRect(-20, -20, 140, 160);
  ctx.restore();
  ctx.save();
  ctx.lineWidth = Math.max(1.6, w * 0.04);
  ctx.strokeStyle = lin(ctx, x, y, x + w, y + h, [[0, '#f6dc9c'], [0.5, '#a8782e'], [1, '#4e3210']]);
  ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, TAU); ctx.stroke();
  ctx.lineWidth = 1;
  ctx.strokeStyle = 'rgba(255,240,204,0.5)';
  ctx.beginPath(); ctx.ellipse(cx, cy, rx - w * 0.09, ry - w * 0.09, 0, 0, TAU); ctx.stroke();
  ctx.restore();
}

/** A hand-painted prop for one satchel item, drawn edge to edge in a size x size box at (x, y). */
export function drawItemIcon(ctx, id, x, y, size) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 56, size / 56);
  ctx.lineJoin = ctx.lineCap = 'round';
  glow(ctx, 28, 28, 30, [[0, 'rgba(255,228,170,0.2)'], [1, 'rgba(255,228,170,0)']]);
  (ICONS[id] ?? iconKey)(ctx);
  ctx.restore();
}

// ---------------------------------------------------------------- brushes

/** Rim light per room: its colour, and the side it falls from in the figure's own space. */
const RIM = { courtyard: '150,216,222', foundry: '255,172,96', observatory: '178,190,255' };

const lin = (ctx, x0, y0, x1, y1, stops) => {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  for (const [at, colour] of stops) g.addColorStop(at, colour);
  return g;
};

const radial = (ctx, x, y, r0, r1, stops) => {
  const g = ctx.createRadialGradient(x, y, r0, x, y, r1);
  for (const [at, colour] of stops) g.addColorStop(at, colour);
  return g;
};

const glow = (ctx, x, y, r, stops) => {
  ctx.fillStyle = radial(ctx, x, y, 0, r, stops);
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
};

const dot = (ctx, x, y, r, fill) => {
  ctx.fillStyle = fill;
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
};

/** Fill an SVG path; `rim` strokes the same path so a lit edge can ride on top of the fill. */
const paint = (ctx, d, fill, rim = null) => {
  const p = new Path2D(d);
  ctx.fillStyle = fill;
  ctx.fill(p);
  if (rim) {
    ctx.strokeStyle = rim;
    ctx.lineWidth = 1.4;
    ctx.stroke(p);
  }
};

const line = (ctx, d, stroke, width = 1) => {
  ctx.strokeStyle = stroke;
  ctx.lineWidth = width;
  ctx.stroke(new Path2D(d));
};

/** Which side a figure is lit from, and the stroke that only catches that side. */
function lit(ctx, scene, facing, span, fallback = 'courtyard') {
  const rgb = RIM[scene] ?? RIM[fallback];
  const dir = (scene === 'foundry' ? -1 : 1) * facing;
  const g = ctx.createLinearGradient(dir * span, 0, -dir * span * 0.5, 0);
  g.addColorStop(0, `rgba(${rgb},0.85)`);
  g.addColorStop(1, `rgba(${rgb},0)`);
  return { dir, rim: g };
}

/** A cloth gradient lit from `dir`: bright edge, mid body, dark far side. */
const coat = (ctx, dir, span, a, b, c) => lin(ctx, dir * span, 0, -dir * span, 0, [[0, a], [0.45, b], [1, c]]);

/** Skin lit from `dir`, with a mid tone at the turn of the face. */
const skin = (ctx, dir, a, b, c) => lin(ctx, dir * 14, 0, -dir * 10, 0, [[0, a], [0.5, b], [1, c]]);

/** A soft contact shadow under a figure standing at the origin: wide, dark, and feathered. */
function shadow(ctx, rx, ry) {
  ctx.save();
  ctx.translate(0, 2);
  ctx.scale(1, ry / rx);
  ctx.fillStyle = radial(ctx, 0, 0, rx * 0.15, rx, [[0, 'rgba(2,5,9,0.68)'], [0.55, 'rgba(2,5,9,0.3)'], [1, 'rgba(2,5,9,0)']]);
  ctx.beginPath(); ctx.arc(0, 0, rx, 0, TAU); ctx.fill();
  ctx.restore();
}

/** Eyes, brows and mouth for a portrait: where they sit, and how the face is set. */
function features(ctx, o) {
  const { cx, y, dx, tilt = 0, lid = 0, look = 0, brow = 0, mouth, smile = 0 } = o;
  for (const s of [-1, 1]) {
    const ex = cx + s * dx;
    ctx.save();
    ctx.translate(ex, y);
    ctx.scale(1, 1 - lid * 0.55);
    paint(ctx, 'M-4.6 0 Q0 -3.6 4.6 0 Q0 2.4 -4.6 0 Z', '#e6ded0');
    dot(ctx, look, -0.4, 2.1, '#2a1c14');
    dot(ctx, look + 0.8, -1.1, 0.7, 'rgba(255,255,255,0.9)');
    line(ctx, 'M-5 -0.3 Q0 -4.2 5 -0.3', '#1e120c', 1.1);
    ctx.restore();
    line(ctx, `M${ex - s * 6} ${y - 6.4 + tilt + brow} Q${ex} ${y - 8.6 + brow} ${ex + s * 6} ${y - 6.8 - tilt * 0.4 + brow}`, '#2a1c16', 2.2);
  }
  line(ctx, `M${cx - 6.5} ${mouth} Q${cx} ${mouth + smile * 3} ${cx + 6.5} ${mouth - smile * 0.6}`, '#5a2a22', 1.6);
  line(ctx, `M${cx - 3.5} ${mouth + 3.2} Q${cx} ${mouth + 4.4} ${cx + 3.5} ${mouth + 3.2}`, 'rgba(90,42,34,0.4)', 1);
}

/** The oval's own backdrop: a vertical wash plus one warm or cool key light. */
function backdrop(ctx, stops, lx, ly, lr, stops2) {
  ctx.fillStyle = lin(ctx, 0, -20, 0, 140, stops);
  ctx.fillRect(-20, -20, 140, 160);
  glow(ctx, lx, ly, lr, stops2);
}

// ---------------------------------------------------------------- the portraits

function portraitCorin(ctx) {
  backdrop(ctx, [[0, '#0a2630'], [0.6, '#133c44'], [1, '#06141a']], 10, 112, 78, [[0, 'rgba(255,200,124,0.6)'], [0.5, 'rgba(255,150,64,0.16)'], [1, 'rgba(0,0,0,0)']]);
  for (let i = 0; i < 16; i++) line(ctx, `M${-6 + i * 8} ${-14 + ((i * 37) % 70)} l-9 52`, 'rgba(190,232,236,0.09)', 1);
  paint(ctx, 'M-14 132 Q-4 92 30 82 L70 82 Q104 92 114 132 Z', lin(ctx, 0, 80, 100, 130, [[0, '#4a8d95'], [0.4, '#1b4048'], [1, '#050f13']]));
  line(ctx, 'M30 82 Q50 98 70 82 M16 104 Q50 118 84 104', 'rgba(2,8,11,0.55)', 1.6);
  paint(ctx, 'M35 72 Q50 84 65 72 L67 86 Q50 97 33 86 Z', lin(ctx, 33, 0, 67, 0, [[0, '#3fae9c'], [1, '#1b5c54']]));
  paint(ctx, 'M34 90 L22 58 L45 76 Z', lin(ctx, 22, 58, 45, 90, [[0, '#3f7a82'], [1, '#0c2026']]));
  paint(ctx, 'M66 90 L80 60 L55 76 Z', lin(ctx, 55, 60, 80, 90, [[0, '#0c2026'], [1, '#2a5a62']]));
  line(ctx, 'M22 58 L45 76 M80 60 L55 76', 'rgba(150,220,220,0.3)', 1);
  paint(ctx, 'M41 60 H59 V80 Q50 87 41 80 Z', '#7e5442');
  paint(ctx, 'M31 36 C31 15 69 15 69 36 L68 50 Q67 68 53 73 Q40 74 34 62 Q30 52 31 36 Z', lin(ctx, 30, 0, 69, 0, [[0, '#f0c49c'], [0.45, '#c48e6c'], [1, '#66443e']]));
  paint(ctx, 'M32 42 Q26 44 28 53 Q30 57 34 54 Z', '#a4705a');
  paint(ctx, 'M31 36 Q30 20 46 18 L42 32 Q35 36 34 46 Z', '#23170f');
  paint(ctx, 'M35 54 Q50 78 67 54 Q66 68 53 73 Q40 74 34 62 Z', 'rgba(38,28,26,0.32)');
  paint(ctx, 'M52 36 L57 53 Q54 56 50 54 Z', 'rgba(96,54,42,0.42)');
  line(ctx, 'M52 36 L57 53', 'rgba(255,222,190,0.55)', 1.1);
  features(ctx, { cx: 51, y: 43, dx: 9, tilt: 0.9, lid: 0.15, look: 0.9, mouth: 61, smile: -0.25 });
  glow(ctx, 38, 52, 16, [[0, 'rgba(255,206,140,0.4)'], [1, 'rgba(255,206,140,0)']]);
  paint(ctx, 'M30 28 Q50 22 69 28 L69 36 Q50 31 30 37 Z', 'rgba(6,12,16,0.42)');
  ctx.save();
  ctx.translate(49, 25);
  ctx.rotate(-0.1);
  ctx.beginPath(); ctx.ellipse(0, 0, 47, 9.5, 0, 0, TAU);
  ctx.fillStyle = lin(ctx, -47, 0, 47, 0, [[0, '#3f7a82'], [0.45, '#12292f'], [1, '#040b0e']]); ctx.fill();
  ctx.restore();
  paint(ctx, 'M24 24 Q22 -9 50 -11 Q78 -9 76 22 Q50 16 24 24 Z', lin(ctx, 24, 0, 76, 0, [[0, '#3a727a'], [0.5, '#15313a'], [1, '#061116']]));
  paint(ctx, 'M24 20 Q50 12 76 18 L76 23 Q50 17 24 25 Z', '#2f8a7c');
  for (let i = 0; i < 7; i++) dot(ctx, 14 + i * 11, 27 - (i % 2) * 2, 0.9, 'rgba(210,240,240,0.55)');
}

function portraitIvo(ctx, opts) {
  const pleased = opts.memory === 'Read the Ledger First';
  backdrop(ctx, [[0, '#17120c'], [0.55, '#33240f'], [1, '#0c0906']], 92, 100, 84, [[0, 'rgba(255,186,100,0.62)'], [0.5, 'rgba(226,110,40,0.16)'], [1, 'rgba(0,0,0,0)']]);
  line(ctx, 'M6 124 Q6 6 50 2 Q94 6 94 124', 'rgba(255,214,160,0.07)', 6);
  paint(ctx, 'M-14 132 Q-2 96 28 86 L72 86 Q102 96 114 132 Z', lin(ctx, 0, 86, 100, 130, [[0, '#2c2a1e'], [0.5, '#5e5236'], [1, '#9c8656']]));
  paint(ctx, 'M33 88 Q29 110 33 132 H46 Q42 110 44 88 Z M56 88 Q58 110 54 132 H67 Q71 110 65 88 Z', lin(ctx, 30, 0, 70, 0, [[0, '#2f6e64'], [1, '#7fd0bc']]));
  paint(ctx, 'M8 132 Q2 66 22 34 Q36 8 56 10 Q82 14 86 52 Q90 92 98 132 Z', lin(ctx, 8, 0, 94, 0, [[0, '#1d1b14'], [0.55, '#4a4430'], [1, '#8f7a4c']]));
  line(ctx, 'M24 34 Q14 70 18 124 M80 40 Q84 80 82 124', 'rgba(6,6,4,0.5)', 1.6);
  paint(ctx, 'M30 46 Q30 22 52 22 Q74 24 74 50 Q72 76 52 80 Q32 76 30 46 Z', '#0c0805');
  paint(ctx, 'M35 44 Q36 28 52 28 Q68 30 68 46 L67 58 Q64 70 52 72 Q40 70 37 58 Z', lin(ctx, 35, 0, 68, 0, [[0, '#7a5646'], [0.5, '#c79c7a'], [1, '#f2cda4']]));
  line(ctx, 'M41 33.5 Q52 31.5 63 34.5 M42 37.5 Q52 36 62 38.5', 'rgba(70,40,30,0.5)', 0.9);
  paint(ctx, 'M53 42 L57 56 Q54 58.5 50 57 Z', 'rgba(110,66,48,0.4)');
  features(ctx, { cx: 52, y: 46, dx: 8, lid: 0.2, look: -0.7, brow: pleased ? -2.6 : 0, mouth: 61, smile: pleased ? 0.7 : 0.15 });
  for (const ex of [44, 60]) {
    ctx.beginPath(); ctx.arc(ex, 46, 5.6, 0, TAU);
    ctx.strokeStyle = '#d9b56a'; ctx.lineWidth = 1.1; ctx.stroke();
  }
  line(ctx, 'M49.6 46 H54.4 M41.5 43 l3 -2.4 M57.5 43 l3 -2.4', 'rgba(255,250,230,0.75)', 1);
  paint(ctx, 'M37 56 Q44 63 52 60 Q60 63 67 56 Q69 80 57 98 Q52 104 47 98 Q35 80 37 56 Z', lin(ctx, 37, 0, 67, 0, [[0, '#8c877c'], [0.5, '#dcd6c8'], [1, '#f8f3e6']]));
  line(ctx, 'M44 66 Q45 82 49 96 M52 66 Q53 84 53 100 M60 66 Q60 82 57 96', 'rgba(110,106,98,0.6)', 0.9);
  paint(ctx, 'M42 59 Q52 54 62 59 Q52 63 42 59 Z', '#f2ede0');
}

function portraitMara(ctx, opts) {
  const mood = opts.mood ?? (opts.memory === 'Forced My Drawer' ? 'angry' : opts.memory === 'Returned Loupe' ? 'warm' : 'steady');
  const angry = mood === 'angry';
  const warm = mood === 'warm';
  backdrop(ctx, [[0, '#24110a'], [0.55, '#4a2410'], [1, '#100806']], 6, 104, 86, [[0, 'rgba(255,170,76,0.66)'], [0.5, 'rgba(232,96,30,0.18)'], [1, 'rgba(0,0,0,0)']]);
  for (let i = 0; i < 10; i++) dot(ctx, (i * 37 + 11) % 100, (i * 53 + 7) % 80, 0.9, `rgba(255,${180 + ((i * 13) % 60)},90,0.7)`);
  ctx.save();
  ctx.translate(100, 0);
  ctx.scale(-1, 1); // she looks into the hall, the furnace on her cheek
  paint(ctx, 'M-14 132 Q-2 94 30 86 L70 86 Q102 94 114 132 Z', lin(ctx, 0, 86, 100, 130, [[0, '#22110a'], [0.5, '#5a341e'], [1, '#a8683c']]));
  paint(ctx, 'M40 84 L50 102 L60 84 Z', lin(ctx, 40, 0, 60, 0, [[0, '#7a4e34'], [1, '#e6b088']]));
  paint(ctx, 'M27 132 L31 98 Q50 107 69 98 L73 132 Z', lin(ctx, 27, 0, 73, 0, [[0, '#3a2010'], [0.5, '#7a4c28'], [1, '#c48e50']]));
  line(ctx, 'M33 100 L30 85 M67 100 L70 85', '#8a5a30', 4);
  paint(ctx, 'M42 64 H58 V86 Q50 93 42 86 Z', lin(ctx, 42, 0, 58, 0, [[0, '#6a402c'], [1, '#c08a66']]));
  ctx.fillStyle = lin(ctx, 10, 0, 40, 0, [[0, '#1c0e08'], [1, '#5a2e16']]);
  ctx.beginPath(); ctx.arc(22, 40, 12, 0, TAU); ctx.fill();
  line(ctx, 'M8 32 L36 46', C.brass2, 1.8);
  paint(ctx, 'M32 38 C32 18 68 18 68 38 L68 50 Q67 66 54 72 Q42 73 35 62 Q31 52 32 38 Z', lin(ctx, 32, 0, 68, 0, [[0, '#6e4430'], [0.5, '#bd8058'], [1, '#f2be90']]));
  paint(ctx, 'M33 44 Q27 46 29 54 Q31 58 35 55 Z', '#8a5a3c');
  paint(ctx, 'M31 46 Q25 18 50 14 Q73 16 72 36 Q60 26 48 28 Q38 30 35 46 Z', lin(ctx, 30, 0, 72, 0, [[0, '#221008'], [1, '#7a4020']]));
  line(ctx, 'M37 30 Q31 38 34 47 M69 34 Q74 44 70 53', '#5a2e16', 1.6);
  paint(ctx, 'M53 40 L58 55 Q55 58 51 56 Z', 'rgba(96,50,32,0.42)');
  ctx.save();
  ctx.translate(60, 57);
  ctx.rotate(-0.4);
  ctx.fillStyle = 'rgba(22,14,10,0.34)';
  ctx.beginPath(); ctx.ellipse(0, 0, 6, 3.2, 0, 0, TAU); ctx.fill();
  ctx.restore();
  features(ctx, { cx: 52, y: 46, dx: 8.5, tilt: angry ? 2.4 : warm ? -0.4 : 0.8, brow: warm ? -1.2 : 0, lid: angry ? 0.4 : 0.12, look: 0.8, mouth: 62, smile: warm ? 0.9 : angry ? -0.7 : 0 });
  line(ctx, 'M31 34 Q51 25 71 34', '#6a4c20', 5.5);
  for (const gx of [43, 59]) {
    ctx.beginPath(); ctx.arc(gx, 30, 6.4, 0, TAU);
    ctx.fillStyle = lin(ctx, gx - 6, 24, gx + 6, 36, [[0, '#17343c'], [1, '#8cc4d2']]); ctx.fill();
    ctx.strokeStyle = '#d9b56a'; ctx.lineWidth = 1.8; ctx.stroke();
    line(ctx, `M${gx - 3.4} 28.6 l3 -2.6`, 'rgba(255,255,255,0.8)', 1.1);
  }
  ctx.restore();
}

const PORTRAITS = { corin: portraitCorin, ivo: portraitIvo, mara: portraitMara };

// ---------------------------------------------------------------- the satchel props

function iconLoupe(ctx) {
  line(ctx, 'M33 32 L49 48', '#070d10', 10);
  line(ctx, 'M34 33 L48 47', '#6a4424', 7.5);
  line(ctx, 'M35 34 L47 46', '#b98246', 3.6);
  line(ctx, 'M36.5 34.5 L45 43', 'rgba(255,238,196,0.8)', 1.2);
  line(ctx, 'M30 29 L35.5 34.5', '#0a1216', 9);
  line(ctx, 'M30.5 29.5 L35 34', C.brass2, 6);
  ctx.beginPath(); ctx.arc(22, 22, 15, 0, TAU);
  ctx.strokeStyle = '#070d10'; ctx.lineWidth = 9; ctx.stroke();
  ctx.strokeStyle = lin(ctx, 7, 7, 37, 37, [[0, '#fbe6ae'], [0.5, '#b8862e'], [1, '#5c3c12']]); ctx.lineWidth = 5.6; ctx.stroke();
  ctx.beginPath(); ctx.arc(22, 22, 11.6, 0, TAU);
  ctx.fillStyle = radial(ctx, 18, 18, 1, 16, [[0, 'rgba(214,250,244,0.75)'], [1, 'rgba(52,128,128,0.4)']]); ctx.fill();
  paint(ctx, 'M12.5 25 Q11 15 21 11.5 Q16 16.5 16 25.5 Z', 'rgba(255,255,255,0.9)');
  line(ctx, 'M26 30 l3.4 2.6', 'rgba(255,255,255,0.6)', 1.3);
}

function iconVial(ctx) {
  paint(ctx, 'M19 13 H37 V40 Q37 49 28 49 Q19 49 19 40 Z', '#070d10');
  paint(ctx, 'M20.5 14 H35.5 V40 Q35.5 47.5 28 47.5 Q20.5 47.5 20.5 40 Z', 'rgba(206,240,234,0.5)');
  paint(ctx, 'M20.5 25 H35.5 V40 Q35.5 47.5 28 47.5 Q20.5 47.5 20.5 40 Z', lin(ctx, 20, 25, 36, 48, [[0, '#a6f0d8'], [0.5, '#3fb39a'], [1, '#12645c']]));
  line(ctx, 'M20.5 25 Q28 27.6 35.5 25', '#f0fff9', 1.5);
  paint(ctx, 'M22 7 H34 V14 H22 Z', 'rgba(214,244,238,0.7)');
  line(ctx, 'M20.5 7.4 H35.5', '#f2fffb', 2.2);
  paint(ctx, 'M23.6 1.6 H32.4 V7.4 H23.6 Z', lin(ctx, 23, 0, 33, 0, [[0, '#8a6238'], [1, '#e2b274']]));
  line(ctx, 'M22 13 Q28 17 34 13', '#c9a66a', 1.2);
  paint(ctx, 'M34 14 L43 17 L41 25 L33 22 Z', '#ecdcbe');
  line(ctx, 'M35.6 17.6 l4.4 1.3 M35 20.2 l3.6 1.1', 'rgba(90,60,30,0.85)', 0.9);
  for (const [bx, by, br] of [[26, 34, 1.5], [30.5, 39, 1.1], [26.5, 42.5, 0.8]]) dot(ctx, bx, by, br, 'rgba(255,255,255,0.75)');
  line(ctx, 'M23.4 17 V41', 'rgba(255,255,255,0.8)', 1.9);
}

function iconFork(ctx) {
  line(ctx, 'M8 15 Q4 21 8 27 M48 15 Q52 21 48 27', 'rgba(190,244,234,0.55)', 1.6);
  const d = 'M18 6 V25 Q18 34 28 34 Q38 34 38 25 V6 M28 34 V45';
  line(ctx, d, '#070d10', 9.5);
  line(ctx, d, '#7a919c', 5.6);
  line(ctx, 'M16.4 7 V25 M26.4 36 V44', '#f2fbff', 1.5);
  dot(ctx, 28, 47.5, 4.6, '#070d10');
  ctx.fillStyle = lin(ctx, 25, 44, 31, 51, [[0, '#f2fbff'], [1, '#5c7480']]);
  ctx.beginPath(); ctx.arc(28, 47.5, 3.4, 0, TAU); ctx.fill();
}

function iconRubbing(ctx) {
  ctx.save();
  ctx.translate(28, 28);
  ctx.rotate(-0.1);
  ctx.translate(-28, -28);
  paint(ctx, 'M11 6 L44 4 L46 48 L13 51 Z', '#070d10');
  paint(ctx, 'M12.6 7.6 L42.6 5.8 L44.4 46.6 L14.4 49.4 Z', lin(ctx, 12, 6, 44, 50, [[0, '#fbf2da'], [1, '#cbb88e']]));
  line(ctx, 'M17 13 H38 M17 18 H34 M17 23 H39 M17 41 H30', 'rgba(70,58,44,0.5)', 1.2);
  line(ctx, 'M16 32 q4 -6 8 0 t8 0 t8 0', 'rgba(36,32,28,0.85)', 2.2);
  line(ctx, 'M26 44 Q36 45 39 35', '#b2382a', 2.4);
  dot(ctx, 39, 34, 2.2, '#b2382a');
  paint(ctx, 'M42.6 5.8 L44.4 46.6 L38 47.4 Q41 28 42.6 5.8 Z', 'rgba(110,90,60,0.4)');
  ctx.restore();
}

function iconPrism(ctx) {
  paint(ctx, 'M40 33 L55 24 V44 Z', lin(ctx, 40, 0, 55, 0, [[0, 'rgba(255,244,206,0.7)'], [1, 'rgba(120,160,255,0)']]));
  paint(ctx, 'M28 5 L48 47 H8 Z', '#070d10');
  paint(ctx, 'M28 7.4 L46 45.4 H10 Z', lin(ctx, 10, 8, 46, 46, [[0, '#eef4ff'], [0.5, '#8fb0f2'], [1, '#36489e']]));
  paint(ctx, 'M28 7.4 L28 33 L10 45.4 Z', 'rgba(255,255,255,0.38)');
  paint(ctx, 'M28 33 L46 45.4 H10 Z', 'rgba(26,36,104,0.5)');
  line(ctx, 'M28 7.4 L46 45.4 H10 Z M28 7.4 V33 M28 33 L46 45.4 M28 33 L10 45.4', 'rgba(244,248,255,0.95)', 1.3);
  line(ctx, 'M28 1.6 V9.4 M24.1 5.5 H31.9', '#ffffff', 1.5);
}

function iconKey(ctx) {
  const d = 'M22 22 L46 46 M36 36 L31 41 M41 41 L36 46 M45 45 L40 50';
  const brass = lin(ctx, 6, 6, 28, 28, [[0, '#fbe6ae'], [0.5, '#b8862e'], [1, '#5c3c12']]);
  line(ctx, d, '#070d10', 9);
  ctx.beginPath(); ctx.arc(17, 17, 10.5, 0, TAU);
  ctx.strokeStyle = '#070d10'; ctx.lineWidth = 9; ctx.stroke();
  line(ctx, d, '#a8792e', 5.2);
  ctx.strokeStyle = brass; ctx.lineWidth = 5.2; ctx.stroke();
  line(ctx, 'M23 21 L45 43', '#fbeec4', 1.3);
  ctx.beginPath(); ctx.arc(17, 17, 10.5, -2.7, -1.2);
  ctx.strokeStyle = '#fff6d8'; ctx.lineWidth = 1.6; ctx.stroke();
  for (const [vx, vy] of [[33, 38.6], [38, 43.6], [42, 47.6]]) dot(ctx, vx, vy, 1.5, 'rgba(120,214,184,0.75)');
}

const ICONS = { brassLoupe: iconLoupe, saltVial: iconVial, tuningFork: iconFork, tideRubbing: iconRubbing, starPrism: iconPrism, gateKey: iconKey };
