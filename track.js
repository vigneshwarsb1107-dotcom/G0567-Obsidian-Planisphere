export const LOGICAL_WIDTH = 960;
export const LOGICAL_HEIGHT = 540;

export const LEVELS = [
  {
    id: 1,
    name: "First Alignment",
    accentColor: "#9cb4e8",
    width: 78,
    timeLimit: null,
    waypoints: [
      { x: 130, y: 420 },
      { x: 130, y: 150 },
      { x: 340, y: 110 },
      { x: 480, y: 230 },
      { x: 640, y: 120 },
      { x: 830, y: 160 },
      { x: 830, y: 410 },
      { x: 600, y: 430 },
      { x: 430, y: 370 },
    ],
    landmarks: [
      { x: 235, y: 285, r: 34, label: "SOLSTICE" },
      { x: 650, y: 285, r: 38, label: "ZENITH" },
    ],
    starWheels: [
      { id: "w1", x: 340, y: 110, radius: 26, interactRadius: 80, initialAngle: Math.PI / 2, targetAngle: 0, polarity: "+" },
      { id: "w2", x: 640, y: 120, radius: 26, interactRadius: 80, initialAngle: Math.PI, targetAngle: 0, polarity: "-" },
    ],
    bridges: [
      { id: "b1", x: 830, y: 285, width: 82, height: 82, requiredWheels: ["w1", "w2"], requireOppositePolarity: true },
    ],
    hazards: [],
  },
  {
    id: 2,
    name: "Polarity Shift",
    accentColor: "#7ec8c8",
    width: 74,
    timeLimit: null,
    waypoints: [
      { x: 110, y: 430 },
      { x: 110, y: 240 },
      { x: 280, y: 120 },
      { x: 480, y: 120 },
      { x: 480, y: 300 },
      { x: 680, y: 420 },
      { x: 840, y: 320 },
      { x: 840, y: 130 },
    ],
    landmarks: [
      { x: 295, y: 310, r: 32, label: "EQUINOX" },
    ],
    starWheels: [
      { id: "w1", x: 280, y: 120, radius: 24, interactRadius: 78, initialAngle: Math.PI / 2, targetAngle: 0, polarity: "+" },
      { id: "w2", x: 480, y: 120, radius: 24, interactRadius: 78, initialAngle: Math.PI, targetAngle: 0, polarity: "-" },
      { id: "w3", x: 680, y: 420, radius: 24, interactRadius: 78, initialAngle: -Math.PI / 2, targetAngle: 0, polarity: "+" },
    ],
    bridges: [
      { id: "b1", x: 480, y: 220, width: 78, height: 78, requiredWheels: ["w1", "w2"], requireOppositePolarity: true },
      { id: "b2", x: 840, y: 225, width: 78, height: 78, requiredWheels: ["w2", "w3"], requireOppositePolarity: true },
    ],
    hazards: [],
  },
  {
    id: 3,
    name: "Shattered Quarry",
    accentColor: "#d4a359",
    width: 70,
    timeLimit: null,
    waypoints: [
      { x: 120, y: 120 },
      { x: 340, y: 120 },
      { x: 340, y: 320 },
      { x: 140, y: 420 },
      { x: 480, y: 440 },
      { x: 620, y: 260 },
      { x: 830, y: 260 },
      { x: 830, y: 430 },
    ],
    landmarks: [
      { x: 520, y: 145, r: 36, label: "QUARRY" },
    ],
    starWheels: [
      { id: "w1", x: 340, y: 120, radius: 24, interactRadius: 78, initialAngle: Math.PI, targetAngle: 0, polarity: "+" },
      { id: "w2", x: 140, y: 420, radius: 24, interactRadius: 78, initialAngle: Math.PI / 2, targetAngle: 0, polarity: "-" },
      { id: "w3", x: 620, y: 260, radius: 24, interactRadius: 78, initialAngle: -Math.PI / 2, targetAngle: 0, polarity: "+" },
    ],
    bridges: [
      { id: "b1", x: 310, y: 430, width: 74, height: 74, requiredWheels: ["w1", "w2"], requireOppositePolarity: true },
      { id: "b2", x: 725, y: 260, width: 74, height: 74, requiredWheels: ["w2", "w3"], requireOppositePolarity: true },
    ],
    hazards: [],
  },
  {
    id: 4,
    name: "Celestial Rush",
    accentColor: "#e07a5f",
    width: 70,
    timeLimit: 55,
    waypoints: [
      { x: 110, y: 420 },
      { x: 110, y: 130 },
      { x: 450, y: 130 },
      { x: 450, y: 410 },
      { x: 830, y: 410 },
      { x: 830, y: 130 },
    ],
    landmarks: [
      { x: 280, y: 270, r: 34, label: "ORBIT" },
      { x: 640, y: 270, r: 34, label: "APOGEE" },
    ],
    starWheels: [
      { id: "w1", x: 110, y: 130, radius: 24, interactRadius: 78, initialAngle: Math.PI / 2, targetAngle: 0, polarity: "+" },
      { id: "w2", x: 450, y: 130, radius: 24, interactRadius: 78, initialAngle: Math.PI, targetAngle: 0, polarity: "-" },
    ],
    bridges: [
      { id: "b1", x: 640, y: 410, width: 76, height: 76, requiredWheels: ["w1", "w2"], requireOppositePolarity: true },
    ],
    hazards: [
      { id: "h1", x: 280, y: 130, rangeX: 0, rangeY: 42, speed: 2.2, radius: 13 },
      { id: "h2", x: 830, y: 270, rangeX: 40, rangeY: 0, speed: 2.4, radius: 13 },
    ],
  },
  {
    id: 5,
    name: "Final Eclipse",
    accentColor: "#b88ce8",
    width: 68,
    timeLimit: 65,
    waypoints: [
      { x: 110, y: 430 },
      { x: 110, y: 120 },
      { x: 350, y: 120 },
      { x: 480, y: 270 },
      { x: 620, y: 120 },
      { x: 840, y: 120 },
      { x: 840, y: 420 },
      { x: 520, y: 420 },
    ],
    landmarks: [
      { x: 230, y: 280, r: 32, label: "UMBRA" },
      { x: 700, y: 280, r: 34, label: "ECLIPSE" },
    ],
    starWheels: [
      { id: "w1", x: 110, y: 120, radius: 24, interactRadius: 78, initialAngle: Math.PI / 2, targetAngle: 0, polarity: "+" },
      { id: "w2", x: 480, y: 270, radius: 24, interactRadius: 78, initialAngle: Math.PI, targetAngle: 0, polarity: "-" },
      { id: "w3", x: 840, y: 120, radius: 24, interactRadius: 78, initialAngle: -Math.PI / 2, targetAngle: 0, polarity: "+" },
    ],
    bridges: [
      { id: "b1", x: 620, y: 120, width: 74, height: 74, requiredWheels: ["w1", "w2"], requireOppositePolarity: true },
      { id: "b2", x: 680, y: 420, width: 74, height: 74, requiredWheels: ["w2", "w3"], requireOppositePolarity: true },
    ],
    hazards: [
      { id: "h1", x: 350, y: 120, rangeX: 0, rangeY: 38, speed: 2.3, radius: 13 },
      { id: "h2", x: 840, y: 270, rangeX: 38, rangeY: 0, speed: 2.5, radius: 13 },
    ],
  },
];

export const TRACK = LEVELS[0];

function distSq(ax, ay, bx, by) {
  const dx = ax - bx;
  const dy = ay - by;
  return dx * dx + dy * dy;
}

export function getClosestTrackPoint(px, py, track = TRACK) {
  const pts = track.waypoints;
  let bestDistSq = Infinity;
  let bestX = pts[0].x;
  let bestY = pts[0].y;
  let bestSeg = 0;
  let bestT = 0;

  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i];
    const b = pts[i + 1];
    const abx = b.x - a.x;
    const aby = b.y - a.y;
    const lenSq = abx * abx + aby * aby;
    let t = 0;
    if (lenSq > 0) {
      t = ((px - a.x) * abx + (py - a.y) * aby) / lenSq;
      t = Math.max(0, Math.min(1, t));
    }
    const cx = a.x + abx * t;
    const cy = a.y + aby * t;
    const d2 = distSq(px, py, cx, cy);
    if (d2 < bestDistSq) {
      bestDistSq = d2;
      bestX = cx;
      bestY = cy;
      bestSeg = i;
      bestT = t;
    }
  }

  const progress = Math.max(0, Math.min(1, (bestSeg + bestT) / (pts.length - 1)));
  return {
    x: bestX,
    y: bestY,
    distance: Math.sqrt(bestDistSq),
    segmentIndex: bestSeg,
    progress,
  };
}

export function isAtFinishGate(px, py, track = TRACK) {
  const end = track.waypoints[track.waypoints.length - 1];
  return distSq(px, py, end.x, end.y) <= (track.width * 0.55) ** 2;
}
