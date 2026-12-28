// presets.js - ready-made dashboard configs. Copy one and change it, or use it as is:
//   mount(element, PRESETS['six-pack'])
// All of them are plain JSON-style objects, exactly what you would write yourself. They only name gauge types, so
// this file imports no gauge (with the core entry point, register the types a preset uses).

export const PRESETS = {
  // The classic "six pack" of a small airplane, in the standard order pilots learn:
  //   airspeed   attitude          altimeter
  //   turn coord heading indicator vertical speed
  'six-pack': {
    name: 'Six pack',
    size: { aspect: '3:2', maxWidth: 960 },
    columns: 3,
    rows: 2,
    gauges: ['airspeed', 'attitude', 'altimeter', 'turn-coordinator', 'heading', 'vertical-speed'],
  },

  // A small trainer panel: the six pack plus engine and fuel gauges on a third row.
  'trainer': {
    name: 'Trainer (six pack + engine)',
    size: { aspect: '4:3', maxWidth: 960 },
    columns: 4,
    rows: 3,
    gauges: [
      'airspeed', 'attitude', 'altimeter', 'clock',
      'turn-coordinator', 'heading', 'vertical-speed', 'tachometer',
      'fuel', 'oil', 'flaps',
    ],
  },

  // Compact: a big attitude indicator in the middle, the rest small around it.
  'compact': {
    name: 'Compact (big attitude)',
    size: { width: 560, height: 420 },
    columns: 4,
    rows: 3,
    gap: 8,
    padding: 8,
    gauges: [
      { type: 'attitude', cell: [2, 1], span: [2, 2] },
      { type: 'airspeed', cell: [1, 1] },
      { type: 'altimeter', cell: [4, 1] },
      { type: 'vertical-speed', cell: [4, 2] },
      { type: 'turn-coordinator', cell: [1, 2] },
      { type: 'heading', cell: [2, 3] },
      { type: 'clock', cell: [3, 3] },
      { type: 'tachometer', cell: [1, 3] },
      { type: 'fuel', cell: [4, 3] },
    ],
  },

  // One gauge, as big as the box. Handy for a phone, or a second screen showing just one instrument.
  'single': {
    name: 'Single gauge',
    size: { width: 420, height: 420 },
    columns: 1,
    rows: 1,
    gauges: ['attitude'],
  },

  // A long, low panel for a wide screen: everything in one row.
  'wide': {
    name: 'Wide panel (one row)',
    size: { aspect: '6:1' },
    columns: 9,
    rows: 1,
    gap: 6,
    padding: 8,
    gauges: ['airspeed', 'attitude', 'altimeter', 'turn-coordinator', 'heading', 'vertical-speed', 'tachometer', 'oil', 'fuel'],
  },

  // What a classic four-seat trainer typically had: the six pack in the standard "T" (attitude top middle, heading
  // under it, airspeed left, altimeter right), the magnetic compass (on real ones it sits on top of the glareshield),
  // a clock, one VOR, engine and electrical gauges, the ignition key and the switch row along the bottom.
  'classic-trainer': {
    name: 'Classic trainer (six pack)',
    size: { aspect: '5:4', maxWidth: 1000 },
    columns: 5,
    rows: 4,
    gap: 10,
    padding: 10,
    gauges: [
      { type: 'compass', cell: [1, 1] },
      { type: 'airspeed', cell: [2, 1] },
      { type: 'attitude', cell: [3, 1] },
      { type: 'altimeter', cell: [4, 1] },
      { type: 'clock', cell: [5, 1] },
      { type: 'suction', cell: [1, 2] },
      { type: 'turn-coordinator', cell: [2, 2] },
      { type: 'heading', cell: [3, 2] },
      { type: 'vertical-speed', cell: [4, 2] },
      { type: 'vor', cell: [5, 2] },
      { type: 'ammeter', cell: [1, 3] },
      { type: 'tachometer', cell: [2, 3] },
      { type: 'oil', cell: [3, 3] },
      { type: 'fuel', cell: [4, 3] },
      { type: 'magnetos', cell: [5, 3] },
      { type: 'switches', cell: [1, 4], span: [5, 1] },
    ],
  },

  // The same airplane modernized with a glass cockpit: the flight display (PFD) with the six pack in one picture,
  // the moving map (MFD) with the engine strip down its left side, the autopilot, small standby instruments plus
  // the compass in case the screens go dark, and along the bottom the switch row, the trim knobs and the key.
  'glass-trainer': {
    name: 'Glass trainer (PFD + MFD)',
    size: { aspect: '8:5', maxWidth: 1200 },
    columns: 6,
    rows: 5,
    gap: 8,
    padding: 8,
    gauges: [
      { type: 'pfd', cell: [1, 1], span: [3, 3] },
      { type: 'mfd', cell: [4, 1], span: [3, 3], options: { engineStrip: true } },
      { type: 'compass', cell: [1, 4] },
      { type: 'airspeed', cell: [2, 4] },
      { type: 'attitude', cell: [3, 4] },
      { type: 'altimeter', cell: [4, 4] },
      { type: 'autopilot', cell: [5, 4], span: [2, 1] },
      { type: 'switches', cell: [1, 5], span: [4, 1] },
      { type: 'trim', cell: [5, 5] },
      { type: 'magnetos', cell: [6, 5] },
    ],
  },
};
