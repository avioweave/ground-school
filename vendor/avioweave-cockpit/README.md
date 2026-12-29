# AvioWeave Cockpit

![AvioWeave Cockpit: from browser to cockpit](docs/social-preview-640.jpg)

AvioWeave Cockpit. Part of the AvioWeave family of browser-based flight simulator peripherals. AvioWeave is a
collection of open-source libraries that connects physical flight simulator hardware to web browsers, enabling
cross-platform cockpit integration without manufacturer-specific desktop software.

This member is the on-screen part of the cockpit: a **dashboard of flight instruments** drawn in a web page. You
choose how big it is and which instruments go where (a classic trainer's six pack, a modern glass panel, one big
gauge, a long row for a wide screen...) in a small JSON config, then feed it plain numbers (airspeed, altitude,
heading...) and the needles move. Many instruments have **knobs and buttons that work like the real ones**. Plain
JavaScript modules, no dependencies, no build step, and every gauge can be imported on its own.

**Live demo:** https://lewismoten.github.io/avioweave-cockpit/ (any current browser; nothing to install)

> Status: 0.4.0. 29 gauges (round instruments, radios, engine and electrical gauges, switches, an autopilot panel,
> a glass flight display and a moving map), seven ready-made layouts, a demo with a pretend flight and a 3D
> airplane, and modular 3D cockpit controls for three.js scenes: a control wheel (yoke), throttle / propeller /
> mixture / carburetor heat plungers, a flap switch or floor lever, an elevator trim wheel and rudder pedals with
> toe brakes. Tested with unit tests and a headless browser test (see Tests). It draws pictures of instruments for
> games and simulators; it is **not** for real navigation.

| Classic trainer | Glass trainer |
| --- | --- |
| ![The classic trainer panel during a climbing turn](docs/cockpit-classic-trainer.png) | ![The glass trainer panel: flight display, moving map with engine strip, standby instruments, autopilot](docs/cockpit-glass-trainer.png) |

## About the name

Avio represents aviation, while Weave represents both the World Wide Web and the interconnection of individual
cockpit components into a unified experience.

## Try the demo

Open the [live demo](https://lewismoten.github.io/avioweave-cockpit/), or run it yourself: open `index.html`
through any web server (static files, relative paths):

```sh
python3 -m http.server 8000     # then open http://localhost:8000/
```

![The demo page: the classic trainer panel, the 3D airplane flying the same pretend flight, and the explanation card](docs/demo.png)

![The demo with the glass trainer on final approach: the runway ahead in the 3D view](docs/demo-glass.png)

A pretend airplane does a full flight over and over: everything off, master switch and beacon on, key to START,
radios on, lights and pitot heat, takeoff from a made-up airport heading north, a climb to 3,000 feet along a small
made-up flight plan, cruise, descent, a turn onto final and a glide path down to the runway, landing, taxi back and
shutdown. (It runs 4x faster than real time; the Speed box changes that.) The 3D view beside the panel shows the
AvioWeave Hangar's low-wing trainer flying that same flight, so you can watch the gauges answer what the airplane
does. On the page you can:

- **Pick a layout**: Classic trainer, Glass trainer, Six pack, Trainer, Compact, Single gauge, Wide panel.
- **Turn knobs and press buttons** on the gauges: click the left half of a knob to turn it down, the right half to
  turn it up, or use the mouse wheel; hold Shift for big steps. Flip switches, turn the key, press the autopilot
  keys. The pretend flight follows (the autopilot really flies the heading bug in HDG mode).
- **Line up the heading indicator**: its gyro starts wherever it happens to be and drifts (faster than a real one,
  so you can see it). Read the magnetic compass and turn the heading indicator's lower-left knob until they agree.
  A hint beside the 3D view tells you when they are apart.
- **Set rudder trim**: in the climb the ball slides right (the left-turning tendency, below). Move the Rudder trim
  slider (or the trim gauge's knob) to the right until the ball centers.
- **Take the elevator trim**: the pretend pilot trims the elevator for each phase of flight ("trim: autopilot"
  beside the rudder trim slider). Turn the trim gauge's elevator knob and the trim is yours ("trim: you"): nobody
  moves it again until you pick another preset or change the layout (swapping two gauges or resizing keeps it).
  The **gear handle** (add the Landing gear gauge) works the same way ("gear: you"): the pretend pilot raises the
  gear once in the climb and lowers it once on approach, and never touches a handle you moved. On the ground a squat
  switch keeps the wheels down. The 3D Needle has retractable gear and follows the same gear state.
- **Click a gauge** to read what it shows, why a pilot cares and how to read it, with its live numbers.
- **Drag a gauge onto another** to swap them (mouse, pen or finger); change *Columns* and *Rows*; *Add gauge* /
  *Remove selected*; **Size and JSON** sets an exact size or edits the config (a mistake shows a plain message and
  keeps the old dashboard).
- **3D**: switch it off, or pick another camera (chase, high, wingtip). It loads only when shown.
- **Cockpit controls (3D)** (the button beside the title): a small modular console: the 3D yoke, the engine
  knobs, the flap switch (or a floor lever), the trim wheel on a pedestal and the rudder pedals, mounted on a panel
  section. Move each with its slider, the keyboard or a gamepad, or press its **Animate**. The small view shows the
  Needle's elevator, ailerons, rudder, flaps, trim tab and propeller following them, and one line per part says
  what it does. See [3D control wheel (yoke)](#3d-control-wheel-yoke) and
  [3D cockpit parts](#3d-cockpit-parts-plungers-flaps-trim-pedals).

Add `?preset=glass-trainer` (or any preset name) to the address to start with another layout, `?flat=1` for no 3D,
`?view=controls` (or `#controls`; the 0.3.0 `?view=yoke` / `#yoke` still work) to open the 3D controls.

## Install

The package name is **`@lewismoten/avioweave-cockpit`**. It is plain ES modules with no build step, so you can
also copy the `src/` folder into your project, or install straight from GitHub (it is not on the npm registry):

```sh
npm install github:lewismoten/avioweave-cockpit#v0.3.0
```

```js
import { mount, PRESETS } from '@lewismoten/avioweave-cockpit';
```

## Put a dashboard on your page

```html
<div id="panel"></div>
<script type="module">
  import { mount, PRESETS } from './src/index.js';

  const cockpit = mount(document.getElementById('panel'), PRESETS['classic-trainer']);

  // Whenever your simulator has new numbers. Send only what changed; call it as often as you like,
  // it draws at most once per animation frame.
  cockpit.update({ airspeed: 95, pitch: 3, bank: -10, altitude: 3500, heading: 270, verticalSpeed: 500 });

  // Someone turned a knob or flipped a switch: copy the change into your simulator.
  cockpit.on('control', (e) => mySim.apply(e.changes));    // e.g. { baro: 30.01 }
</script>
```

`mount()` puts one `<canvas>` per gauge inside your element. Other useful calls: `cockpit.setConfig(otherConfig)`
switches layouts, `cockpit.resize()` lays out again (it also happens by itself when your element's width changes),
and `cockpit.destroy()` removes it.

## Import only what you use (tree shaking)

Each gauge is its own module, and the core does not import any of them. `package.json` has an `exports` entry per
gauge and `"sideEffects": false`, so a bundler keeps only what you import:

```js
import { mount } from '@lewismoten/avioweave-cockpit/core';
import airspeed from '@lewismoten/avioweave-cockpit/gauges/airspeed';
import altimeter from '@lewismoten/avioweave-cockpit/gauges/altimeter';

mount(el, { columns: 2, gauges: ['airspeed', 'altimeter'] }, { gauges: [airspeed, altimeter] });
```

- `@lewismoten/avioweave-cockpit/core`: layout, config, state, `mount`, the registry (`registerGauge`, `drawGauge`,
  controls helpers), presets (just data), `dial`, `nav`. **No gauges.** Register the ones you use, or pass them in
  `mount(..., { gauges: [...] })`.
- `@lewismoten/avioweave-cockpit/gauges/<type>`: one gauge (default export), e.g. `.../gauges/pfd`.
- `@lewismoten/avioweave-cockpit/gauges/all`: opt-in: `ALL_GAUGES` and `registerAllGauges()`.
- `@lewismoten/avioweave-cockpit` (the main entry, as in 0.1.0): everything, all gauges registered.
- Also `.../gauges/registry`, `.../presets`, `.../nav`, `.../dial`.

A unit test walks the imports of every gauge file and checks that none pulls in another gauge, and that the core
pulls in none.

## Every gauge

| Type | What | Import path | Controls (ids) |
| --- | --- | --- | --- |
| `airspeed` | Airspeed indicator | `@lewismoten/avioweave-cockpit/gauges/airspeed` | — |
| `attitude` | Attitude indicator | `@lewismoten/avioweave-cockpit/gauges/attitude` | adjust |
| `altimeter` | Altimeter | `@lewismoten/avioweave-cockpit/gauges/altimeter` | baro |
| `turn-coordinator` | Turn coordinator | `@lewismoten/avioweave-cockpit/gauges/turn-coordinator` | — |
| `heading` | Heading indicator (directional gyro) | `@lewismoten/avioweave-cockpit/gauges/heading` | align, bug |
| `vertical-speed` | Vertical speed | `@lewismoten/avioweave-cockpit/gauges/vertical-speed` | — |
| `tachometer` | Tachometer | `@lewismoten/avioweave-cockpit/gauges/tachometer` | — |
| `fuel` | Fuel quantity | `@lewismoten/avioweave-cockpit/gauges/fuel` | — |
| `oil` | Oil temperature and pressure | `@lewismoten/avioweave-cockpit/gauges/oil` | — |
| `flaps` | Flap position | `@lewismoten/avioweave-cockpit/gauges/flaps` | — |
| `clock` | Clock with stopwatch | `@lewismoten/avioweave-cockpit/gauges/clock` | stopwatch |
| `compass` | Magnetic compass + deviation card | `@lewismoten/avioweave-cockpit/gauges/compass` | — |
| `hsi` | Horizontal situation indicator | `@lewismoten/avioweave-cockpit/gauges/hsi` | course, bug |
| `vor` | VOR / CDI | `@lewismoten/avioweave-cockpit/gauges/vor` | obs |
| `adf` | ADF | `@lewismoten/avioweave-cockpit/gauges/adf` | card |
| `ammeter` | Ammeter / voltmeter | `@lewismoten/avioweave-cockpit/gauges/ammeter` | — |
| `suction` | Suction (vacuum) | `@lewismoten/avioweave-cockpit/gauges/suction` | — |
| `egt-cht` | EGT / CHT | `@lewismoten/avioweave-cockpit/gauges/egt-cht` | — |
| `manifold-pressure` | Manifold pressure | `@lewismoten/avioweave-cockpit/gauges/manifold-pressure` | — |
| `fuel-flow` | Fuel flow | `@lewismoten/avioweave-cockpit/gauges/fuel-flow` | — |
| `trim` | Elevator, rudder and aileron trim | `@lewismoten/avioweave-cockpit/gauges/trim` | elevator, aileron, rudder |
| `annunciator` | Annunciator panel | `@lewismoten/avioweave-cockpit/gauges/annunciator` | test |
| `gear-lights` | Landing gear lights + handle | `@lewismoten/avioweave-cockpit/gauges/gear-lights` | handle |
| `autopilot` | Autopilot modes, bugs, readouts | `@lewismoten/avioweave-cockpit/gauges/autopilot` | ap, hdg, nav, apr, alt, vs, up, dn, hdgKnob, altKnob |
| `switches` | Switch row | `@lewismoten/avioweave-cockpit/gauges/switches` | one per switch (its field name) |
| `magnetos` | Magnetos / key | `@lewismoten/avioweave-cockpit/gauges/magnetos` | key |
| `pfd` | Primary flight display (glass six pack) | `@lewismoten/avioweave-cockpit/gauges/pfd` | hdg, crs, alt, baro |
| `mfd` | Moving map (MFD) | `@lewismoten/avioweave-cockpit/gauges/mfd` | rangeIn, rangeOut, orient |
| `engine-strip` | Engine strip | `@lewismoten/avioweave-cockpit/gauges/engine-strip` | — |

## The compass and the heading indicator

This is the part of the panel that surprises new pilots most, so here it is in full (PHAK chapter 8; IFH chapter 5,
"Systems Preflight Procedures").

- **The magnetic compass (`compass`)** is a magnet on a float in fluid, with the card wrapped around it. It needs no
  power, so it is the backup for everything. The pilot looks at the back of the card, which is why on the real thing
  **3 (030) sits to the left of N and 33 (330) to the right**; this gauge draws it the same way.
- **Read it before taxi.** After the engine is started the pilot checks the card swings freely, compares it with a
  known heading (the runway's) while stopped or taxiing straight, and notes the correction card's value for the
  takeoff heading.
- **The deviation card.** The airplane is a magnet too: steel parts, the engine, electric current in the wires,
  radios and other equipment all bend the compass a little, differently on each heading. A mechanic "swings the
  compass" on a compass rose, adjusts its little compensating magnets, and writes what is left on the **compass
  correction card** that hangs below it: *to fly (FOR) 030, steer 033 on the compass*. The card is made the way the
  airplane flies, with the **engine running and the radios on**, because the reading shifts with the electrical load:
  on the ramp with everything off it can be a few degrees different, and turning radios or pitot heat on or off
  moves it again. That is the "adjusting around engine start" pilots talk about: you don't adjust the compass, you
  read it once the engine and radios are on. The demo models this: watch the compass move a couple of degrees as
  the engine starts and the avionics come on. Options: `deviation` (the card, made-up numbers), `cardNote`.
- **It is only right in straight, steady flight.** In a turn the card tilts and the Earth's magnetic dip pulls it:
  near **north** it falls behind the turn (stop the turn early), near **south** it runs ahead (let it pass the
  heading); the rule of thumb is 15 degrees plus half your latitude. Speeding up on an east or west heading swings
  it toward north, slowing down toward south: **ANDS**, Accelerate North, Decelerate South. `nav.compassReading()`
  computes all of this for a simulator.
- **The heading indicator (`heading`) is a gyroscope.** It is steady in turns where the compass swings, but it does
  not know where north is: the card spins up wherever it happens to be, and then it slowly **drifts** (friction in
  its bearings and the Earth turning under it). So the pilot **sets it to match the magnetic compass after engine
  start, before taxi or while taxiing straight, and checks it again before takeoff**, then about **every 15
  minutes** in straight, level flight at a steady speed (never in a turn or while speeding up, when the compass is
  wrong). The knob on the lower left does it (`dgError`). Some airplanes have a "slaved" HSI that a remote
  magnetic sensor keeps aligned; the `hsi` gauge is slaved by default (`slaved: false` makes it drift like a plain
  heading indicator).
- **The demo** starts the gyro 20 to 40 degrees off at every engine start and drifts it 1.5 degrees a minute
  (exaggerated about 6x so you can see it; `createFlight({ driftPerMinute })`). The autopilot's HDG mode flies the
  card, so with a drifted card it flies the wrong heading, just like a real one.

## Left-turning tendency and rudder trim

A single-engine airplane with a propeller turning clockwise (seen from the cockpit) wants to yaw **left**,
strongest at high power and low speed: takeoff and climb (PHAK chapter 5, "Left Turning Tendencies"). Four things
add up:

1. **Torque**: the engine turns the propeller one way, so the airplane tries to roll the other way.
2. **Spiral slipstream**: the air behind the propeller corkscrews around the fuselage and pushes on the left side
   of the tail fin, yawing the nose left.
3. **P-factor**: at a high angle of attack the descending right-hand blade takes a bigger bite of air than the
   rising left-hand one, so the thrust is off center to the right.
4. **Gyroscopic precession**: the spinning propeller is a gyroscope; pitching it (for example raising the tail of a
  tailwheel airplane on takeoff) gives a yaw.

The result shows on the turn coordinator: the **ball slides right** (the nose yaws left without a bank). The pilot
holds **right rudder** ("step on the ball") or sets **right rudder trim** where the airplane has it. Airplanes are
usually built so the tendency cancels at cruise speed, which is why the trim that is right for the climb is too much
in cruise. The `trim` gauge shows elevator, rudder and aileron trim with a knob for each; the demo's ball drifts in
the climb until you set rudder trim (slider or knob).

## The gauges, explained

You don't need to know anything about airplanes to use this library, but it helps to know what each gauge is
saying. The explanations follow the FAA handbooks (see Sources), in plain words. Each gauge also carries a short
version of its explanation (`GAUGES.airspeed.about`), which the demo shows when you click it.

### The six pack

Most small airplanes have the same six main instruments in the same two rows, so pilots call them the **six pack**:

```
 airspeed          attitude             altimeter
 turn coordinator  heading indicator    vertical speed
```

The middle column is the heart of it: the attitude indicator (which way the airplane is pointed) above the heading
indicator (which way it is going). Pilots learn to sweep their eyes across them in a pattern, called a scan.

#### Airspeed indicator: `airspeed`

- **Shows:** how fast the airplane moves through the air, in **knots** (nautical miles per hour; 1 knot is about
  1.15 mph). Reads `state.airspeed`.
- **Why it matters:** a wing only lifts when air flows over it fast enough. Too slow and the wing stops lifting
  (a **stall**); too fast and the airplane can be damaged.
- **How to read it:** like a car's speedometer, plus colored arcs printed on the dial:
  - **white arc**: speeds at which the flaps may be lowered (bottom end: stall speed with flaps down, called VS0;
    top end: the most you may fly with flaps down, VFE). Approaches and landings are flown in the white arc.
  - **green arc**: normal flying (bottom end: stall speed clean, VS1; top end: the highest normal cruising speed,
    VNO).
  - **yellow arc**: caution; only in smooth air.
  - **red line**: never exceed (VNE).
- **Options:** `min`, `max`, `every` (small ticks), `major` (numbered ticks), `unit`, `arcs`, `lines`. The default
  arcs are made-up numbers for a small trainer. **Every airplane has its own speeds**, so set yours in the config
  (see Color arcs).

#### Attitude indicator: `attitude`

- **Shows:** the airplane's **attitude**: how far the nose is pointed up or down (**pitch**) and how far the wings
  are tilted (**bank**). Reads `state.pitch` (degrees, + = nose up) and `state.bank` (degrees, + = right wing down).
- **Why it matters:** in clouds or at night there is no real horizon to look at, and your inner ear can fool you.
  This instrument is the artificial horizon.
- **How to read it:** the little orange airplane in the middle is **you** and never moves. Behind it, blue is sky
  and brown is ground; they move exactly like the real horizon seen through the windshield. Horizon below the
  little wings = nose up. Horizon tilted = wings banked. The white lines are pitch steps of 5 degrees; the marks
  around the top show bank angles of 10, 20, 30, 45 and 60 degrees, and the small triangle riding on the sky points
  to the current bank angle.
- **Knob (0.2.0):** the knob at the bottom raises or lowers the little airplane (`attitudeAdjust`, ±10 degrees)
  so it sits on the horizon line in level flight.
- **Options:** `pitchRange` (degrees from the middle to the rim, default 30), `ladderEvery` (default 5).

#### Altimeter: `altimeter`

- **Shows:** how high the airplane is, in **feet**. Reads `state.altitude` and `state.baro`.
- **Why it matters:** to stay clear of the ground, mountains, towers and other airplanes (which fly at assigned
  altitudes).
- **How to read it:** like a clock with three hands. The **long** hand counts hundreds of feet (one turn = 1,000 ft),
  the **short wide** hand thousands (one turn = 10,000 ft), and the **thin** hand ten-thousands. Short hand halfway
  between 3 and 4 and long hand on 5 = **3,500 feet**. The small window on the right shows the **altimeter
  setting**, the local air pressure in inches of mercury (29.92 on a standard day). A real altimeter is a
  barometer: it measures air pressure, which drops as you climb, and weather changes the pressure too, so the pilot
  dials in the local setting from the radio. (The handbook's rule of thumb: 1 inch of mercury is about 1,000 feet.)
- **This library** draws whatever altitude you give it; it does not do the pressure math. `baro` is only shown.
  (The demo adds (setting − today's setting) × 1,000 ft, so a wrong setting shows as a wrong altitude.)
- **Knob (0.2.0):** the pressure-setting knob at the lower left turns `baro`, 0.01 inHg a click (Shift: 0.10),
  28.10 to 31.00. On the ground the pilot turns it until the altimeter shows the airport's elevation, or sets the
  value the tower or the weather broadcast gives.
- **Options:** `showBaro` (default true).

#### Turn coordinator: `turn-coordinator`

- **Shows:** how fast the airplane is **turning**, and whether the turn is **coordinated**. Reads
  `state.turnRate` (degrees per second, + = right) and `state.slip` (the ball, -1 left .. 0 center .. +1 right).
- **Why it matters:** it is a backup for the attitude indicator, and the ball tells the pilot whether their feet
  are doing the right thing on the rudder pedals.
- **How to read it:** the little airplane (seen from behind) tilts as you turn. Wing on the lower **L** or **R** mark
  = a **standard-rate turn**: 3 degrees every second, a full circle in **2 minutes** (hence "2 MIN"). It shows turn
  *rate*, not bank angle, and nothing about pitch ("NO PITCH INFORMATION"). Below it, a black **ball** in a curved
  glass tube: ball centered = a clean, coordinated turn. If the ball slides, the airplane is slipping or skidding
  sideways; pilots fix it by pressing the rudder pedal on the ball's side ("**step on the ball**").
- **Options:** `standardRate` (default 3 degrees per second), `standardAngle` (how far the little airplane tilts at
  standard rate, default 20 degrees).

#### Heading indicator: `heading`

- **Shows:** which way the nose points, as a compass direction. Reads `state.heading` (0 = north, 90 = east,
  180 = south, 270 = west), `state.dgError` (how far its gyro has drifted; the card shows `heading + dgError`) and,
  if set, `state.headingBug`.
- **How to read it:** read the number under the orange mark at the top. The card turns, the airplane in the middle
  stays put. N, E, S, W are the four directions; the other numbers drop the last zero (**12** = 120 degrees, **33** =
  330). The orange block on the rim is the **heading bug**, a marker the pilot sets on the heading they want.
- **Why it drifts, and the align knob (0.2.0):** see "The compass and the heading indicator" below. Lower-left
  knob (**PUSH**): turns the card (`dgError`, 1 degree a click, Shift: 10). Lower-right knob (**HDG**): moves the bug.
- **Options:** none.

#### Vertical speed indicator: `vertical-speed`

- **Shows:** how fast the airplane climbs or descends, in **feet per minute**. Reads `state.verticalSpeed`
  (+ = climbing).
- **Why it matters:** to climb or descend at a steady rate (for example 500 feet per minute toward a runway), and
  to check that "level" really is level.
- **How to read it:** needle pointing left at **0** = level. Needle up = climbing, down = descending. The numbers
  are hundreds: **5** = 500 feet per minute, **10** = 1,000. On a real one the needle starts moving the right way at
  once but takes about 6 to 9 seconds to settle on the exact rate (the "lag"); this library shows exactly the value
  you send, so add a lag in your simulator if you want one.
- **Options:** `max` (default 2000), `every`, `major`.

### Engine and other gauges

#### Tachometer: `tachometer`

- **Shows:** how fast the engine turns, in **revolutions per minute (RPM)**, counted in hundreds (**25** = 2,500
  RPM). Reads `state.rpm`.
- **Why it matters:** in an airplane with a simple fixed propeller, RPM is the main sign of how much power the engine
  is making. The **green arc** is the normal range; the **red line** is the maximum.
- **Options:** `min`, `max`, `every`, `major`, `arcs`, `lines` (made-up defaults: green 2,100-2,700, red 2,700).

#### Fuel quantity: `fuel`

- **Shows:** fuel left in the **left** (top meter) and **right** (bottom meter) wing tanks, from **E** (empty) to **F**
  (full). Reads `state.fuelLeft` and `state.fuelRight`.
- **Why it matters:** running out of fuel is a leading cause of forced landings. The handbook warns that fuel
  gauges only have to be accurate when they read empty, so pilots also look in the tanks before every flight.
- **Options:** `capacity` (a full tank, default 26), `unit` (default `GAL`), `arcs`, `lines`.

#### Oil temperature and pressure: `oil`

- **Shows:** engine **oil temperature** (top, degrees Fahrenheit) and **oil pressure** (bottom, pounds per square
  inch). Reads `state.oilTemp` and `state.oilPressure`.
- **Why it matters:** oil keeps the engine from wearing itself out. Pressure should come up within seconds of
  starting; temperature rises slowly, often over minutes. Green is normal, red marks the limits.
- **How to read it:** two small meters in one dial, each with its lowest and highest value at the ends of its scale
  (50 to 250 °F on top, 0 to 120 psi below by default). The needle should sit in the green.
- **Options:** `temp` and `pressure`, each `{ min, max, arcs, lines }`.

#### Flaps: `flaps`

- **Shows:** how far the wing **flaps** are lowered, in degrees. Reads `state.flaps`.
- **Why it matters:** flaps are hinged panels at the back of the wings. Lowered, they let the airplane fly slower
  without stalling (and add drag), which helps for landing. They may only be used at speeds in the airspeed
  indicator's white arc.
- **How to read it:** the picture is a wing seen from the side; the orange flap tilts down by the real angle, and
  the pointer below shows which step ("detent") the lever is at.
- **Options:** `detents` (default `[0, 10, 20, 30]`).

#### Clock: `clock`

- **Shows:** the time. Reads `state.time` (seconds since midnight). Pilots time legs of a trip, fuel, and those
  2-minute turns.
- **Stopwatch (0.2.0):** the **ET** button at the upper right starts, stops and resets it; the window shows
  minutes:seconds (`timerRunning`, `timerStart`, `timerHold`, in the same seconds as `time`).
- **Options:** `seconds` (show the second hand, default true).

### Radios

#### VOR / CDI: `vor`

- **Shows:** a course to or from a VOR radio station. Reads `navCourse` (set with the **OBS** knob, lower left),
  `navBearing` (bearing from the airplane **to** the station; `null` = no signal) and `glideslope` (`null` = none).
- **How to read it:** the vertical needle is the course line: needle right = the course is to your right, so steer
  toward the needle. Each dot is 2 degrees (full scale 10, `fullScale` option). **TO** / **FROM** says whether that
  course leads toward or away from the station; a red **OFF** flag means no usable signal. The needle depends only
  on where the airplane is, not which way it points. `nav.cdi(course, bearing)` gives the needle and flag.

#### HSI: `hsi`

- The heading indicator and the VOR needle in one picture (IFH chapter 5, "Horizontal Situation Indicator"). The
  card turns with your heading, the yellow arrow is the course (**CRS** knob), and its middle piece slides sideways
  as the course line: if it is right of the little airplane, the course is to your right. The orange bug (**HDG**
  knob) is the heading for the autopilot. Glide path pointers show on the right when `glideslope` is not null.
- **Options:** `slaved` (default true: no drift; false: shows `heading + dgError`), `fullScale`.

#### ADF: `adf`

- The needle points at a non-directional radio beacon (NDB), measured from the nose (`adfBearing`, `null` = no
  signal). Turn the card with the **HDG** knob (`adfCard`) to your heading; then the needle's head reads the
  magnetic bearing to the beacon.

### Engine, fuel and electrical (0.2.0 additions)

- **`ammeter`**: ammeter (top, `amps`, + = charging) and voltmeter (bottom, `volts`). After the engine starts the
  ammeter shows a strong charge that settles; a needle stuck on minus means the alternator is off line and the
  battery is running everything. About 28 V with the engine running, 24 V on the battery alone (28-volt system).
- **`suction`**: vacuum for the air-driven gyros (`suction`, inHg). In the green once the engine runs; too low and
  the attitude and heading indicators slowly go wrong without a warning flag.
- **`egt-cht`**: exhaust gas temperature (top, used to lean the mixture) and cylinder head temperature (bottom,
  watch it in long climbs). Degrees Fahrenheit.
- **`manifold-pressure`**: intake pressure (`manifold`, inHg). Engine off it shows the outside pressure; the
  throttle sets it. Power is set with it on airplanes with a constant-speed propeller.
- **`fuel-flow`**: gallons per hour (`fuelFlow`).
- **`engine-strip`**: all engine and fuel numbers as bars, the way a glass cockpit shows them (`rows` option).

All arc numbers are made up for a generic trainer; set your own (`arcs`, `lines`, nested per meter).

### Panels and switches

- **`trim`**: elevator trim (vertical scale, NOSE DN to NOSE UP, takeoff mark), aileron trim and rudder trim
  (horizontal scales), each with a knob. See "Left-turning tendency".
- **`annunciator`**: warning (red) and caution (yellow) lights that come on by themselves: OIL PRESS, LOW VOLTS,
  LOW VAC, PITOT HT (off), L FUEL, R FUEL, AP, STARTER. No power, no lights; **TEST** lights them all. Each light is
  data: `options.lights = [{ label, field, below | above | equals, color }]`.
- **`gear-lights`**: three green = gear down and locked; red = in transit; all dark = gear up; the handle (with the
  little wheel on its end) toggles `gearHandle`. For airplanes with retractable gear. (0.2.1: unlit lamps are drawn
  as dark gray lenses; before they were a dim green that could read as "green" with the wheels up.)
- **`switches`**: MASTER, AVIONICS 1 and 2, BEACON, NAV, STROBE, TAXI, LAND, FUEL PUMP, PITOT HEAT. Each is a
  control that flips its field between 0 and 1; `options.switches = [{ field, label }]` makes your own row.
- **`magnetos`**: the ignition key, OFF / R / L / BOTH / START (`magnetos` 0 to 4). Two independent magnetos
  each fire their own spark plug in every cylinder; pilots check R and L before takeoff (a small RPM drop on
  each). START springs back to BOTH in a real airplane; your simulator does that (the demo does).

### Autopilot

**`autopilot`** (IFH chapter 5, "Autopilot Systems" and "Flight Director System"): keys **AP**, **HDG**, **NAV**,
**APR**, **ALT**, **VS**, **UP**/**DN**, and knobs for the heading bug and the selected altitude. The display shows
the active modes in green (lateral on the left, vertical on the right) and the selected heading, altitude and
vertical speed in cyan. HDG, NAV and APR replace each other; ALT and VS replace each other; any mode key engages
the autopilot; AP off clears everything (`pressKey(key, state)` in `gauges/autopilot.js` has these rules). Fields:
`apOn, apHdg, apNav, apApr, apAlt, apVs, headingBug, altitudeBug, vsBug`. Your simulator does the flying and can
send `fdPitch`/`fdBank` (what the autopilot asks for) to show the flight director bars on the PFD.

### Glass panel

- **`pfd`**, primary flight display (IFH chapter 5, "Primary Flight Display"): the six pack on one screen. Attitude
  with sky and ground; airspeed tape on the left with the color bands and a magenta **trend vector** (where the speed
  will be in 6 seconds: send `airspeedTrend`); altitude tape on the right with its trend vector (from
  `verticalSpeed`), the cyan selected-altitude bug and box above, and the altimeter setting below; vertical speed
  scale at the far right with the VS bug; a heading arc at the bottom with the heading bug and the course needle
  (like an HSI); the autopilot modes across the top; magenta **flight director** command bars when `apOn`. Bezel
  knobs: HDG, CRS, ALT, BARO. Options: `needsPower` (dark while `master` is 0), `flightDirector`, `speedBands`.
- **`mfd`**, moving map: own airplane, range rings, north up or track up (**N/T**), range keys (**RNG − / +**:
  1, 2, 5, 10, 20, 40 NM), and a small **made-up** map drawn from inline data (`MAP_DATA` in `gauges/mfd.js`: one
  airport, a VOR, an NDB, four waypoints, a lake, two rivers, two towns, a flight plan in magenta). No map tiles and
  nothing downloaded. Positions are nautical miles east (`posX`) and north (`posY`) of the map's origin. Options:
  `map` (your own data in the same shape), `engineStrip` (true = engine bars down the left side, as on real glass
  panels), `needsPower`.

## State: the numbers you send

Everything is a plain number (switches and modes: 1 = on, 0 = off). Send any subset with `update()`; anything you
never send keeps its starting value. Values that aren't finite numbers are ignored, so a hiccup in your simulator
can't break a gauge. A few fields may be `null` meaning "nothing there" (`NULLABLE`); headings wrap into 0-360.
`DEFAULT_STATE` in `src/state.js` lists every field with a comment.

| Field | Unit | Meaning |
| --- | --- | --- |
| `airspeed` | knots | speed through the air |
| `pitch`, `bank` | degrees | + = nose up, + = right wing down |
| `altitude` | feet | what the altimeter should show |
| `baro` | inHg | altimeter setting (knob) |
| `turnRate`, `slip` | deg/s, -1..1 | turn rate; the ball (+ = right) |
| `heading` | degrees | the airplane's real magnetic heading |
| `dgError` | degrees | how far the heading indicator's card is off (drift; align knob) |
| `compassHeading` | degrees or `null` | what the magnetic compass shows (`null` = `heading`) |
| `headingBug`, `altitudeBug`, `vsBug` | deg, ft, ft/min | selected heading, altitude, vertical speed |
| `verticalSpeed` | ft/min | + = climbing |
| `attitudeAdjust` | degrees | attitude indicator's little airplane (knob) |
| `rpm`, `manifold`, `fuelFlow` | rpm, inHg, gal/h | engine |
| `oilTemp`, `oilPressure`, `egt`, `cht` | °F, psi, °F, °F | engine temperatures and pressure |
| `fuelLeft`, `fuelRight` | gallons | fuel |
| `volts`, `amps`, `suction` | V, A, inHg | electrical and vacuum |
| `flaps` | degrees | 0 = up |
| `elevatorTrim`, `rudderTrim`, `aileronTrim` | -1..1 | + = nose up / nose right / right wing down |
| `navCourse`, `navBearing`, `navDistance` | deg, deg or `null`, NM or `null` | VOR course and station |
| `glideslope` | -1..1 or `null` | + = the glide path is above you |
| `adfBearing`, `adfCard` | deg from the nose or `null`, deg | ADF |
| `master`, `avionics1`, `avionics2`, `beacon`, `navLights`, `strobe`, `taxiLight`, `landingLight`, `fuelPump`, `pitotHeat` | 0/1 | switches |
| `magnetos` | 0-4 | OFF, R, L, BOTH, START |
| `annunciatorTest` | 0/1 | annunciator TEST |
| `gearHandle`, `gearNose`, `gearLeft`, `gearRight` | 0..1 | 1 = down and locked |
| `apOn`, `apHdg`, `apNav`, `apApr`, `apAlt`, `apVs` | 0/1 | autopilot |
| `fdPitch`, `fdBank` | degrees | flight director command |
| `airspeedTrend` | knots | speed gained in the next 6 seconds |
| `posX`, `posY`, `track` | NM, NM, deg or `null` | map position and track |
| `mapRange`, `mapTrackUp` | NM, 0/1 | map |
| `time`, `timerRunning`, `timerStart`, `timerHold` | seconds | clock and stopwatch |

## Dashboard config

A config is plain JSON. Every key except `gauges` is optional.

```json
{
  "size": { "aspect": "3:2", "maxWidth": 960 },
  "columns": 3,
  "rows": 2,
  "gap": 12,
  "padding": 12,
  "background": "#16191d",
  "gauges": ["airspeed", "attitude", "altimeter", "turn-coordinator", "heading", "vertical-speed"]
}
```

**Size** (all in CSS pixels):

| `size` | Result |
| --- | --- |
| `{ "width": 900, "height": 600 }` | exactly that |
| `{ "aspect": "16:9" }` | as wide as its container, height from the shape (`"16:9"`, `"4/3"`, `1.5` all work) |
| `{ "aspect": "3:2", "width": 600 }` or `"height"` | that width (or height), the other from the shape |
| `{}` or left out | as wide as its container, height so every cell is square |
| add `"maxWidth"` / `"maxHeight"` | shrink to fit, keeping the shape |

With `mount(..., { fit: 'contain' })` (0.2.0) an aspect or automatic size also shrinks to the container's height,
so a dashboard fills a fixed-height box without scrolling; an exact width x height is never shrunk.

**Grid.** The dashboard is a grid of equal cells, like a spreadsheet: `columns` across (default 3, or fewer when there
are fewer gauges) and `rows` down (rows grow to fit when you leave them out). `gap` is the space between cells and
`padding` the space around the edge (both default 12).

**Gauges.** A list. Each entry is either a gauge name (`"airspeed"`) or an object:

```json
{ "type": "attitude", "cell": [2, 1], "span": [2, 2], "options": { "pitchRange": 25 } }
```

- `type`: any registered type (see "Every gauge").
- `span`: `[columns, rows]` the gauge covers (default `[1, 1]`). Round gauges stay round and centered in their box;
  rectangular ones (PFD, MFD, switch row...) keep their shape and are centered too.
- `cell`: `[column, row]` where its top-left corner goes, **counting from 1**. Gauges without a `cell` fill the
  first free spots in reading order (left to right, then the next row).
- `options`: settings for that gauge, merged over its defaults. Nested objects merge key by key; arrays (like
  `arcs`) replace the default list entirely.

A config that can't work (unknown gauge, two gauges in one cell, too many gauges for the rows) throws a
`ConfigError` that says exactly what is wrong, and `setConfig()` keeps the old dashboard.

**Small gauges.** When a gauge is drawn small, its fine print is left out rather than drawn as an unreadable smudge;
numbers and main words always stay.

### Presets

Ordinary config objects in `src/presets.js`; copy one and change it.

- **`classic-trainer`**: what a classic four-seat trainer typically had: the six pack in the standard **T**
  (attitude top middle, heading indicator below it, airspeed left, altimeter right, turn coordinator and vertical
  speed beside the heading indicator), plus the magnetic compass, clock, VOR, suction, ammeter, tachometer, oil,
  fuel, the ignition key and the switch row.
- **`glass-trainer`**: the same airplane modernized: PFD, MFD with the engine strip, standby airspeed, attitude
  and altimeter, the magnetic compass, and the autopilot; along the bottom the switch row, the trim knobs and the
  key (0.2.1: a fifth row, 8:5, so it fills a typical laptop window).
- `six-pack`, `trainer`, `compact`, `single`, `wide` (from 0.1.0, unchanged).

### Color arcs

Arcs and lines are numbers in the config, so the same gauge fits any airplane. Values are in the gauge's own unit.
Colors can be `white`, `green`, `yellow`, `red`, `blue` or any CSS color. `inner: true` draws the arc a little inside
the others, like the white flap arc on a real airspeed dial.

```json
{
  "type": "airspeed",
  "options": {
    "max": 180,
    "arcs": [
      { "from": 33, "to": 85, "color": "white", "inner": true },
      { "from": 44, "to": 127, "color": "green" },
      { "from": 127, "to": 163, "color": "yellow" }
    ],
    "lines": [{ "at": 163, "color": "red" }]
  }
}
```

Take the numbers from the airplane's flight manual (or make them up for a game).

## The gauge contract (for apps and designers)

Unchanged from 0.1.0, with optional additions. A gauge is a plain object:

```js
{
  type, title, reads, about, options,         // as in 0.1.0
  draw(ctx, w, h, state, options),            // paint the box (0, 0, w, h)

  // optional, 0.2.0:
  frame: { width, height } | (options) => ({ width, height }),
  controls: [control, ...] | (options) => [control, ...],
}
```

- **`frame`**: rectangular gauges draw in frame units, scaled to fit the box and centered (`dial.startPanel(ctx, w,
  h, width, height)`). Round gauges leave it out and draw in **dial units**: (0, 0) is the middle, the rim is 100
  units away and the box's shorter side is 216 units (`dial.startDial`).
- **A control** is
  `{ id, label, kind: 'knob' | 'button' | 'switch', x, y, r | (w, h), field?, step?, bigStep?, min?, max?, wrap?,
  toggle?, values?, action?(state, input, options), lit?(state), short?, hidden? }`.
  `x, y` is the middle of its hit area in the gauge's units (dial units, or frame units); `r` makes it round, `w, h`
  rectangular. What it changes is either declared (`field` with `step` / `bigStep` / `min` / `max` / `wrap`,
  `toggle: true` for 0/1, or `values: [...]` to step through) or computed by `action`, which returns the state
  fields to change. `input = { delta: -1 | 1, big }`: a knob's left half or wheel down is -1, right half or wheel up
  +1, Shift = big. `lit(state)` says whether a button's light or a switch is on; `short` is the printed label.
  Gauges draw their own controls (`drawControls(ctx, controls, state)` from `src/draw/controls.js` draws knobs,
  buttons and switches exactly at their hit areas).
- **Helpers** (all pure, from the core): `controlsOf(type, options)`, `frameOf(type, options)`,
  `toGaugeUnits(type, w, h, px, py, options)` (pixels in a box -> gauge units), `controlAt(type, w, h, px, py,
  options)` -> `{ control, x, y, delta }` or `null`, `applyControl(type, controlOrId, state, input, options)` -> the
  changes. `drawGauge(ctx, w, h, type, state, options)` also accepts a gauge object instead of a type name.
- **`mount` options added**: `gauges` (register these first), `fit: 'width' | 'contain'`, `controls: false` (ignore
  clicks/wheel), `onControl`.
- **`Cockpit` additions**: `on(name, fn)` (returns an unsubscribe function) / `off(name, fn)`; the `'control'` event
  `{ index, type, control, input: { delta, big, kind: 'click' | 'wheel' | 'call' }, changes, state }` (also
  dispatched as a DOM `CustomEvent` named `avw-control` on `cockpit.root`); `controlAt(clientX, clientY)`;
  `operate(index, controlId, input)` (turn a knob from code).
- **State additions**: see the state table; `NULLABLE` and `ANGLE_FIELDS` list the special fields.
- **Navigation math** (`nav` export, `src/nav.js`): `cdi`, `headingIndicatorReading`, `driftGyro`,
  `compassDeviation`, `compassReading`, `bearingTo`, `wrap360`, `angleDiff`, `DEFAULT_DEVIATION`.

Nothing from 0.1.0 was removed or renamed; `src/gauges/index.js` still exports the registry with every gauge
registered.

## Make your own gauge

```js
import { registerGauge, dial, drawControls } from './src/index.js';

const controls = [{ id: 'set', label: 'Set knob', kind: 'knob', x: -84, y: 84, r: 12, field: 'oat', step: 1, min: -40, max: 50 }];
registerGauge({
  type: 'outside-air',
  title: 'Outside air temperature',
  reads: ['oat'],
  about: 'The temperature outside, in degrees Celsius.',
  options: { min: -40, max: 50 },
  controls,
  draw(ctx, w, h, state, o) {
    dial.startDial(ctx, w, h);                                  // round face; 100 units = the rim
    const scale = { min: o.min, max: o.max, start: 225, end: 495 };
    dial.ticks(ctx, scale, { every: 5, major: 10 });
    dial.needle(ctx, dial.angleFor(state.oat, scale), 85);
    drawControls(ctx, controls, state);
  },
});
```

Angles are clock angles in degrees: 0 = 12 o'clock, 90 = 3 o'clock.

## API in short

- `mount(element, config, options)` → `Cockpit`. Options: `state`, `autoResize` (default true), `pixelRatio`,
  `fit`, `controls`, `gauges`, `onControl`.
- `Cockpit`: `update(changes)`, `setConfig(config)`, `resize()`, `render()`, `destroy()`, `indexAt(x, y)`,
  `controlAt(x, y)`, `operate(index, control, input)`, `on/off`; properties `state`, `config`, `layout`,
  `canvases`, `root`.
- Pure helpers: `normalizeConfig`, `computeLayout`, `placeGauges`, `dashboardSize`, `swapGauges`, `parseAspect`,
  `mergeState`, `mergeOptions`, `drawGauge`, `controlsOf`, `controlAt`, `applyControl`, `toGaugeUnits`, `frameOf`.
- `GAUGES`, `registerGauge`, `ALL_GAUGES`, `registerAllGauges`, `PRESETS`, `DEFAULT_STATE`, `NULLABLE`,
  `ANGLE_FIELDS`, `dial`, `nav`, `drawKnob`, `drawButton`, `drawSwitch`, `drawControls`, `VERSION`.

`drawGauge()` works on any 2D canvas context, so you can paint a single gauge into your own canvas (for example a
texture inside a 3D cockpit) without `mount()`.

## The 3D view in the demo

The demo shows **Needle**, the low-wing trainer from [AvioWeave Hangar](https://github.com/lewismoten/avioweave-hangar)
v0.6.5, flying the pretend flight: position, height, heading, pitch, bank, the nose yawed by the left-turning
tendency, propeller, flaps, gear and elevator trim all come from the same state as the gauges. Each switch on the
switch row has its own effect on the model (`demo/model-state.js`): **AVIONICS 1** powers the hangar's avionics bus 1
(upper radio stack), **AVIONICS 2** bus 2 (lower stack and the autopilot's amber mode strip), and **BEACON**, **NAV**,
**STROBE**, **TAXI** and **LAND** their own lights; nothing electrical works with **MASTER** off. The hangar has no
separate "autopilot engaged" input yet, so the autopilot strip follows bus 2, not the AP key. The ground has the MFD map's lake, rivers and towns. It is realistic by
default (the hangar's "sim" mode) and nothing is drawn over the view; the hints sit beside it.

The library never imports three.js or the hangar: `demo/scene3d.js` is loaded with a dynamic `import()` only when
the 3D view is on. The hangar is vendored like the other AvioWeave demos: it is a devDependency pinned to a tag,
and `npm install && npm run sync-hangar` copies it into `demo/vendor/avioweave-hangar/` (with `VERSION.md`);
`test/hangar-sync.test.mjs` fails if the copy and the installed package differ. three.js r170
(`demo/vendor/three.module.min.js`, MIT, `three-LICENSE`) comes through an import map in `index.html`.

## 3D control wheel (yoke)

![The 3D control wheel pulled back and turned left in the demo, with the Needle's elevator up and left aileron up](docs/yoke.png)

A generic light-trainer control wheel as a three.js model, for 3D cockpits and lessons: a ram's-horn wheel with two
molded grips (finger contours, pebble-grain matte plastic), a satin center hub with a blank placard (no brand), a
push-to-talk button and an electric trim rocker on the left grip, a painted 32 mm column tube that is worn to bare
steel where it slides through the boot, a rubber boot and a bezel collar on the panel. Pull it back or push it
forward (pitch) and turn it (roll); it tells you what the airplane's control surfaces do.

```js
import * as THREE from 'three';
import { buildYoke } from '@lewismoten/avioweave-cockpit/three/yoke';   // or a vendored src/three/yoke.js

const yoke = buildYoke(THREE, { level: 'high' });
scene.add(yoke.group);            // model space: meters, x = pilot's right, y = up, z = toward the pilot
yoke.group.position.copy(panelHole);   // columnBase (the origin) = where the column meets the panel face

yoke.setPitch(1);                 // pulled fully back: nose up
yoke.setRoll(-0.5);               // turned halfway left: roll left
airplane.update({ controls: yoke.controls() });   // an AvioWeave Hangar model follows: { elevator, aileron, rudder }
```

three.js is passed in, never imported, so the 2D dashboard loads without it and any three.js copy works (built and
tested with r170). Nothing in `index.js` or `core.js` pulls in the 3D code.

**Signs** (the ones a pilot feels; Hangar models use the same): `pitch` +1 = pulled fully back = elevator trailing
edge **up** = nose up; -1 = pushed fully forward = elevator down. `roll` -1 = turned fully left = **left aileron up,
right aileron down** = roll left; +1 = the opposite. The FAA *Pilot's Handbook of Aeronautical Knowledge* (chapter 6,
Flight Controls) and *Airplane Flying Handbook* (FAA-H-8083-3C, chapter 3) describe these motions.

**Sizes and travel** (`YOKE` in `src/three/yoke-state.js`): 38 cm across the grips (a 15 inch wheel), grips rising
12.5 cm above the hub center, a 3.2 cm column tube (1 1/4 inch), 16 cm of column travel (9 cm back, 7 cm forward of
neutral; the hub sits 24 cm from the panel face at neutral), and a quarter turn (90°) each way. The handbooks give
no dimensions: these are typical light-trainer measurements (two-seat and four-seat trainer wheels), not any one
airplane's numbers. A geometry test measures them on the meshes and checks the column clears the boot lip by
0.5 mm and the wheel stays 12.5 cm clear of the collar face at full forward over the whole travel.

**Levels of detail**: three built levels that share materials and colors (lower levels drop only geometry):

| Level | Triangles | Draw calls | Used from (level `'auto'`) |
| --- | --- | --- | --- |
| high | 15,484 | 18 | 0 m |
| medium | 4,896 | 15 | 1.6 m |
| low | 1,148 | 10 | 4 m |

A control wheel is always seen from close by, inside a cockpit, so it has no far-outline or dot stage like the
Hangar's vehicles (the airplane's own levels cover it from outside).

**API** (`buildYoke(THREE, options)`): options `level` ('high' | 'medium' | 'low' | 'auto'), `levels`, `colors`
`{ grip, hub, placard, button, collar }`, `pitch`, `roll`. Returns:

- `group` (add it to your scene), `kind: 'yoke'`, `axes: ['pitch', 'roll']`, `dims` (= `YOKE`)
- `setPitch(-1..1)`, `setRoll(-1..1)`, `set({ pitch, roll })`, `state` → `{ pitch, roll, travel (m, + = toward the
  pilot), rollDeg, wheelAngle (rad) }`
- `controls()` → `{ elevator, aileron, rudder }` for a Hangar model's `update({ controls })`
- `anchors`: `gripLeft`, `gripRight` (move with the wheel; put hands here), `hub`, `columnBase` (the panel point)
- `setLevel(level)`, `level`, `update(camera)` (for `'auto'`), `lodStats()`, `levels`, `materials`, `dispose()`

Pure helpers (`./three/yoke-state`, no three.js): `YOKE`, `yokeState`, `travelFor`, `wheelAngleFor`,
`surfaceControls({ pitch, roll, yaw })`, `surfaceDirections`, `explainControls` (the demo's caption),
`yokeSequenceAt(t)` and `YOKE_SEQUENCE` (the Animate loop).

The rudder pedals (0.4.0, below) add the rudder to the same shape: `pedals.controls(yoke.controls())`. A physical yoke (the sibling
[AvioWeave Yoke](https://github.com/lewismoten/avioweave-yoke) library) could drive the model the same way the
demo's sliders do; it is not wired up here.

## 3D cockpit parts (plungers, flaps, trim, pedals)

![The demo's 3D console: yoke, engine knobs, flap switch, trim wheel on the pedestal and rudder pedals, with the Needle following](docs/controls.png)

| Engine knobs (carb heat, throttle, prop, mixture) | Flap switch at 20 | Left rudder, left toe brake |
| --- | --- | --- |
| ![Gray square carb heat, black smooth throttle pulled out, blue scalloped prop and red serrated mixture knobs with engraved placards](docs/controls-engine.png) | ![The airfoil-shaped flap switch tab with UP/DN placards and its 0-10-20-30 indicator pointing at 20](docs/controls-flaps.png) | ![The left pedal forward and tipped by its toe brake, the right pedal back; the trim wheel in the pedestal](docs/controls-pedals.png) |

Cockpit controls built once and reused in different airplanes (the AvioWeave cockpits are modular): each part has a
builder (three.js passed in, never imported) and a pure state file (no three.js) with its sizes, signs, captions
and Animate loop, so apps and node tests share the same math. Every part has three levels of detail ('high',
'medium', 'low', or 'auto' by camera distance), PBR materials, named anchors, `set(...)`, `caption()`, `lodStats()`
and `dispose()`, and small engraved placards (white-filled capitals cut into a dark plate, drawn by a built-in stroke
font, so there is no font file) where real ones exist: THROTTLE, PROP, MIXTURE, CARB HEAT, FLAPS, UP, DN, 0 10 20 30,
TRIM, NOSE DN, NOSE UP. No brand marks anywhere. Model space is the yoke's: meters, x = the pilot's right, y = up,
z = toward the pilot; each part says where its panel, floor or firewall is.

```js
import * as THREE from 'three';
import { buildEngineControls } from '@lewismoten/avioweave-cockpit/three/engine-controls';
import { buildPlunger } from '@lewismoten/avioweave-cockpit/three/plunger';
import { buildFlapControl } from '@lewismoten/avioweave-cockpit/three/flap-control';
import { buildTrimWheel } from '@lewismoten/avioweave-cockpit/three/trim-wheel';
import { buildRudderPedals } from '@lewismoten/avioweave-cockpit/three/rudder-pedals';

const engine = buildEngineControls(THREE, { carbHeat: true });   // carb heat, throttle, prop, mixture
const flaps = buildFlapControl(THREE, { style: 'switch' });       // or 'lever'
const trim = buildTrimWheel(THREE);
const pedals = buildRudderPedals(THREE);
// place each group on your panel / pedestal / floor, then every frame:
engine.set({ throttle: 0.8, mixture: 1 });     // 1 = pushed in
flaps.setTarget(20); flaps.step(dt);           // the switch runs the motor to 20 and centers
trim.set(0.2);                                 // + = nose up
pedals.set({ yaw: -0.3, brakeLeft: 0.5 });     // + yaw = right pedal forward
airplane.update({
  controls: pedals.controls(yoke.controls()),  // { elevator, aileron, rudder }
  flaps: flaps.flaps(), trim: trim.value, rpm: engine.rpm(),
});
```

**Push-pull plungers** (`./three/plunger`, `buildPlunger(THREE, { kind })`; numbers in `./three/plunger-state`).
One number per knob, `0 .. 1`, **1 = pushed fully in**: throttle in = full throttle, out = idle; prop in = high rpm,
out = low rpm; mixture in = full rich, all the way out = idle cutoff (the engine stops); carb heat in = cold (off),
out = hot. Source: 14 CFR 23.779(b)(1), "Motion and effect of cockpit controls" (as it read before Amendment 23-64
of 2017, the basis most trainers were certificated to): power forward to increase thrust, propeller forward to
increase rpm, mixture forward or upward for rich, carburetor heat forward or upward for cold. Each kind is told apart
by **shape and color**, because pilots find these knobs by feel: 14 CFR 23.781(b)'s figure gives the shapes (power:
smooth and round; rpm: fluted/scalloped; mixture: round with points, here serrations; carburetor heat: square-
cornered) and the long-standing industry colors are black throttle, blue propeller, red mixture (a convention, not
a Part 23 rule); carb heat is a smaller light-gray square knob. The mixture also has a center lock button and a
knurled vernier collar.

| Kind | Knob (typical) | Stroke | Shape, color |
| --- | --- | --- | --- |
| throttle | 3.8 cm across, 2.6 cm deep | 8 cm | smooth round, black |
| prop | 3.5 cm, 2.4 cm | 7.5 cm | six scallops, blue |
| mixture | 3.2 cm, 2.4 cm | 7.5 cm | 18 serrations, lock button, vernier collar, red |
| carbHeat | 2.5 cm square, 2 cm | 6 cm | square-cornered, light gray |

All typical light-trainer sizes (not one type's): a 1/4 inch (6.35 mm) shaft through a 5/8 inch threaded panel
bushing (9 mm proud) and a 7/8 inch hex nut; fully in, the knob's back stays 12 mm off the bushing (4.5 mm for the
mixture's collar). `buildEngineControls` lines them up 7 cm apart in the order 14 CFR 23.777(d) asks for: throttle,
propeller, mixture from left to right, with carb heat to the left of the throttle (the same paragraph's panel
placement); `prop: false` drops the propeller control for a fixed-pitch trainer. `engine.rpm()` is the demo's
made-up teaching curve: 700 rpm idle, a governor between 2,100 (prop out) and 2,700 (in), 0 at idle cutoff, about
100 rpm lost with full carb heat (the drop the Pilot's Handbook, chapter 7, tells you to look for).

**Flap control** (`./three/flap-control`, `buildFlapControl(THREE, { style })`; numbers in `./three/flap-state`).
Positions 0, 10, 20 and 30 degrees. `style: 'switch'`: an electric flap switch on the panel whose tab is
airfoil-shaped, as 14 CFR 23.781(a)'s figure asks for the flap control, moving UP / center (hold) / DOWN in a
vertical slot (23.779(a)(2): up for flaps up, down for flaps down), with an indicator beside it whose pointer shows
where the flaps are (0 at the top, 30 at the bottom). `setTarget(deg)` is a preselect: the switch goes DOWN or UP,
the motor runs (typical 3.75°/s, 0 to 30 in 8 s) and the switch centers on arrival; `command(-1 | 0 | 1)` holds it.
`style: 'lever'`: a manual floor lever between the seats, 32 cm long, pulled up through four detents on a notched
quadrant engraved 0 10 20 30 (lever angle = flap angle x 4/3, 40° at full), with a release button in its end; it
always rests in a detent. 23.777(f) puts flap controls centrally or right of the throttle, which is where the demo
mounts both. `flaps.flaps()` is `0 .. 1` for a Hangar model.

**Elevator trim wheel** (`./three/trim-wheel`, `buildTrimWheel(THREE)`; `./three/trim-state`). `trim -1 .. 1`, + = nose
up, the Hangar's sign. 23.779(a)(2): trim controls rotate the way the airplane should rotate, so the wheel's top
rolls aft (toward the pilot) for nose up; the pointer beside it moves aft toward NOSE UP. The tab moves the other way
to the elevator it trims (nose-up trim = tab trailing edge down, Pilot's Handbook chapter 6, Trim Tabs). Typical
sizes: a 22 cm wheel, 2.5 cm wide, 36 ridges, standing 3.6 cm out of an 18.2 cm slot in a pedestal cover, half a
turn each way from neutral.

**Rudder pedals** (`./three/rudder-pedals`, `buildRudderPedals(THREE)`; `./three/pedal-state`). `yaw -1 .. 1`
(+ = right pedal forward = nose right, 23.779(a)(1)); the pedals are linked, one forward as the other comes back.
Toe brakes `brakeLeft` / `brakeRight 0 .. 1` tip only their own pedal's top forward (up to 16°, about 3.3 cm at the
toe), pushing a small brake cylinder; one brake alone turns the airplane on the ground (differential braking,
Airplane Flying Handbook chapter 2). Typical sizes: pedals 8.5 x 15 cm, 32 cm apart, 8 cm of travel each way at the
pedal face, hanging from a cross tube on brackets off the firewall. `pedals.controls(base)` adds the rudder to the
yoke's `{ elevator, aileron, rudder }`, so a Hangar airplane's rudder (and nose wheel) follows.

**Clearances** (measured on the meshes by `test/cockpit-parts.test.mjs` over the full travel, every level): plunger
shafts stay 1 mm inside the bushing bore and 2 cm into the panel at full out, knobs never reach the bushing; the
flap switch's stem stays inside its slot and the tab 4.6 mm off the bezel; the floor lever stays 15 mm above its
cover; the trim wheel clears its slot edges by 1.9 mm beyond a 1 mm margin at every angle; the pedals' moving parts
stay 8.8 cm above the floor and 8.5 cm off the firewall in every yaw and brake combination.

**Levels of detail** (triangles / draw calls, not counting the placards, 12 triangles each):

| Part | high | medium | low |
| --- | --- | --- | --- |
| throttle | 4,352 / 4 | 1,264 / 4 | 584 / 4 |
| prop | 4,856 / 5 | 1,228 / 5 | 476 / 5 |
| mixture | 5,688 / 8 | 1,916 / 7 | 820 / 7 |
| carb heat | 2,924 / 5 | 700 / 5 | 372 / 5 |
| flap switch | 1,222 / 11 | 466 / 11 | 274 / 11 |
| flap lever | 2,048 / 8 | 528 / 8 | 288 / 8 |
| trim wheel | 3,976 / 9 | 1,476 / 9 | 416 / 9 |
| rudder pedals | 1,448 / 31 | 704 / 25 | 344 / 17 |

`'auto'` switches to medium at 1.2 m and low at 3 m (pedals: 1.6 m / 4 m). The lower levels keep every shape cue (the
scallops, serrations and square corners) and drop only segments and small details.

**Using them in another app** (Ground School, the designer, a game): vendor `src/` (as `npm run sync-cockpit` does)
or install the package, then import only the parts a lesson needs, for example

```js
// Ground School, level "Wheel and pedals"
import { buildYoke } from './vendor/avioweave-cockpit/src/three/yoke.js';
import { buildRudderPedals } from './vendor/avioweave-cockpit/src/three/rudder-pedals.js';
// level "Engine, trim, taxi"
import { buildEngineControls } from './vendor/avioweave-cockpit/src/three/engine-controls.js';
import { buildTrimWheel } from './vendor/avioweave-cockpit/src/three/trim-wheel.js';
import { buildFlapControl } from './vendor/avioweave-cockpit/src/three/flap-control.js';
// captions and signs without three.js (quizzes, text)
import { explainPlunger, engineRpm } from './vendor/avioweave-cockpit/src/three/plunger-state.js';
import { explainPedals } from './vendor/avioweave-cockpit/src/three/pedal-state.js';
```

Shared helpers: `./three/part-kit` (textures, placards, level switching) and `./three/label-font` (the stroke font).

## Files

```
index.html            the demo page
demo/
  main.js             wires the demo: presets, layout controls, dialog, knobs -> flight, hints, 3D on demand
  sim.js              the pretend flight (checklist events, autopilot, compass/gyro, left-turning tendency)
  scene3d.js          the 3D view (three.js + vendored hangar), loaded only when shown
  yoke3d.js           the Cockpit controls view: the console of 3D parts, sliders/keys/gamepad/Animate, the
                      Needle inset
  model-state.js      cockpit state -> the 3D model's state (switches, buses, lights)
  drag.js             drag a gauge onto another to swap; click to select (knobs are left to the cockpit)
  explain.js          the "click a gauge" card
  style.css
  vendor/             three.js, avioweave-hangar (npm run sync-hangar)
scripts/sync-hangar.mjs
src/
  index.js            the full entry: everything, every gauge registered
  core.js             the core entry: no gauges
  cockpit.js          mount(), the Cockpit class (canvases, knob clicks, events)
  config.js           checks configs, fills defaults, swapGauges
  layout.js           grid placement and pixel boxes (pure math)
  state.js            the state fields and mergeState
  presets.js          the ready-made layouts
  nav.js              CDI, compass errors, gyro drift, bearings (pure math)
  three/yoke.js       the 3D control wheel (takes THREE as an argument)
  three/yoke-state.js its sizes, travel, signs, captions and Animate loop (pure math)
  three/plunger.js    push-pull engine knobs (throttle, prop, mixture, carb heat); plunger-state.js its math
  three/engine-controls.js  the knobs lined up in the 23.777(d) order; engine rpm
  three/flap-control.js     electric flap switch or manual floor lever; flap-state.js its math
  three/trim-wheel.js       elevator trim wheel in a pedestal cover; trim-state.js its math
  three/rudder-pedals.js    rudder pedals with toe brakes; pedal-state.js its math
  three/part-kit.js   shared: textures, engraved placards, geometry helpers, level switching
  three/label-font.js the single-stroke capital font for the placards (pure)
  draw/dial.js        dial face, panels, ticks, arcs, needles, text
  draw/controls.js    knobs, buttons, switches
  draw/rose.js        turning compass card, CDI dots
  draw/strip.js       engine bars (engine strip, MFD)
  draw/twin.js        two small meters in one dial
  gauges/registry.js  the registry, drawGauge, controls helpers (imports no gauge)
  gauges/all.js       every gauge (opt-in)
  gauges/index.js     0.1.0 compatibility: registry + all gauges registered
  gauges/<type>.js    one file per gauge
test/                 unit tests (*.test.mjs), fake canvas, browser-demo.mjs, browser-yoke.mjs,
                      browser-console.mjs
docs/                 screenshots for this README
```

## Browser support

Any current browser with ES modules and canvas; the 3D view needs WebGL and is skipped without it. Only Chromium is
checked automatically (the browser test); Firefox, Safari and phones have not been tried yet.

## How it was built (white room) and sources

Everything here was written from scratch from public documentation. The gauge explanations and behavior come from
the FAA handbooks below, which are works of the US government and in the public domain. No code was copied from any
flight simulator or avionics project, no GPL code was read, and no manufacturer's software or display was copied;
the glass panel follows the handbook's general description of a PFD and MFD, not any product. All arc numbers,
the deviation card, the airport, the waypoints and the map are made up.

- Federal Aviation Administration, **Pilot's Handbook of Aeronautical Knowledge**, FAA-H-8083-25C
  ([handbook page](https://www.faa.gov/regulations_policies/handbooks_manuals/aviation/phak)):
  - **Chapter 8, Flight Instruments**: airspeed markings, altimeter and setting, VSI lag, attitude, heading
    indicator (check it about every 15 minutes, align it with the compass in straight, level, steady flight), turn
    coordinator and the ball, magnetic compass (card read from behind: 33 right of N), deviation, swinging the
    compass, the correction card and equipment that disturbs it (radios, pitot heat...), variation, northerly and
    southerly turning errors (15 degrees plus half the latitude), acceleration error (ANDS), suction gauge.
  - **Chapter 7, Aircraft Systems**: tachometer, manifold pressure, oil, fuel gauges, magnetos and ignition,
    electrical system, ammeter and voltmeter, vacuum system.
  - **Chapter 5, Aerodynamics of Flight**: left-turning tendencies: torque reaction, spiral slipstream, gyroscopic
    action of the propeller, P-factor (asymmetric loading).
  - **Chapter 6, Flight Controls**: flaps and trim tabs; the elevator and ailerons and which way they move with
    the control wheel.
  - **Chapter 7, Aircraft Systems** (again, for the 3D parts): full rich, leaning and the idle cutoff that stops the
    engine; carburetor heat and the rpm drop when it is applied.
- Federal Aviation Administration, **Airplane Flying Handbook**, FAA-H-8083-3C, chapter 3 (Basic Flight
  Maneuvers): pulling back raises the nose, turning the wheel banks the airplane; chapter 2 (Ground Operations):
  taxiing with the rudder pedals and differential braking.
- **14 CFR Part 23** as it read before Amendment 23-64 (2017), e.g. the
  [2014 edition](https://www.govinfo.gov/content/pkg/CFR-2014-title14-vol1/pdf/CFR-2014-title14-vol1-sec23-779.pdf):
  23.777 (control locations: throttle, propeller, mixture from left to right; carb heat left of the throttle; flaps
  central or right of the throttle), 23.779 (motion and effect: right pedal forward for nose right, flaps up for up,
  trim rotates the way the airplane rotates, power/propeller/mixture forward to increase, carb heat forward for cold),
  23.781 (the flap knob's airfoil shape and the powerplant knob shapes). Read 2026-12-28.
- Federal Aviation Administration, **Instrument Flying Handbook**, FAA-H-8083-15B
  ([PDF](https://www.faa.gov/sites/faa.gov/files/regulations_policies/handbooks_manuals/aviation/FAA-H-8083-15B.pdf)):
  - **Chapter 5, Flight Instruments**: magnetic compass errors, gyroscopic instruments and their power sources,
    Horizontal Situation Indicator, Flight Director System and command bars, Autopilot Systems, Electronic Flight
    Instrument Systems (Primary Flight Display, Multi-Function Display), and Systems Preflight Procedures (after
    engine start: check the compass against a known heading and note the card's correction; set the heading
    indicator to the compass before taxiing; recheck before takeoff).
  - **Chapter 6**: trend indicators on electronic flight displays.
- **AvioWeave Hangar** v0.6.5 (MIT, same author and family): the 3D airplane in the demo.
- **three.js** r170 (MIT): the demo's 3D rendering.
- Textbook physics: turn rate = g × tan(bank) / speed; a 3 degree glide path is about 318 feet per nautical mile.

Handbooks read 2026-12-27/28.

## Tests

```sh
npm test                          # unit tests, no browser (node --test test/*.test.mjs)
node test/browser-demo.mjs URL    # the demo in headless Chromium with Playwright (prints N passed, M failed)
node test/browser-yoke.mjs URL [out-dir] [--swiftshader]   # the wheel in the 3D view (real GPU by default)
node test/browser-console.mjs URL [out-dir] [--swiftshader]   # every part of the 3D console
```

`test/cockpit-parts.test.mjs` checks each part's state math (signs, ranges, detents, the flap motor's timing and
preselect, captions, Animate loops, the engine rpm) and measures the meshes: knob sizes, travel at the knob face,
flap switch tilt and indicator, lever swing, trim wheel size and exposure, pedal size, spacing, travel and toe
brakes, nothing crossing its panel / slot / floor / firewall over the full travel at every level, the placards'
text and letter height, the levels and dispose. `browser-console.mjs` drives every part with its real slider keys,
the keyboard and a faked gamepad, plays each part's Animate, and measures both the part's mesh and the Needle (prop
rpm and blur disc, flap trailing edges down, trim tab down against its elevator for nose up, rudder trailing edge to
the pedal's side, toe brakes on their own side); it saves screenshots of the console, each plunger in and out, the
flap switch at 0/10/20/30 and held DOWN, the floor lever, the pedals with left rudder and the left brake, the trim
wheel and the Needle inset.

`test/yoke.test.mjs` checks the yoke's signs (pull back = elevator up, roll left = left aileron up), state math and
Animate loop, and measures the meshes: width across the grips, column size, travel, the turn, clearance between the
column and the boot and between the wheel and the collar at every pitch/roll step, and the levels.
`browser-yoke.mjs` opens the view from the dashboard, moves the wheel with the real slider keys, the arrow keys, a
faked gamepad stick and Animate, and measures the Needle's elevator and aileron meshes (world positions against the
centered pose) for the right direction at every step; it saves screenshots (3/4, pulled back, pushed forward,
rolled, the Needle inset).

Unit tests cover the dial math, every gauge at the extremes of everything it reads, options merging, the knobs and
buttons (hit testing in dial and frame units, every control's effect), the CDI and compass math, the presets, the
tree-shaking import walk, the package exports, the pretend flight (a full lap, smooth needles, left-turning tendency
and rudder trim, gyro drift and aligning it, compass deviation) and the vendored hangar copy.

The browser test needs Playwright (`require('playwright')`; set `NODE_PATH` to a folder that has it) and a static
server, for example `python3 -m http.server 8765` and `node test/browser-demo.mjs http://127.0.0.1:8765/ shots/`.
It clicks and scrolls real knobs, checks the 3D view draws the airplane, checks every preset at 1440x760 and
1280x700 without page scrolling, and saves screenshots plus `gauge-sheet-1..5.png` (every gauge, large, at three
readings) for checking by eye that no needle hides a label.

## Changes

- **0.4.0**: modular 3D cockpit parts (`./three/plunger`, `./three/engine-controls`, `./three/flap-control`,
  `./three/trim-wheel`, `./three/rudder-pedals`, each with a pure `*-state` file): throttle / propeller / mixture /
  carb heat plungers told apart by shape and color, the 23.777(d) knob order, an electric flap switch with an airfoil
  tab and indicator or a manual floor lever with detents, an elevator trim wheel with NOSE DN / NOSE UP pointer,
  rudder pedals with toe brakes whose `controls()` adds the rudder to the yoke's; engraved placards, three levels
  each. The demo's 3D view becomes a small console (Cockpit controls (3D)) with a slider, keys, gamepad and an
  Animate per part, and the Needle's rudder, flaps, trim tab and propeller follow too.
- **0.3.0**: a 3D control wheel (yoke) for three.js (`./three/yoke`, `./three/yoke-state`): ram's-horn grips with
  finger contours, hub with a blank placard, push-to-talk and trim switches, column with boot and collar, real
  travel (16 cm, a quarter turn each way), three levels of detail, `setPitch`/`setRoll`/`controls()`/anchors. The
  demo gets a Control wheel view with sliders, arrow keys, gamepad and an Animate loop, and the Needle's elevator
  and ailerons follow it.
- **0.2.1**: hangar v0.6.5 vendored (split avionics buses: each AVIONICS switch drives its own bus on the 3D model;
  lights follow their switches and the master); glass trainer gets a fifth row (switch row, trim, key) and fills the
  window; a person who turns the elevator trim knob keeps the trim ("trim: you") until the preset or layout changes,
  and the same for the gear handle ("gear: you"); unlit gear lamps are dark gray instead of dim green; the demo's
  squat switch keeps the wheels down on the ground.
- **0.2.0**: 18 new gauges (magnetic compass with deviation card, HSI, VOR/CDI, ADF, ammeter/voltmeter, suction,
  EGT/CHT, manifold pressure, fuel flow, trim, annunciator, gear lights, autopilot, switch row, magnetos, PFD, MFD,
  engine strip); knobs and buttons (`controls`, `frame`, `cockpit.on('control')`); heading indicator drift and
  align knob, altimeter pressure knob, attitude adjust knob, clock stopwatch; `core` entry point and per-gauge
  exports for tree shaking; `fit: 'contain'`; presets `classic-trainer` and `glass-trainer`; the demo's pretend
  flight now flies a circuit with an autopilot, and a 3D view shows it.
- **0.1.0**: first release: eleven gauges, grid layout from JSON, five presets, demo.

## License

MIT, see [LICENSE](LICENSE).
