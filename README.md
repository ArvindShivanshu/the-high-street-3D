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

## Screenshots & Reference Gallery

### Hero & Exterior Elevations

| Front Hero 3/4 (Dusk) | 3-Storey Pizza Hut Hero |
| :---: | :---: |
| ![Front Hero 3/4 Dusk](user/01-front-hero-3-4-dusk.jpg) | ![3-Storey Pizza Hut Hero](user/13-3storey-pizza-hut-hero.jpg) |

| Front Elevation (Dusk) | Rear Service Elevation |
| :---: | :---: |
| ![Front Elevation Dusk](user/04-front-elevation-dusk.jpg) | ![Rear Service Elevation](user/07-rear-service-elevation.jpg) |

| East Side Staircase | West Side Elevation |
| :---: | :---: |
| ![East Side Staircase](user/05-east-side-staircase.jpg) | ![West Side Elevation](user/06-west-side-elevation.jpg) |

---

### Floor Cutaways & Interiors

| Ground Floor Cutaway | First Floor Cutaway |
| :---: | :---: |
| ![Ground Floor Cutaway](user/02-ground-floor-cutaway.jpg) | ![First Floor Cutaway](user/03-first-floor-cutaway.jpg) |

| Pizza Hut Floor Cutaway (L3) | Pizza Hut Interior |
| :---: | :---: |
| ![Pizza Hut Floor Cutaway](user/14-pizza-hut-floor-cutaway.jpg) | ![Pizza Hut Interior](user/17-pizza-hut-interior.jpg) |

| Rooftop Solar & MEP | Cross Section Render |
| :---: | :---: |
| ![Rooftop Solar & MEP](user/08-rooftop-solar-mep.jpg) | ![Cross Section Render](user/09-cross-section-render.jpg) |

| 3-Storey Staircase Section |
| :---: |
| ![3-Storey Staircase Section](user/15-3storey-staircase-section.jpg) |

---

### Architectural Blueprints & RCP Sheets

| Floor Plans (A-101) | Elevations (A-201) |
| :---: | :---: |
| ![Blueprint Floor Plans A-101](user/11-blueprint-floor-plans-a101.jpg) | ![Blueprint Elevations A-201](user/12-blueprint-elevations-a201.jpg) |

| Section A–A | Pizza Hut Plan (A-103) |
| :---: | :---: |
| ![Blueprint Section A-A](user/10-blueprint-section-a-a.jpg) | ![Blueprint Pizza Hut A-103](user/16-blueprint-pizza-hut-a103.jpg) |

| Pizza Hut Furniture Layout (A-104) | Ground Floor RCP (A-101) |
| :---: | :---: |
| ![Blueprint Pizza Hut A-104](user/20-blueprint-pizza-hut-a104.jpg) | ![RCP Ground Floor A-101](user/18-rcp-ground-floor-a101.jpg) |

| First Floor RCP (A-102) |
| :---: |
| ![RCP First Floor A-102](user/19-rcp-first-floor-a102.jpg) |

---

## Controls

### Orbit & Studio Mode
- **Left Drag**: Orbit camera
- **Right Drag**: Pan
- **Scroll**: Zoom
- **`1`–`9`**: Jump between camera presets
- **`R`**: Reset camera
- **`H`**: Toggle HUD visibility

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
