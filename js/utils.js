export function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function normalizeAngle(angle) {
  let a = angle % (Math.PI * 2);
  if (a <= -Math.PI) a += Math.PI * 2;
  if (a > Math.PI) a -= Math.PI * 2;
  return a;
}

export function distance(x1, y1, x2, y2) {
  return Math.hypot(x2 - x1, y2 - y1);
}

/**
 * Ray-segment intersection.
 * Returns { t, x, y, nx, ny } or null.
 */
export function intersectRaySegment(ox, oy, dx, dy, x1, y1, x2, y2) {
  const vx = x2 - x1;
  const vy = y2 - y1;
  const denom = dx * vy - dy * vx;
  if (Math.abs(denom) < 1e-6) return null;

  const qpx = x1 - ox;
  const qpy = y1 - oy;
  const t = (qpx * vy - qpy * vx) / denom;
  const u = (qpx * dy - qpy * dx) / denom;

  if (t > 1e-3 && u >= 0 && u <= 1) {
    const len = Math.hypot(vx, vy) || 1;
    let nx = -vy / len;
    let ny = vx / len;
    if (dx * nx + dy * ny > 0) {
      nx = -nx;
      ny = -ny;
    }
    return {
      t,
      x: ox + dx * t,
      y: oy + dy * t,
      nx,
      ny,
    };
  }
  return null;
}

/**
 * Ray-circle intersection.
 * Returns nearest positive hit { t, x, y, nx, ny } or null.
 */
export function intersectRayCircle(ox, oy, dx, dy, cx, cy, r) {
  const fx = ox - cx;
  const fy = oy - cy;
  const b = 2 * (fx * dx + fy * dy);
  const c = fx * fx + fy * fy - r * r;
  const disc = b * b - 4 * c;
  if (disc < 0) return null;

  const sqrtDisc = Math.sqrt(disc);
  let t = (-b - sqrtDisc) * 0.5;
  if (t <= 1e-3) {
    t = (-b + sqrtDisc) * 0.5;
    if (t <= 1e-3) return null;
  }

  const x = ox + dx * t;
  const y = oy + dy * t;
  const nx = (x - cx) / r;
  const ny = (y - cy) / r;
  return { t, x, y, nx, ny };
}

export function reflectVector(dx, dy, nx, ny) {
  const dot = dx * nx + dy * ny;
  return {
    dx: dx - 2 * dot * nx,
    dy: dy - 2 * dot * ny,
  };
}

export function toRoman(num) {
  const map = ['', 'I', 'II', 'III', 'IV', 'V'];
  return map[num] || String(num);
}
