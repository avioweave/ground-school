// state.js - the plain object of numbers the gauges read.
//
// You never have to send everything: update({ airspeed: 95 }) changes only the airspeed. Fields that are
// not plain finite numbers are ignored, so a stray undefined or NaN from a simulator can't break a gauge.
// A few fields may also be null ("nothing there": no heading bug, no radio station tuned); they are listed in
// NULLABLE. Switches and modes are numbers too: 1 = on, 0 = off.

// Every field any built-in gauge reads, with the value it starts at (an airplane parked with the engine off).
export const DEFAULT_STATE = Object.freeze({
  // ---- flight (0.1.0)
  airspeed: 0,        // knots (nautical miles per hour) through the air          -> airspeed, pfd
  pitch: 0,           // degrees, + = nose up                                       -> attitude, pfd
  bank: 0,            // degrees, + = right wing down                               -> attitude, pfd
  altitude: 0,        // feet, what the altimeter should show                       -> altimeter, pfd
  baro: 29.92,        // altimeter setting, inches of mercury (the pressure knob)   -> altimeter, pfd
  turnRate: 0,        // degrees per second, + = turning right                      -> turn coordinator
  slip: 0,            // ball position, -1 (left) .. 0 (centered) .. +1 (right)     -> turn coordinator, pfd
  heading: 0,         // degrees magnetic, 0 = north, 90 = east (the airplane's REAL heading)
  headingBug: null,   // degrees, or null for no bug                                -> heading, hsi, pfd, autopilot
  verticalSpeed: 0,   // feet per minute, + = climbing                              -> vertical speed, pfd
  rpm: 0,             // engine revolutions per minute                              -> tachometer
  fuelLeft: 0,        // fuel in the left tank (gallons by default)                 -> fuel
  fuelRight: 0,       // fuel in the right tank                                     -> fuel
  oilTemp: 50,        // degrees Fahrenheit                                         -> oil
  oilPressure: 0,     // pounds per square inch                                     -> oil
  flaps: 0,           // degrees, 0 = up                                            -> flaps
  time: 0,            // seconds since midnight, local time                         -> clock

  // ---- added in 0.2.0: compass and gyro
  dgError: 0,         // degrees the heading indicator's gyro card is off (drift); its align knob changes it
  compassHeading: null, // what the magnetic compass shows (deviation, turning errors...); null = heading
  attitudeAdjust: 0,  // degrees the attitude indicator's little airplane is raised (+) or lowered (its knob)

  // ---- radios
  navCourse: 0,       // course set with the OBS / CRS knob, degrees                -> vor, hsi, pfd
  navBearing: null,   // bearing from the airplane TO the VOR station; null = no signal (OFF / NAV flag)
  navDistance: null,  // nautical miles to the station (shown when known)
  glideslope: null,   // -1..1, + = the glide path is above you (needle up = fly up); null = none
  adfBearing: null,   // relative bearing to the radio beacon, degrees from the nose; null = none -> adf
  adfCard: 0,         // the ADF's rotatable card (its HDG knob)

  // ---- engine and systems
  manifold: 0,        // manifold pressure, inches of mercury
  fuelFlow: 0,        // gallons per hour
  egt: 0,             // exhaust gas temperature, degrees Fahrenheit
  cht: 0,             // cylinder head temperature, degrees Fahrenheit
  volts: 0,           // electrical system voltage
  amps: 0,            // ammeter: + = battery charging, - = discharging
  suction: 0,         // vacuum for the gyros, inches of mercury

  // ---- trim (-1 .. +1)
  elevatorTrim: 0,    // + = nose up
  rudderTrim: 0,      // + = nose right (set against the left-turning tendency)
  aileronTrim: 0,     // + = right wing down

  // ---- switches (1 = on) and the key
  master: 0, avionics1: 0, avionics2: 0,
  beacon: 0, navLights: 0, strobe: 0, taxiLight: 0, landingLight: 0,
  fuelPump: 0, pitotHeat: 0,
  magnetos: 0,        // 0 OFF, 1 R, 2 L, 3 BOTH, 4 START
  annunciatorTest: 0, // 1 = the annunciator TEST button is pressed

  // ---- landing gear: 1 = down and locked, 0 = up, in between = moving
  gearHandle: 1, gearNose: 1, gearLeft: 1, gearRight: 1,

  // ---- autopilot and flight director
  apOn: 0, apHdg: 0, apNav: 0, apApr: 0, apAlt: 0, apVs: 0,   // engaged, lateral modes, vertical modes
  altitudeBug: 3000,  // feet, selected altitude
  vsBug: 0,           // feet per minute, selected vertical speed
  fdPitch: 0,         // flight director command: the pitch the bars ask for, degrees
  fdBank: 0,          // flight director command: the bank the bars ask for, degrees

  // ---- trends and the map (glass panel)
  airspeedTrend: 0,   // knots the airspeed will gain in the next 6 seconds at this rate (PFD trend vector)
  posX: 0,            // own position east of the map's origin, nautical miles  -> mfd
  posY: 0,            // own position north of the map's origin, nautical miles -> mfd
  track: null,        // ground track, degrees; null = heading
  mapRange: 5,        // nautical miles to the outer range ring (MFD RNG keys)
  mapTrackUp: 0,      // 0 = north up, 1 = track up

  // ---- clock stopwatch (seconds, in the same clock as `time`)
  timerRunning: 0, timerStart: 0, timerHold: 0,
});

// Fields that may be set to null.
export const NULLABLE = new Set(['headingBug', 'compassHeading', 'navBearing', 'navDistance', 'glideslope', 'adfBearing', 'track']);
// Fields wrapped into 0..360.
export const ANGLE_FIELDS = new Set(['heading', 'headingBug', 'compassHeading', 'navCourse', 'navBearing', 'adfBearing', 'adfCard', 'track']);

// A new state with `changes` applied over `state`. Headings are wrapped into 0..360.
export function mergeState(state, changes = {}) {
  const out = { ...state };
  for (const [key, value] of Object.entries(changes || {})) {
    if (value === null && NULLABLE.has(key)) { out[key] = null; continue; }
    if (typeof value !== 'number' || !Number.isFinite(value)) continue;
    out[key] = ANGLE_FIELDS.has(key) ? ((value % 360) + 360) % 360 : value;
  }
  return out;
}
