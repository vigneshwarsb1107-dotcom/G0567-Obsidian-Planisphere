export function normalizeRad(a) {
  const twoPi = Math.PI * 2;
  return ((a % twoPi) + twoPi) % twoPi;
}

export function shortestAngleDiffRad(a, b) {
  const na = normalizeRad(a);
  const nb = normalizeRad(b);
  let diff = Math.abs(na - nb);
  if (diff > Math.PI) diff = Math.PI * 2 - diff;
  return diff;
}

export function createMechanicsState(track) {
  const wheels = (track.starWheels || []).map((w) => ({
    id: w.id,
    x: w.x,
    y: w.y,
    radius: w.radius || 28,
    interactRadius: w.interactRadius || 76,
    angle: normalizeRad(w.initialAngle || 0),
    displayAngle: normalizeRad(w.initialAngle || 0),
    targetAngle: normalizeRad(w.targetAngle || 0),
    polarity: w.polarity || "+",
    aligned: false,
    lockFlash: 0,
  }));

  const bridges = (track.bridges || []).map((b) => ({
    id: b.id,
    x: b.x,
    y: b.y,
    width: b.width || 84,
    height: b.height || 84,
    requiredWheels: b.requiredWheels || [],
    requireOppositePolarity: b.requireOppositePolarity !== false,
    decaySeconds: b.decaySeconds || null,
    activeTimer: 0,
    state: "inactive", // "inactive" | "transitioning" | "active"
    progress: 0,
    mismatch: false,
  }));

  const hazards = (track.hazards || []).map((h, idx) => ({
    id: h.id || `h${idx}`,
    baseX: h.x,
    baseY: h.y,
    x: h.x,
    y: h.y,
    rangeX: h.rangeX || 0,
    rangeY: h.rangeY || 0,
    speed: h.speed || 2.0,
    radius: h.radius || 13,
    phase: idx * Math.PI * 0.5,
  }));

  return {
    wheels,
    bridges,
    hazards,
    nearbyWheelId: null,
    hazardHit: false,
  };
}

export function findNearbyWheel(mechanics, px, py) {
  let best = null;
  let bestDistSq = Infinity;
  for (const w of mechanics.wheels) {
    const dx = px - w.x;
    const dy = py - w.y;
    const d2 = dx * dx + dy * dy;
    if (d2 <= w.interactRadius * w.interactRadius && d2 < bestDistSq) {
      best = w;
      bestDistSq = d2;
    }
  }
  return best;
}

export function rotateNearbyWheel(mechanics, px, py, dir = 1) {
  const wheel = findNearbyWheel(mechanics, px, py);
  if (!wheel || wheel.aligned) return false;

  const step = (Math.PI / 4) * (dir >= 0 ? 1 : -1);
  wheel.angle = normalizeRad(wheel.angle + step);
  if (shortestAngleDiffRad(wheel.angle, wheel.targetAngle) <= 0.22) {
    wheel.angle = wheel.targetAngle;
    wheel.aligned = true;
    wheel.lockFlash = 1.0;
  }
  return true;
}

export function checkBridgeRequirements(bridge, wheelsById) {
  const reqs = bridge.requiredWheels.map((id) => wheelsById[id]).filter(Boolean);
  if (reqs.length === 0) return false;
  if (!reqs.every((w) => w.aligned)) return false;
  if (bridge.requireOppositePolarity && reqs.length >= 2) {
    const hasPos = reqs.some((w) => w.polarity === "+");
    const hasNeg = reqs.some((w) => w.polarity === "-");
    return hasPos && hasNeg;
  }
  return true;
}

export function updateMechanics(mechanics, player, dt) {
  const safeDt = Math.min(dt, 0.05);
  const nearby = findNearbyWheel(mechanics, player.x, player.y);
  mechanics.nearbyWheelId = nearby ? nearby.id : null;

  // Smooth visual rotation interpolation
  for (const w of mechanics.wheels) {
    let diff = w.angle - w.displayAngle;
    if (diff > Math.PI) diff -= Math.PI * 2;
    if (diff < -Math.PI) diff += Math.PI * 2;
    w.displayAngle = normalizeRad(w.displayAngle + diff * Math.min(1, safeDt * 12));
    if (w.lockFlash > 0) w.lockFlash = Math.max(0, w.lockFlash - safeDt * 2.2);
  }

  const wheelsById = {};
  for (const w of mechanics.wheels) wheelsById[w.id] = w;

  for (const b of mechanics.bridges) {
    const reqs = b.requiredWheels.map((id) => wheelsById[id]).filter(Boolean);
    const allAligned = reqs.length > 0 && reqs.every((w) => w.aligned);
    const met = checkBridgeRequirements(b, wheelsById);
    b.mismatch = allAligned && !met;
    if (met) {
      if (b.progress < 1) {
        b.state = "transitioning";
        b.progress = Math.min(1, b.progress + safeDt * 1.8);
        if (b.progress >= 1) {
          b.state = "active";
          b.activeTimer = b.decaySeconds || 0;
        }
      } else {
        b.state = "active";
        if (b.decaySeconds) {
          b.activeTimer -= safeDt;
          if (b.activeTimer <= 0) {
            b.state = "inactive";
            b.progress = 0;
            for (const w of reqs) w.aligned = false;
          }
        }
      }
    } else {
      b.state = "inactive";
      b.progress = Math.max(0, b.progress - safeDt * 1.8);
    }
  }

  for (const h of mechanics.hazards) {
    h.phase += h.speed * safeDt;
    h.x = h.baseX + Math.sin(h.phase) * h.rangeX;
    h.y = h.baseY + Math.cos(h.phase) * h.rangeY;
    const dx = player.x - h.x;
    const dy = player.y - h.y;
    const hitR = h.radius + (player.radius || 12);
    if (dx * dx + dy * dy <= hitR * hitR) {
      mechanics.hazardHit = true;
    }
  }
}
