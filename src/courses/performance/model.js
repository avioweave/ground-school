// Performance math for the performance course. Two kinds of numbers live here:
//
// 1. The standard atmosphere (real physics). Sea level 15 °C and 29.92 inHg,
//    temperature falling 6.5 °C per km (about 2 °C per 1,000 ft) up to
//    36,089 ft: FAA-H-8083-28B Aviation Weather Handbook, Table 4-2, and
//    FAA-H-8083-25C chapter 11. The two formulas below are the textbook
//    standard-atmosphere relations that follow from those constants:
//      pressure ratio   δ = (1 − h / 145,442 ft) ^ 5.2559
//      density altitude DA = 145,442 ft × (1 − σ ^ 0.23497), σ = δ × 288.15 K / T
//    Pressure altitude from an altimeter setting uses the same relation
//    (it reproduces the PHAK 25C Figure 11-3 conversion table to within a
//    few feet). The course teaches the handbook shortcuts: about 1,000 ft per
//    inch of mercury and 2 °C per 1,000 ft.
//
// 2. A FICTIONAL training airplane (November 123AB, "a typical trainer").
//    Its takeoff, landing and climb numbers come from a simple made-up model
//    of our own. They are for study only and NOT FOR FLIGHT PLANNING.

export const H0 = 145442.16; // ft, standard-atmosphere scale height of the 1976 model
const N = 5.255876;
const T0 = 288.15;

/** Standard temperature (°C) at a pressure altitude (ft): 15 °C − 2 °C per 1,000 ft (the handbook rule). */
export const stdTempRule = (ft) => 15 - 2 * ft / 1000;
/** Exact standard temperature (°C): 6.5 °C per km. */
export const stdTemp = (ft) => 15 - 0.0019812 * ft;
/** Pressure altitude (ft) from field elevation and altimeter setting, the handbook shortcut. */
export const pressureAltitudeRule = (elev, setting) => elev + Math.round((29.92 - setting) * 1000);
/** Pressure altitude (ft), standard-atmosphere relation (matches PHAK Figure 11-3). */
export const pressureAltitude = (elev, setting) => elev + H0 * (1 - Math.pow(setting / 29.92, 1 / N));
/** Density ratio σ for a pressure altitude (ft) and outside air temperature (°C). */
export function densityRatio(pa, oatC) {
  const delta = Math.pow(1 - pa / H0, N);
  return delta * T0 / (oatC + 273.15);
}
/** Density altitude (ft) for a pressure altitude (ft) and outside air temperature (°C). */
export const densityAltitude = (pa, oatC) => H0 * (1 - Math.pow(densityRatio(pa, oatC), 0.234969));
/** The shortcut: about 120 ft per °C above standard (what the formula gives near sea level). */
export const densityAltitudeRule = (pa, oatC) => pa + 120 * (oatC - stdTempRule(pa));

/** Wind components: angle (degrees between wind and runway) and speed -> { head, cross } (head < 0 = tailwind). */
export function windComponents(angleDeg, speed) {
  const a = angleDeg * Math.PI / 180;
  return { head: speed * Math.cos(a), cross: speed * Math.sin(a) };
}
/** Minimum dynamic hydroplaning speed (knots) = 9 × √(tire pressure psi): PHAK 25C chapter 11. */
export const hydroplaneSpeed = (psi) => 9 * Math.sqrt(psi);

// ---------------- the fictional trainer ----------------
export const PA_ROWS = [0, 2000, 4000, 6000, 8000];
export const TEMP_COLS = [0, 10, 20, 30, 40];
const r5 = (x) => Math.round(x / 5) * 5;
/** Takeoff ground roll (ft), max weight, paved dry level runway, no wind. Fictional. */
export const takeoffRoll = (pa, t) => r5(735 * Math.pow(1 / densityRatio(pa, t), 2.3));
/** Takeoff distance to clear a 50 ft obstacle (ft). Fictional. */
export const takeoffTotal = (pa, t) => r5(takeoffRoll(pa, t) * 1.82);
/** Landing ground roll (ft). Fictional. */
export const landingRoll = (pa, t) => r5(540 * Math.pow(1 / densityRatio(pa, t), 1.05));
/** Landing distance over a 50 ft obstacle (ft). Fictional. */
export const landingTotal = (pa, t) => r5(landingRoll(pa, t) * 2.3);
/** Rate of climb (ft/min) at a pressure altitude and temperature. Fictional. */
export const climbRate = (pa, t) => Math.max(0, Math.round((760 - 0.062 * densityAltitude(pa, t)) / 5) * 5);
export const CLIMB_TEMPS = [-20, 0, 20, 40];
/** The fictional chart's wind notes. */
export const WIND_NOTE = { headPer: 10, headPct: 10, tailPer: 2, tailPct: 10 };
/** Apply the wind note to a distance: headwind subtracts 10% per 10 knots; tailwind adds 10% per 2 knots. */
export function windCorrected(dist, headwind) {
  if (headwind >= 0) return r5(dist * (1 - WIND_NOTE.headPct / 100 * headwind / WIND_NOTE.headPer));
  return r5(dist * (1 + WIND_NOTE.tailPct / 100 * -headwind / WIND_NOTE.tailPer));
}
