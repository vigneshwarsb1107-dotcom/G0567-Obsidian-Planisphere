# Obsidian Planisphere (G0567)

A 2D celestial racing and puzzle game built with HTML5 Canvas, CSS3, and Vanilla JavaScript ES modules. Pilot an astrolabe craft across dark obsidian stone circuits, rotate star-wheels to match opposite polarities, activate dynamic bridges, and reach the finish gate.

## Features

- **5-Level Campaign:**
  1. **First Alignment** — Introduces star-wheel rotation, `+`/`-` polarity matching, and dynamic bridges.
  2. **Polarity Shift** — S-curve circuit with 3 star-wheels and 2 sequential bridges.
  3. **Shattered Quarry** — Narrower angular course (`70px`) with multi-bridge navigation.
  4. **Celestial Rush** — `50s` time limit and 2 moving celestial hazards.
  5. **Final Eclipse** — `65s` time limit, 3 star-wheels, 2 bridges, and 2 moving hazards.
- **Star-Wheel & Polarity Mechanics:** Rotate nearby wheels (`E` / `Q`) to align target indicators and pair opposite polarities (`+` and `-`) to deploy bridges.
- **Procedural Web Audio:** Synthesized sound effects for wheel rotation, alignment, bridge activation, hazard hits, and victory, with mute persistence.
- **Campaign Persistence:** `localStorage` save progress (`obsidian_planisphere_save_v1`) with sequential unlocking and per-level best-time tracking.

## Testing

```bash
jsc -m tests.js
```

## Controls

| Input | Action |
| :--- | :--- |
| `W / A / S / D` or Arrow Keys | Accelerate, Brake/Reverse, Steer |
| `E` / `Q` | Rotate nearby star-wheel clockwise / counter-clockwise |
| `Space` | Pause / Resume |
| `R` | Restart current level |
| `Escape` | Return to Main Menu |

## How to Run Locally

```bash
python3 -m http.server 8200
```

Open `http://localhost:8200` in a modern browser.
