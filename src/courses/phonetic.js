// Course 1: the radiotelephony spelling alphabet and aviation numbers.
// Facts follow the FAA Aeronautical Information Manual 4-2-7 (phonetic
// alphabet), 4-2-8 (figures), 4-2-9 (altitudes and flight levels), 4-2-10
// (directions), the Pilot/Controller Glossary and the ICAO Annex 10 Volume II
// alphabet table. The FAA says "point" in US frequencies; ICAO says
// "decimal". This course says "decimal" and accepts either. Wording is our own.

export const LETTERS = [
  ['A', 'alfa', 'Alfa', 'AL-fah', 'Written ALFA (not alpha) so speakers of every language say "al".'],
  ['B', 'bravo', 'Bravo', 'BRAH-voh'],
  ['C', 'charlie', 'Charlie', 'CHAR-lee or SHAR-lee'],
  ['D', 'delta', 'Delta', 'DELL-tah'],
  ['E', 'echo', 'Echo', 'ECK-oh'],
  ['F', 'foxtrot', 'Foxtrot', 'FOKS-trot'],
  ['G', 'golf', 'Golf', 'GOLF'],
  ['H', 'hotel', 'Hotel', 'hoh-TELL'],
  ['I', 'india', 'India', 'IN-dee-ah'],
  ['J', 'juliett', 'Juliett', 'JEW-lee-ett', 'Written JULIETT (two Ts) so the final T is not dropped.'],
  ['K', 'kilo', 'Kilo', 'KEY-loh'],
  ['L', 'lima', 'Lima', 'LEE-mah'],
  ['M', 'mike', 'Mike', 'MIKE'],
  ['N', 'november', 'November', 'no-VEM-ber', 'US aircraft registrations start with N, so callsigns begin "November".'],
  ['O', 'oscar', 'Oscar', 'OSS-cah'],
  ['P', 'papa', 'Papa', 'pah-PAH'],
  ['Q', 'quebec', 'Quebec', 'keh-BECK'],
  ['R', 'romeo', 'Romeo', 'ROW-me-oh'],
  ['S', 'sierra', 'Sierra', 'see-AIR-rah'],
  ['T', 'tango', 'Tango', 'TANG-go'],
  ['U', 'uniform', 'Uniform', 'YOU-nee-form'],
  ['V', 'victor', 'Victor', 'VIK-tah'],
  ['W', 'whiskey', 'Whiskey', 'WISS-key'],
  ['X', 'xray', 'X-ray', 'ECKS-ray'],
  ['Y', 'yankee', 'Yankee', 'YANG-key'],
  ['Z', 'zulu', 'Zulu', 'ZOO-loo']
].map(([ch, token, word, say, note]) => ({ id: ch, kind: 'letter', token, word, say, note: note || '' }));

export const DIGITS = [
  ['0', 'Zero', 'ZEE-ro'],
  ['1', 'One', 'WUN'],
  ['2', 'Two', 'TOO'],
  ['3', 'Tree', 'TREE', 'Said "tree", not "three", because "th" is hard to hear over a radio.'],
  ['4', 'Four', 'FOW-er', 'Stretched to two beats so it is not mistaken for "for".'],
  ['5', 'Five', 'FIFE', 'Said "fife" so it cannot be heard as "nine".'],
  ['6', 'Six', 'SIX'],
  ['7', 'Seven', 'SEV-en'],
  ['8', 'Eight', 'AIT'],
  ['9', 'Nine', 'NIN-er', 'Said "niner" so it cannot be heard as "five" (or the German "nein").']
].map(([ch, word, say, note]) => ({ id: ch, kind: 'digit', token: ch, word, say, note: note || '' }));

export const ITEMS = [...LETTERS, ...DIGITS];
const BY_ID = new Map(ITEMS.map((i) => [i.id, i]));
const BY_TOKEN = new Map(ITEMS.map((i) => [i.token, i]));

// Words that are spoken but are not graded items of their own.
export const EXTRA_TOKENS = ['decimal', 'thousand', 'hundred', 'heading', 'squawk', 'flight', 'level'];
export const ALL_TOKENS = [...ITEMS.map((i) => i.token), ...EXTRA_TOKENS];

// How each token reads on screen when spelled out.
const SPOKEN_WORD = {
  0: 'zero', 1: 'one', 2: 'two', 3: 'tree', 4: 'fower', 5: 'fife', 6: 'six', 7: 'seven', 8: 'eight', 9: 'niner',
  decimal: 'decimal', thousand: 'thousand', hundred: 'hundred', heading: 'heading', squawk: 'squawk',
  flight: 'flight', level: 'level'
};
export function spokenWord(token) {
  const item = BY_TOKEN.get(token);
  if (item && item.kind === 'letter') return item.word;
  return SPOKEN_WORD[token] ?? token;
}
export function spokenText(tokens) {
  return tokens.map(spokenWord).join(' ');
}
export function itemForToken(token) {
  return BY_TOKEN.get(token) || null;
}
export function itemById(id) {
  return BY_ID.get(id) || null;
}
export function tokenForChar(ch) {
  const item = BY_ID.get(String(ch).toUpperCase());
  return item ? item.token : null;
}

// Pairs that sound alike or that learners often mix up. Used for
// multiple-choice distractors and in feedback hints.
export const CONFUSABLE = {
  B: ['D', 'P', 'V', 'E'], C: ['Z', 'G', 'S'], D: ['B', 'T', 'E'], E: ['I', 'B', 'D'], F: ['S', 'X'],
  G: ['J', 'C', 'Z'], H: ['A', 'K'], I: ['E', 'Y'], J: ['G', 'K'], K: ['Q', 'C'], L: ['R', 'M'],
  M: ['N', 'L'], N: ['M', 'L'], O: ['U', 'Q'], P: ['B', 'T'], Q: ['K', 'U'], R: ['L', 'A'],
  S: ['F', 'X', 'C'], T: ['D', 'P'], U: ['Q', 'O'], V: ['B', 'Z'], W: ['V', 'U'], X: ['S', 'F'],
  Y: ['I', 'J'], Z: ['C', 'V'], A: ['H', 'K'],
  0: ['8', '6'], 1: ['7', '9'], 2: ['3', '8'], 3: ['2', '8'], 4: ['1', '0'], 5: ['9', '1'],
  6: ['8', '0'], 7: ['1', '9'], 8: ['0', '2'], 9: ['5', '1']
};

const pickFrom = (rng, list) => list[Math.floor(rng() * list.length)];

// --- Prompt generators -------------------------------------------------
// Each returns {kind, display, tokens, items, alternatives?, label}.
// tokens: spoken order. items: graded item ids. alternatives: extra token
// sequences that also count as correct (for example "12500" for an altitude).

export function singleLetter(item) {
  return { kind: 'letter', label: 'Letter', display: item.id, tokens: [item.token], items: [item.id] };
}

export function singleDigit(item) {
  return { kind: 'digit', label: 'Number', display: item.id, tokens: [item.token], items: [item.id] };
}

// A short mixed string of letters and digits, e.g. "K7Q".
export function shortString(rng, pick, length = 3) {
  const chars = [];
  for (let i = 0; i < length; i++) chars.push(pick().id);
  return fromChars('string', 'Letters and numbers', chars.join(''));
}

function fromChars(kind, label, text) {
  const chars = [...text];
  return {
    kind, label, display: text,
    tokens: chars.map(tokenForChar),
    items: chars
  };
}

// US civil registration: N, then 1-5 characters. The first is a digit 1-9,
// then digits, ending with at most two letters. I and O are never used.
const REG_LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
export function callsign(rng, pick) {
  const nLetters = Math.floor(rng() * 3); // 0, 1 or 2 trailing letters
  const maxDigits = 5 - nLetters;
  const nDigits = 1 + Math.floor(rng() * maxDigits);
  let body = String(1 + Math.floor(rng() * 9));
  for (let i = 1; i < nDigits; i++) body += String(Math.floor(rng() * 10));
  for (let i = 0; i < nLetters; i++) {
    // Lean on weak letters when the scheduler offers one that is allowed.
    const want = pick ? pick('letter').id : null;
    body += want && REG_LETTERS.includes(want) ? want : pickFrom(rng, [...REG_LETTERS]);
  }
  const text = 'N' + body;
  return fromChars('callsign', 'Callsign', text);
}

export function isValidNNumber(text) {
  return /^N[1-9](?:[0-9]{0,4}|[0-9]{0,3}[A-HJ-NP-Z]|[0-9]{0,2}[A-HJ-NP-Z]{2})$/.test(text);
}

// VHF airband voice frequency 118.000-136.975 MHz. Spoken digit by digit with
// "decimal"; trailing zeros after the decimal are left out, but at least one
// digit follows it ("one two one decimal five", "one one niner decimal two
// two five").
export function frequency(rng) {
  const steps = Math.floor(rng() * ((136.975 - 118) / 0.025 + 1));
  const khz = 118000 + steps * 25;
  const mhz = Math.floor(khz / 1000);
  let frac = String(khz % 1000).padStart(3, '0').replace(/0+$/, '');
  if (frac === '') frac = '0';
  const text = `${mhz}.${frac}`;
  const tokens = [...String(mhz)].map(tokenForChar).concat(['decimal'], [...frac].map(tokenForChar));
  const items = [...String(mhz), ...frac];
  const full = `${mhz}.${String(khz % 1000).padStart(3, '0')}`;
  return {
    kind: 'frequency', label: 'Frequency', display: text, tokens, items,
    alternatives: [[...full].map((c) => (c === '.' ? 'decimal' : tokenForChar(c)))]
  };
}

// Magnetic heading 005-360 in 5 degree steps, always three digits.
export function heading(rng) {
  const deg = 5 * (1 + Math.floor(rng() * 72));
  const text = String(deg).padStart(3, '0');
  const digits = [...text].map(tokenForChar);
  return {
    kind: 'heading', label: 'Heading', display: `heading ${text}`, tokens: ['heading', ...digits],
    items: [...text], alternatives: [digits]
  };
}

// Altitudes below 18,000 ft use thousand/hundred; at and above 18,000 ft
// they are flight levels spoken digit by digit.
export function altitude(rng) {
  if (rng() < 0.3) {
    const fl = 180 + 10 * Math.floor(rng() * 23); // FL180-FL400
    const text = String(fl);
    const digits = [...text].map(tokenForChar);
    return {
      kind: 'altitude', label: 'Flight level', display: `FL${text}`, tokens: ['flight', 'level', ...digits],
      items: [...text], alternatives: [digits]
    };
  }
  const feet = 500 * (2 + Math.floor(rng() * 34)); // 1,000-17,500 ft
  const thousands = Math.floor(feet / 1000);
  const hundreds = (feet % 1000) / 100;
  const tokens = [...String(thousands)].map(tokenForChar).concat(['thousand']);
  const items = [...String(thousands)];
  if (hundreds) {
    tokens.push(tokenForChar(String(hundreds)), 'hundred');
    items.push(String(hundreds));
  }
  return {
    kind: 'altitude', label: 'Altitude', display: feet.toLocaleString('en-US'), tokens, items,
    alternatives: [[...String(feet)].map(tokenForChar)]
  };
}

// Transponder code: four digits, each 0-7.
export function squawk(rng) {
  let text = '';
  for (let i = 0; i < 4; i++) text += String(Math.floor(rng() * 8));
  const digits = [...text].map(tokenForChar);
  return {
    kind: 'squawk', label: 'Squawk code', display: `squawk ${text}`, tokens: ['squawk', ...digits],
    items: [...text], alternatives: [digits]
  };
}

// --- Levels -----------------------------------------------------------
// Each level unlocks when the learner's mastery of its pool reaches `unlock`.

export const LEVELS = [
  { id: 'letters', title: 'Single letters', pool: 'letter', unlock: 0, make: (ctx) => singleLetter(ctx.pick('letter')) },
  { id: 'digits', title: 'Numbers', pool: 'digit', unlock: 0, make: (ctx) => singleDigit(ctx.pick('digit')) },
  { id: 'strings', title: 'Short strings', pool: 'any', unlock: 0.35,
    make: (ctx) => shortString(ctx.rng, () => ctx.pick('any'), 2 + Math.round(ctx.difficulty * 2)) },
  { id: 'callsigns', title: 'Callsigns', pool: 'any', unlock: 0.45, make: (ctx) => callsign(ctx.rng, ctx.pick) },
  { id: 'frequencies', title: 'Frequencies', pool: 'digit', unlock: 0.5, make: (ctx) => frequency(ctx.rng) },
  { id: 'numbers', title: 'Headings, altitudes, squawks', pool: 'digit', unlock: 0.55,
    make: (ctx) => pickFrom(ctx.rng, [heading, altitude, squawk])(ctx.rng) }
];

export const course = {
  id: 'phonetic',
  title: 'Phonetic alphabet and numbers',
  wordsMissingNote: 'Spell it out in words this time (for example "bravo", "niner").',
  speakNote: 'Say the radio word (fower) or the plain word (four); either counts.',
  placeholders: { listen: 'N123AB or November one two tree alfa bravo', word: 'For example N123AB', letter: 'For example November one two tree alfa bravo' },
  summary: 'Hear and say the radio spelling alphabet, numbers, callsigns, frequencies, headings, altitudes and squawk codes.',
  items: ITEMS,
  levels: LEVELS,
  tokens: ALL_TOKENS,
  confusable: CONFUSABLE,
  spokenWord,
  spokenText,
  itemForToken,
  itemById,
  tokenForChar,
  sources: [
    { title: 'FAA Aeronautical Information Manual, 4-2-7 to 4-2-10', url: 'https://www.faa.gov/air_traffic/publications/atpubs/aim_html/chap4_section_2.html' },
    { title: 'FAA Pilot/Controller Glossary', url: 'https://www.faa.gov/air_traffic/publications/atpubs/pcg_html/' },
    { title: 'ICAO alphabet table from Annex 10, Volume II (archived)', url: 'https://web.archive.org/web/20150320140711/http://www.icao.int/Pages/AlphabetRadiotelephony.aspx' },
    { title: 'ICAO, history of the spelling alphabet', url: 'https://icao.int/sites/default/files/postalhistory/annex_10_aeronautical_telecommunications.htm' }
  ]
};

export default course;
