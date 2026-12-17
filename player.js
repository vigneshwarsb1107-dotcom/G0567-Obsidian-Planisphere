import { TRACK, getClosestTrackPoint, isAtFinishGate } from "./track.js";

export function createPlayer(track = TRACK) {
  const start = track.waypoints[0];
  const next = track.waypoints[1];
  return {
    x: start.x,
    y: start.y,
    angle: Math.atan2(next.y - start.y, next.x - start.x),
    vx: 0,
    vy: 0,
    speed: 0,
    lateralSpeed: 0,
    driftIntensity: 0,
    radius: 12,
    progress: 0,
    finished: false,
  };
}

export function updatePlayer(player, input, dt, track = TRACK, bridges = []) {
  if (!player || player.finished || typeof dt !== "number" || !Number.isFinite(dt) || dt <= 0) {
    return player;
  }

  const safeDt = Math.min(dt, 0.05);
  const MAX_SUBSTEP = 1 / 120;
  const accel = 430;
  const brake = 340;
  const maxSpeed = 295;
  const maxReverse = -110;
  const turnRate = 3.2;
  const forwardDrag = 2.0;
  const lateralGrip = 7.5;

  let remaining = safeDt;
  while (remaining > 0) {
    const step = Math.min(remaining, MAX_SUBSTEP);

    const fx = Math.cos(player.angle);
    const fy = Math.sin(player.angle);
    const rx = -fy;
    const ry = fx;

    let forwardSpeed = player.vx * fx + player.vy * fy;
    let lateralSpeed = player.vx * rx + player.vy * ry;

    if (input.up) {
      forwardSpeed += accel * step;
    } else if (input.down) {
      forwardSpeed -= brake * step;
    } else {
      forwardSpeed *= Math.max(0, 1 - forwardDrag * step);
    }
    forwardSpeed = Math.max(maxReverse, Math.min(maxSpeed, forwardSpeed));

    // Smooth steering scaled by speed
    const steerFactor = Math.min(1, Math.abs(forwardSpeed) / 85 + 0.25);
    const dirSign = forwardSpeed >= -5 ? 1 : -1;
    if (input.left) player.angle -= turnRate * steerFactor * dirSign * step;
    if (input.right) player.angle += turnRate * steerFactor * dirSign * step;

    // Lateral grip decays drift velocity progressively
    lateralSpeed *= Math.max(0, 1 - lateralGrip * step);

    const nfx = Math.cos(player.angle);
    const nfy = Math.sin(player.angle);
    const nrx = -nfy;
    const nry = nfx;

    player.vx = nfx * forwardSpeed + nrx * lateralSpeed;
    player.vy = nfy * forwardSpeed + nry * lateralSpeed;
    player.lateralSpeed = Math.abs(lateralSpeed);

    player.x += player.vx * step;
    player.y += player.vy * step;

    // Inactive bridge collision
    for (const b of bridges) {
      if (b.state === "active") continue;
      const halfW = b.width / 2 + player.radius;
      const halfH = b.height / 2 + player.radius;
      const dx = player.x - b.x;
      const dy = player.y - b.y;
      if (Math.abs(dx) < halfW && Math.abs(dy) < halfH) {
        const overlapX = halfW - Math.abs(dx);
        const overlapY = halfH - Math.abs(dy);
        if (overlapX < overlapY) {
          player.x += dx >= 0 ? overlapX : -overlapX;
          player.vx *= -0.25;
        } else {
          player.y += dy >= 0 ? overlapY : -overlapY;
          player.vy *= -0.25;
        }
      }
    }

    // Track boundary collision with wall-scrape damping
    const closest = getClosestTrackPoint(player.x, player.y, track);
    const maxOffset = track.width / 2 - player.radius;
    if (closest.distance > maxOffset && closest.distance > 0) {
      const nx = (player.x - closest.x) / closest.distance;
      const ny = (player.y - closest.y) / closest.distance;
      player.x = closest.x + nx * maxOffset;
      player.y = closest.y + ny * maxOffset;
      player.vx *= 0.72;
      player.vy *= 0.72;
    }

    player.progress = closest.progress;
    remaining -= step;
  }

  player.speed = player.vx === 0 && player.vy === 0 ? 0 : Math.hypot(player.vx, player.vy);
  player.driftIntensity = player.speed > 20 ? Math.min(1, player.lateralSpeed / 80) : 0;
  if (player.progress > 0.85 && isAtFinishGate(player.x, player.y, track)) {
    player.finished = true;
  }

  return player;
}
