import { LOGICAL_WIDTH, LOGICAL_HEIGHT, TRACK } from "./track.js";

function createStars(count) {
  const stars = [];
  for (let i = 0; i < count; i++) {
    stars.push({
      x: ((i * 197) % LOGICAL_WIDTH),
      y: ((i * 113) % LOGICAL_HEIGHT),
      r: (i % 3 === 0 ? 1.5 : 0.9),
      a: 0.15 + (i % 5) * 0.08,
    });
  }
  return stars;
}

const STARS = createStars(48);
const MOTES = createStars(18);

export function renderScene(ctx, { player, track = TRACK, mechanics = null, elapsed = 0 }) {
  ctx.save();

  // Deep obsidian backdrop
  const bg = ctx.createRadialGradient(
    LOGICAL_WIDTH * 0.5,
    LOGICAL_HEIGHT * 0.5,
    40,
    LOGICAL_WIDTH * 0.5,
    LOGICAL_HEIGHT * 0.5,
    560
  );
  bg.addColorStop(0, "#131726");
  bg.addColorStop(0.65, "#0b0d16");
  bg.addColorStop(1, "#06070c");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

  // Subtle star pattern
  for (const s of STARS) {
    ctx.fillStyle = `rgba(190, 208, 248, ${s.a})`;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Drifting atmospheric motes
  for (let i = 0; i < MOTES.length; i++) {
    const m = MOTES[i];
    const mx = (m.x + elapsed * (8 + (i % 4) * 3)) % LOGICAL_WIDTH;
    const my = (m.y + Math.sin(elapsed * 0.7 + i) * 6 + LOGICAL_HEIGHT) % LOGICAL_HEIGHT;
    ctx.fillStyle = "rgba(180, 204, 245, 0.14)";
    ctx.beginPath();
    ctx.arc(mx, my, m.r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Celestial landmarks
  for (const lm of track.landmarks) {
    ctx.save();
    ctx.strokeStyle = "rgba(130, 152, 204, 0.18)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(lm.x, lm.y, lm.r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(lm.x, lm.y, lm.r * 0.55, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = "rgba(156, 180, 232, 0.28)";
    ctx.font = "600 9px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(lm.label, lm.x, lm.y + 3);
    ctx.restore();
  }

  // Track outer metallic border
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.strokeStyle = "rgba(148, 168, 212, 0.35)";
  ctx.lineWidth = track.width + 8;
  ctx.beginPath();
  track.waypoints.forEach((pt, idx) => {
    if (idx === 0) ctx.moveTo(pt.x, pt.y);
    else ctx.lineTo(pt.x, pt.y);
  });
  ctx.stroke();

  // Obsidian stone roadbed
  ctx.strokeStyle = "#161a28";
  ctx.lineWidth = track.width;
  ctx.stroke();

  // Subtle etched centerline
  ctx.strokeStyle = track.accentColor ? `${track.accentColor}33` : "rgba(148, 168, 212, 0.18)";
  ctx.lineWidth = 2;
  ctx.setLineDash([12, 14]);
  ctx.stroke();
  ctx.setLineDash([]);

  // Start gate marker
  const start = track.waypoints[0];
  ctx.strokeStyle = "rgba(148, 168, 212, 0.45)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(start.x, start.y, track.width * 0.34, 0, Math.PI * 2);
  ctx.stroke();

  // Polarity conduits linking star-wheels to bridges
  if (mechanics && mechanics.bridges && mechanics.wheels) {
    const wheelsById = {};
    for (const w of mechanics.wheels) wheelsById[w.id] = w;
    for (const b of mechanics.bridges) {
      for (const wid of b.requiredWheels || []) {
        const w = wheelsById[wid];
        if (!w) continue;
        ctx.save();
        ctx.strokeStyle =
          b.state === "active"
            ? "rgba(168, 230, 207, 0.35)"
            : b.mismatch
              ? "rgba(235, 110, 110, 0.45)"
              : w.aligned
                ? "rgba(156, 180, 232, 0.35)"
                : "rgba(148, 168, 212, 0.12)";
        ctx.lineWidth = 1.5;
        ctx.setLineDash([6, 8]);
        ctx.beginPath();
        ctx.moveTo(w.x, w.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  // Finish gate
  const finish = track.waypoints[track.waypoints.length - 1];
  const pulse = 0.75 + Math.sin(elapsed * 3) * 0.25;
  ctx.strokeStyle = `rgba(176, 206, 255, ${0.65 * pulse})`;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(finish.x, finish.y, track.width * 0.42, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = "rgba(176, 206, 255, 0.75)";
  ctx.font = "700 10px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("FINISH", finish.x, finish.y + 3);

  // Dynamic bridges
  if (mechanics && mechanics.bridges) {
    for (const b of mechanics.bridges) {
      ctx.save();
      const bx = b.x - b.width / 2;
      const by = b.y - b.height / 2;
      if (b.state === "active") {
        ctx.fillStyle = "rgba(130, 170, 235, 0.28)";
        ctx.strokeStyle = "#9cb4e8";
        ctx.lineWidth = 2;
        ctx.fillRect(bx, by, b.width, b.height);
        ctx.strokeRect(bx, by, b.width, b.height);
        ctx.strokeStyle = "rgba(200, 224, 255, 0.25)";
        ctx.beginPath();
        ctx.moveTo(bx, b.y);
        ctx.lineTo(bx + b.width, b.y);
        ctx.stroke();
      } else {
        ctx.fillStyle = "rgba(6, 7, 12, 0.92)";
        ctx.strokeStyle = b.state === "transitioning" ? "#9cb4e8" : "rgba(210, 120, 120, 0.55)";
        ctx.lineWidth = 2;
        ctx.fillRect(bx, by, b.width, b.height);
        ctx.strokeRect(bx, by, b.width, b.height);
        if (b.progress > 0) {
          ctx.fillStyle = "rgba(156, 180, 232, 0.35)";
          ctx.fillRect(bx, by, b.width * b.progress, b.height);
        }
        ctx.fillStyle = "rgba(220, 160, 160, 0.8)";
        ctx.font = "700 9px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(b.state === "transitioning" ? "ACTIVATING" : "LOCKED", b.x, b.y + 3);
      }
      ctx.restore();
    }
  }

  // Star-wheels & polarity nodes
  if (mechanics && mechanics.wheels) {
    for (const w of mechanics.wheels) {
      const isNearby = mechanics.nearbyWheelId === w.id && !w.aligned;
      ctx.save();
      ctx.translate(w.x, w.y);

      // Proximity ring & lock flash
      if (w.lockFlash > 0) {
        ctx.strokeStyle = `rgba(168, 230, 207, ${w.lockFlash * 0.7})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, w.radius + 10, 0, Math.PI * 2);
        ctx.stroke();
      }
      if (isNearby) {
        ctx.strokeStyle = "rgba(176, 206, 255, 0.45)";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(0, 0, w.radius + 8, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Stationary target notch
      ctx.strokeStyle = w.aligned ? "#a8e6cf" : "#9cb4e8";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(Math.cos(w.targetAngle) * (w.radius - 4), Math.sin(w.targetAngle) * (w.radius - 4));
      ctx.lineTo(Math.cos(w.targetAngle) * (w.radius + 6), Math.sin(w.targetAngle) * (w.radius + 6));
      ctx.stroke();

      // Rotating wheel spokes
      ctx.save();
      ctx.rotate(w.displayAngle);
      ctx.strokeStyle = w.aligned ? "#a8e6cf" : "#8ea6db";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, w.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(w.radius, 0);
      ctx.stroke();
      ctx.restore();

      // Polarity symbol (+ / -)
      ctx.fillStyle = w.polarity === "+" ? "#f3c677" : "#88c0f0";
      ctx.font = "700 13px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(w.polarity, 0, 1);

      if (isNearby) {
        ctx.fillStyle = "#e2e6f0";
        ctx.font = "600 10px system-ui, sans-serif";
        ctx.fillText("[E / Q] ROTATE", 0, -w.radius - 14);
      }

      ctx.restore();
    }
  }

  // Moving celestial hazards
  if (mechanics && mechanics.hazards) {
    for (const h of mechanics.hazards) {
      ctx.save();
      if (h.rangeX > 0 || h.rangeY > 0) {
        ctx.strokeStyle = "rgba(220, 96, 96, 0.2)";
        ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 6]);
        ctx.beginPath();
        ctx.moveTo(h.baseX - h.rangeX, h.baseY - h.rangeY);
        ctx.lineTo(h.baseX + h.rangeX, h.baseY + h.rangeY);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      const warnPulse = 0.6 + Math.sin(elapsed * 6) * 0.3;
      ctx.strokeStyle = `rgba(245, 140, 140, ${0.45 * warnPulse})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(h.x, h.y, h.radius + 5, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = "rgba(220, 96, 96, 0.85)";
      ctx.strokeStyle = "#f5b0b0";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(h.x, h.y, h.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  // Player astrolabe craft
  if (player) {
    ctx.save();
    ctx.translate(player.x, player.y);
    ctx.rotate(player.angle);

    // Thruster flame scaled by speed
    if (player.speed > 25) {
      const flameLen = 6 + Math.min(14, player.speed * 0.05);
      ctx.fillStyle = "rgba(156, 196, 255, 0.65)";
      ctx.beginPath();
      ctx.moveTo(-8, -4);
      ctx.lineTo(-8 - flameLen, 0);
      ctx.lineTo(-8, 4);
      ctx.closePath();
      ctx.fill();
    }

    ctx.fillStyle = "#c8d6f5";
    ctx.strokeStyle = "#6d88c4";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(14, 0);
    ctx.lineTo(-10, -9);
    ctx.lineTo(-6, 0);
    ctx.lineTo(-10, 9);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#9cb4e8";
    ctx.beginPath();
    ctx.arc(0, 0, 3.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  ctx.restore();
}
