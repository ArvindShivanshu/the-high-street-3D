# THE HIGH STREET — Interactive 3D Architectural Visualization

An interactive Three.js 3D architectural visualization of **THE HIGH STREET**, a 3-storey modern Tier-1 high-street market complex featuring Ground Floor retail boutiques + public W.C., First Floor offices/retail/boardroom + W.C., Third Floor **Pizza Hut** dine-in restaurant (Sheet A-104), rooftop solar PV + MEP yard, and a widened exterior East staircase with durable stone-panel cladding.

---

## Highlights

- **Rendering Pipeline**: Procedural PBR textures (travertine, board-formed concrete, fluted walnut, oak planks, brick, stone-panel stairwell cladding, terrazzo), HDRI/PMREM sky lighting, soft PCF shadows, planar reflections, atmospheric GPU particles, and ACES color grading + bloom post-processing.
- **3-Storey Architectural Detail**:
  - **Ground Floor**: 4 glazed retail boutiques with automatic sliding doors, public W.C. corridor with illuminated pictogram signage, rear service doors, and wall-mounted split-AC condensers.
  - **First Floor (Level 2)**: Retail/salon units, executive boardroom, open lounge, rear washroom, wide cantilevered front balcony (`5.5 ft`), and frameless glass balustrades.
  - **Third Floor (Level 3 — Pizza Hut)**: Built to Sheet `A-104` with exposed red brick walls, neon hat logos, L-shaped red leather booths, 4-top & 2-top tables, host stand, beverage station, copper/brick pizza oven, make-line, exhaust hood, overhead 4-panel digital menu boards, order counter, dough station, stacked pizza boxes, refrigerator, mop/hand sink, and enclosed rear restroom.
  - **Rooftop & MEP**: 20 tilted monocrystalline solar PV panels, mechanical yard, stair bulkhead, recessed warm white soffit LED strips, and proud-mounted `THE HIGH STREET` crown fascia sign.
- **Reflected Ceiling Plans (RCP)**: Ground (`A-101`) and First Floor (`A-102`) 4-way cassette AC units, recessed square LED downlights, linear wall accent strips, W.C. exhaust fans, emergency lights, and promenade soffit downlights.
- **Interactive Walk Mode (Desktop & Mobile)**:
  - Automatic proximity sliding doors, realistic articulated 3D humans, and full multi-storey collision across all 3 floors (including both stair flights and Pizza Hut's dining aisles).
  - **Desktop**: Over-the-shoulder 3rd-person camera with wide `82°` architectural FOV, automatic smooth 1st-person fade indoors, `WASD` movement, `Shift` / double-tap `W` sprint, `Q` / `CapsLock` auto-run, `Space` jump hop, `V` 1st/3rd person toggle, and `ArrowLeft`/`ArrowRight` camera look.
  - **Mobile / Touch**: Left-thumb virtual joystick with auto-sprint on outer ring, multi-touch right-side camera drag, action buttons (Auto-Run, Sprint, Jump, View), streamlined HUD, landscape web app manifest, and portrait rotate prompt.

---

## Live 3D Screenshots

Captured directly from the running interactive Three.js app at `1280×720`:

### Exterior & Elevations

| Hero 3/4 (Blue Hour Dusk) | Front Elevation |
| :---: | :---: |
| ![Live Hero 3/4](screenshots/01-hero-3-4.jpg) | ![Live Front Elevation](screenshots/02-front-elevation.jpg) |

| East Stair Side | West Side |
| :---: | :---: |
| ![Live East Stair Side](screenshots/03-stair-side-east.jpg) | ![Live West Side](screenshots/04-west-side.jpg) |

| Rear Service Court | Rooftop Solar & MEP |
| :---: | :---: |
| ![Live Rear Service Court](screenshots/05-rear-court.jpg) | ![Live Rooftop Solar & MEP](screenshots/06-rooftop-solar-mep.jpg) |

---

### Floor Cutaways, Section & Walk Mode

| Ground Floor Plan | First Floor Plan |
| :---: | :---: |
| ![Live Ground Floor Plan](screenshots/07-ground-floor-plan.jpg) | ![Live First Floor Plan](screenshots/08-first-floor-plan.jpg) |

| Pizza Hut (Floor 3) | Cross Section Cutaway |
| :---: | :---: |
| ![Live Pizza Hut Floor 3](screenshots/09-pizza-hut-l3.jpg) | ![Live Cross Section Cutaway](screenshots/10-section-cutaway.jpg) |

| Interactive Walk Mode |
| :---: |
| ![Live Walk Mode](screenshots/11-walk-mode.jpg) |

---

## Reference Renders & Architectural Blueprints

Unified high-resolution (`2000×1250`) monochrome architectural CAD drawing set generated on crisp white paper with bold black ink linework, hatched structural walls, fine grey grid/tile overlays, door swings, interior underlays, multi-tiered outer dimension strings (`55'-0"`, `20'-0"`, `4'-0"` balcony, `12'-0"` bays, `5'-0"` staircase), right-hand legends, north arrows, graphic scale bars, and full-width bottom title blocks:

| Floor Plans (A-101) | Elevations (A-201) |
| :---: | :---: |
| ![Blueprint Floor Plans A-101](blueprints/a101-floor-plans.jpg) | ![Blueprint Elevations A-201](blueprints/a201-elevations.jpg) |

| Cross Section A–A (A-301) | Pizza Hut RCP & Lighting Layout (A-103) |
| :---: | :---: |
| ![Blueprint Section A-A](blueprints/a301-section-a-a.jpg) | ![Blueprint Pizza Hut RCP A-103](blueprints/a103-pizza-hut-plan.jpg) |

| Pizza Hut Furniture & Kitchen Layout (A-104) | Ground Floor RCP (RCP-101) |
| :---: | :---: |
| ![Blueprint Pizza Hut A-104](blueprints/a104-pizza-hut-layout.jpg) | ![RCP Ground Floor RCP-101](blueprints/a101-rcp-ground.jpg) |

| First Floor RCP (RCP-102) |
| :---: |
| ![RCP First Floor RCP-102](blueprints/a102-rcp-first.jpg) |

---

## Controls

### Orbit & Studio Mode
- **Left Drag**: Orbit camera
- **Right Drag**: Pan
- **Scroll**: Zoom
- **`1`–`9`**: Jump between camera presets
- **`R`**: Reset camera
- **`H`**: Toggle HUD visibility

### Reaching the upper shops

Select **First Floor** (8) or **Pizza Hut** (0), then **Walk this floor** to start on the public balcony. On touch screens, tap the footprints icon. Leaving and resuming Walk keeps your position until you select another floor or reset.

From the street, take the stairs at the right end of the storefronts. Turn left at the landing and follow the gallery back toward the street. Turn right onto the balcony for the four independent entrances. For Pizza Hut, take the next flight from the balcony, then follow the same public route to the signed entrance.

Approach a door or stop in front of it to slide it open. Walking along the middle of the balcony keeps the other doors closed. Background pedestrians do not activate the sensors.

### Walk Mode (Desktop)
- **`W` / `A` / `S` / `D`** or **`ArrowUp` / `ArrowDown`**: Move
- **`ArrowLeft` / `ArrowRight`**: Rotate view
- **Mouse Move** (or click to lock pointer): Look around
- **`Shift`** or **double-tap `W`**: Sprint
- **`Q` / `CapsLock` / `=`**: Toggle Auto-Run
- **`Space`**: Jump hop
- **`V`**: Toggle 1st / 3rd Person view
- **`Esc`** or **`Exit`** button: Exit Walk Mode

### Walk Mode (Mobile)
- **Left Joystick**: 360° movement (push to outer ring to sprint)
- **Right Screen Drag**: Camera look
- **Action Buttons**: Auto-Run, Sprint, Jump, 1st/3rd Person View
- **Top-Right `Exit` Button**: Exit Walk Mode

---

## Project Structure

```text
├── public/
│   └── manifest.webmanifest   # Fullscreen landscape mobile manifest
├── src/
│   ├── main.js                # Renderer, cameras, HUD, lighting moods, Walk Mode
│   ├── style.css              # Glass HUD & responsive mobile touch controls
│   └── scene/
│       ├── building.js        # Structure, facades, stairs, roof, AC condensers
│       ├── pizzahut.js        # Level 3 Pizza Hut dining, kitchen & W.C. (A-104)
│       ├── rcp.js             # Reflected ceiling lighting & HVAC (A-101 / A-102)
│       ├── site.js            # Promenade, road, planters, context blocks
│       ├── walk.js            # Collision, stair elevation, auto-door sensors
│       ├── human.js           # Articulated 3D pedestrian & player characters
│       ├── textures.js        # Procedural PBR canvas textures
│       ├── environment.js     # HDRI / PMREM sky dome & mood presets
│       ├── reflections.js     # Planar reflections
│       ├── particles.js       # Atmospheric GPU particles
│       └── postprocessing.js  # Bloom & ACES color grading composer
├── test/
│   └── walk.test.js           # Automated walkability & door regression tests
└── user/                      # Architectural renders, cutaways & blueprint sheets
```

---

## Getting Started

```bash
# Install dependencies
npm install

# Run local dev server
npm run dev

# Run walkability & collision test suite
npm test

# Build for production
npm run build
```

Built with [Vite](https://vite.dev/), [Three.js](https://threejs.org/), and [Lucide](https://lucide.dev/).
