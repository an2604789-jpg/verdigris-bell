// pathing.js — where Corin may stand and how he gets there. A scene declares walkable floor
// polygons; a click anywhere is clamped onto the nearest polygon, and the walk is a straight
// line along the terrace at a snappy speed. A second click while walking snaps him forward, so
// the player never waits for an animation they have already cancelled.

import { SPEED } from './config.js';

const pointInPolygon = (polygon, x, y) => {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const a = polygon[i];
    const b = polygon[j];
    if (a.y > y !== b.y > y && x < ((b.x - a.x) * (y - a.y)) / (b.y - a.y) + a.x) inside = !inside;
  }
  return inside;
};

const nearestOnSegment = (a, b, x, y) => {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = dx * dx + dy * dy;
  const t = len === 0 ? 0 : Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / len));
  return { x: a.x + dx * t, y: a.y + dy * t };
};

/** The point of a polygon nearest to (x, y): the point itself when it is already inside. */
function nearestOnPolygon(polygon, x, y) {
  if (pointInPolygon(polygon, x, y)) return { x, y };
  let best = { x: polygon[0].x, y: polygon[0].y };
  let bestDist = Infinity;
  for (let i = 0; i < polygon.length; i++) {
    const p = nearestOnSegment(polygon[i], polygon[(i + 1) % polygon.length], x, y);
    const d = (p.x - x) ** 2 + (p.y - y) ** 2;
    if (d < bestDist) {
      bestDist = d;
      best = p;
    }
  }
  return best;
}

/** Clamp any point onto the scene's floor: the nearest of its walkable polygons wins. */
export function clampToFloor(scene, x, y) {
  const polygons = scene.floor ?? [];
  if (polygons.length === 0) return { x, y };
  let best = nearestOnPolygon(polygons[0], x, y);
  let bestDist = Infinity;
  for (const polygon of polygons) {
    const p = nearestOnPolygon(polygon, x, y);
    const d = (p.x - x) ** 2 + (p.y - y) ** 2;
    if (d < bestDist) {
      bestDist = d;
      best = p;
    }
  }
  return best;
}

export const distance = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);

/** The spot Corin stands on to reach a hotspot: its declared approach point, on the floor. */
export function standFor(scene, hotspot) {
  const point = hotspot.approach ?? scene.entry;
  return clampToFloor(scene, point.x, point.y);
}

/** Begin a walk. `instant` puts him there at once, for a hurried second click. */
export function startWalk(player, scene, x, y, instant = false) {
  const target = clampToFloor(scene, x, y);
  player.walking = !instant;
  player.tx = target.x;
  player.ty = target.y;
  player.facing = target.x < player.x - 1 ? -1 : target.x > player.x + 1 ? 1 : player.facing;
  if (instant) {
    player.x = target.x;
    player.y = target.y;
  }
  return player;
}

/**
 * Advance a walk by dt seconds. Returns true on the step that arrives, so the caller can run
 * whatever action the walk was standing in for.
 */
export function stepWalk(player, scene, dt) {
  if (!player.walking) return false;
  const dx = player.tx - player.x;
  const dy = player.ty - player.y;
  const left = Math.hypot(dx, dy);
  const step = (player.hurried ? SPEED.snap : SPEED.walk) * dt;
  if (left <= Math.max(SPEED.arrive, step)) {
    player.x = player.tx;
    player.y = player.ty;
    player.walking = false;
    player.hurried = false;
    return true;
  }
  player.x += (dx / left) * step;
  player.y += (dy / left) * step;
  if (Math.abs(dx) > 2) player.facing = dx > 0 ? 1 : -1;
  void scene;
  return false;
}
