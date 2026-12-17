import { LEVELS, getClosestTrackPoint, isAtFinishGate } from "./track.js";
import { createPlayer, updatePlayer } from "./player.js";
import {
  normalizeRad,
  shortestAngleDiffRad,
  createMechanicsState,
  findNearbyWheel,
  rotateNearbyWheel,
  checkBridgeRequirements,
  updateMechanics,
} from "./mechanics.js";

let passed = 0;
let failed = 0;

function assert(cond, msg) {
  if (cond) {
    passed++;
  } else {
    failed++;
    print(`FAIL: ${msg}`);
  }
}

function approx(a, b, eps = 1e-6) {
  return Math.abs(a - b) <= eps;
}

// 1. Track & Levels
assert(LEVELS.length === 5, "Campaign has exactly 5 levels");
const l1 = LEVELS[0];
const startPt = getClosestTrackPoint(l1.waypoints[0].x, l1.waypoints[0].y, l1);
assert(approx(startPt.distance, 0) && approx(startPt.progress, 0), "Start waypoint projects to distance 0, progress 0");
const endWp = l1.waypoints[l1.waypoints.length - 1];
assert(isAtFinishGate(endWp.x, endWp.y, l1), "Finish gate detects player at final waypoint");
assert(!isAtFinishGate(l1.waypoints[0].x, l1.waypoints[0].y, l1), "Start position is not at finish gate");

// 2. Player Movement & Track Boundaries
const p = createPlayer(l1);
assert(p.speed === 0 && p.progress === 0 && !p.finished, "Player initializes at rest");
for (let i = 0; i < 20; i++) {
  updatePlayer(p, { up: true, down: false, left: false, right: false }, 1 / 60, l1, []);
}
assert(p.speed > 0 && p.y < l1.waypoints[0].y, "Player accelerates forward along track");

// Boundary clamping
const pBound = createPlayer(l1);
pBound.x = -500;
updatePlayer(pBound, { up: false, down: false, left: false, right: false }, 1 / 60, l1, []);
const closestAfter = getClosestTrackPoint(pBound.x, pBound.y, l1);
assert(closestAfter.distance <= l1.width / 2 - pBound.radius + 1e-4, "Track boundary clamps out-of-bounds player");

// 3. Star-Wheel Rotation & Alignment
const mech = createMechanicsState(l1);
assert(mech.wheels.length === 2 && mech.bridges.length === 1, "Level 1 mechanics initialize");
assert(findNearbyWheel(mech, 0, 0) === null, "No nearby wheel far from track");

const w1 = mech.wheels[0];
assert(rotateNearbyWheel(mech, w1.x, w1.y, -1), "CCW rotation succeeds near w1");
assert(rotateNearbyWheel(mech, w1.x, w1.y, -1), "Second CCW rotation aligns w1 to target 0");
assert(w1.aligned === true, "w1 locks when aligned within tolerance");
assert(!rotateNearbyWheel(mech, w1.x, w1.y, 1), "Aligned wheel ignores further rotation");

// 4. Polarity Matching & Bridge Activation
const w2 = mech.wheels[1];
const wheelsById = { w1, w2 };
assert(!checkBridgeRequirements(mech.bridges[0], wheelsById), "Bridge inactive when only w1 is aligned");

// Align w2 (from PI to 0 takes 4 steps of PI/4)
for (let i = 0; i < 4; i++) rotateNearbyWheel(mech, w2.x, w2.y, 1);
assert(w2.aligned === true, "w2 aligns to target");
assert(checkBridgeRequirements(mech.bridges[0], wheelsById), "Opposite polarity (+ and -) activates bridge");

// Same polarity rejection
w2.polarity = "+";
assert(!checkBridgeRequirements(mech.bridges[0], wheelsById), "Same polarity (+ and +) does not activate bridge");
w2.polarity = "-";

// Bridge transition & inactive collision
const b1 = mech.bridges[0];
assert(b1.state === "inactive", "Bridge starts inactive");
for (let i = 0; i < 40; i++) updateMechanics(mech, p, 1 / 60);
assert(b1.state === "active" && approx(b1.progress, 1), "Bridge transitions to active when requirements met");

// 5. Lateral grip, substepping & timed bridge decay
const p30 = createPlayer(l1);
const p60 = createPlayer(l1);
for (let i = 0; i < 15; i++) updatePlayer(p30, { up: true, down: false, left: false, right: true }, 1 / 30, l1, []);
for (let i = 0; i < 30; i++) updatePlayer(p60, { up: true, down: false, left: false, right: true }, 1 / 60, l1, []);
assert(approx(p30.x, p60.x, 1.5) && approx(p30.y, p60.y, 1.5), "Substepping keeps 30fps and 60fps trajectories consistent");
assert(p60.driftIntensity >= 0 && p60.driftIntensity <= 1, "driftIntensity stays normalized in [0, 1]");

// Timed bridge decay
const decayTrack = {
  ...l1,
  bridges: [{ id: "bd", x: 830, y: 285, width: 82, height: 82, requiredWheels: ["w1", "w2"], decaySeconds: 0.2 }],
};
const decayMech = createMechanicsState(decayTrack);
decayMech.wheels[0].aligned = true;
decayMech.wheels[1].aligned = true;
for (let i = 0; i < 50; i++) updateMechanics(decayMech, p, 1 / 60);
assert(decayMech.bridges[0].state === "inactive", "Timed bridge decays back to inactive after decaySeconds");

// 6. All 5 levels validate & initialize cleanly
for (let i = 0; i < LEVELS.length; i++) {
  const lvl = LEVELS[i];
  const lp = createPlayer(lvl);
  const lm = createMechanicsState(lvl);
  assert(lp.x === lvl.waypoints[0].x && lm.wheels.length >= 2 && lm.bridges.length >= 1, `Level ${lvl.id} (${lvl.name}) initializes cleanly`);
  const fwp = lvl.waypoints[lvl.waypoints.length - 1];
  assert(isAtFinishGate(fwp.x, fwp.y, lvl), `Level ${lvl.id} finish gate reachable at final waypoint`);
}

// 7. Hazard movement & collision detection
const l4 = LEVELS[3];
const hMech = createMechanicsState(l4);
const hPlayer = createPlayer(l4);
const h0x = hMech.hazards[0].x;
const h0y = hMech.hazards[0].y;
updateMechanics(hMech, hPlayer, 0.05);
assert(hMech.hazards[0].x !== h0x || hMech.hazards[0].y !== h0y, "Hazard moves deterministically");
hPlayer.x = hMech.hazards[0].x;
hPlayer.y = hMech.hazards[0].y;
updateMechanics(hMech, hPlayer, 0.016);
assert(hMech.hazardHit === true, "Hazard collision sets hazardHit flag");

// 8. Waypoint & coordinate integrity across all 5 levels
for (const lvl of LEVELS) {
  assert(lvl.waypoints.length >= 4, `Level ${lvl.id} has >= 4 waypoints`);
  assert(lvl.waypoints.every((wp) => Number.isFinite(wp.x) && Number.isFinite(wp.y)), `Level ${lvl.id} waypoints are finite`);
}

// 9. Wall-scrape damping
const pWall = createPlayer(l1);
pWall.vx = 200;
pWall.x = -500;
updatePlayer(pWall, { up: false, down: false, left: false, right: false }, 1 / 60, l1, []);
assert(pWall.speed < 200, "Wall-scrape damping reduces speed on boundary impact");

// 10. Reverse steering & braking
const pRev = createPlayer(l1);
for (let i = 0; i < 15; i++) updatePlayer(pRev, { up: false, down: true, left: true, right: false }, 1 / 60, l1, []);
assert(pRev.speed > 0 && pRev.angle !== createPlayer(l1).angle, "Braking/reverse and steering update craft state");

// 11. Polarity mismatch flag
const misMech = createMechanicsState(l1);
misMech.wheels[0].aligned = true;
misMech.wheels[1].aligned = true;
misMech.wheels[1].polarity = "+";
updateMechanics(misMech, p, 1 / 60);
assert(misMech.bridges[0].mismatch === true, "Same-polarity aligned wheels set bridge mismatch flag");

// 12. Inactive bridge blocks player traversal
const pBridge = createPlayer(l1);
const bTarget = l1.bridges[0];
pBridge.x = bTarget.x;
pBridge.y = bTarget.y;
updatePlayer(pBridge, { up: true, down: false, left: false, right: false }, 1 / 60, l1, [{ ...bTarget, state: "inactive" }]);
assert(pBridge.x !== bTarget.x || pBridge.y !== bTarget.y, "Inactive bridge pushes player out of gap");

// 13. Active bridge allows traversal
const pActiveB = createPlayer(l1);
pActiveB.x = bTarget.x;
pActiveB.y = bTarget.y;
updatePlayer(pActiveB, { up: false, down: false, left: false, right: false }, 1 / 60, l1, [{ ...bTarget, state: "active" }]);
assert(approx(pActiveB.x, bTarget.x, 1) && approx(pActiveB.y, bTarget.y, 1), "Active bridge allows player traversal");

// 14. Validate starWheel & bridge references across all 5 levels
for (const lvl of LEVELS) {
  const wheelIds = new Set(lvl.starWheels.map((w) => w.id));
  for (const b of lvl.bridges) {
    assert(b.requiredWheels.every((id) => wheelIds.has(id)), `Level ${lvl.id} bridge ${b.id} references valid wheels`);
  }
}

print(`G0567 Tests: ${passed} passed, ${failed} failed`);
if (failed > 0) {
  throw new Error(`${failed} test(s) failed`);
}
