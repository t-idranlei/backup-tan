// Rules that turn the AI's raw CV answer into clean form values.
// The AI only copies what it sees; splitting and formatting happen here, so the
// result is the same whatever the CV layout or file type.

// Words that belong to the surname that follows them: Dela Cruz, De los Santos, San Juan.
const PARTICLES = new Set([
  'de', 'del', 'dela', 'delos', 'della', 'di', 'da', 'das', 'dos', 'des', 'du',
  'la', 'las', 'los', 'le', 'san', 'santa', 'santo', 'sta', 'sto', 'van', 'von', 'der', 'den',
]);
const SUFFIXES = new Set(['jr', 'sr', 'ii', 'iii', 'iv']);
const POSTNOMINALS = new Set(['rn', 'cpa', 'lpt', 'rpm', 'mba', 'phd', 'md', 'ree', 'ece', 'cpe']);
const HONORIFICS = new Set(['mr', 'mrs', 'ms', 'miss', 'dr', 'engr', 'atty', 'arch', 'prof']);

const key = (t) => String(t).toLowerCase().replace(/\./g, '');
const words = (s) => String(s || '').replace(/,/g, ' ').split(/\s+/).filter(Boolean);
const isInitial = (t) => /^\p{L}\.?$/u.test(t);

// "VILLANUEVA" -> "Villanueva", "O'NEIL" -> "O'Neil", "JEAN-PAUL" -> "Jean-Paul".
// Mixed-case words are left alone ("dela Cruz" stays as the applicant wrote it).
function fixCase(token, forceTitle) {
  if (/^(ii|iii|iv)$/i.test(token)) return token.toUpperCase();
  const shouting = token === token.toUpperCase() && /\p{L}{2,}/u.test(token);
  if (!shouting && !forceTitle) return token;
  return token.toLowerCase().replace(/(^|[-'’])(\p{L})/gu, (_, sep, ch) => sep + ch.toUpperCase());
}

// Last token is the surname; particles in front of it join it.
function takeSurname(tokens, minLeft) {
  let start = tokens.length - 1;
  while (start > minLeft && PARTICLES.has(key(tokens[start - 1]))) start -= 1;
  return start;
}

/**
 * Splits a Filipino full name into first / middle / last.
 * Handles "First Middle Last", "LAST, First Middle", middle initials, surname
 * particles, Jr./III suffixes, titles (Engr., Ms.) and ALL CAPS names.
 * `guess` is the AI's own split, used only to settle "Joshua Miguel Tan"
 * (two given names, or a middle name?), which the text alone cannot answer.
 */
function splitName(fullName, guess = {}) {
  let raw = String(fullName || '').replace(/^\s*(full\s*)?name\s*[:\-]\s*/i, '').replace(/\s+/g, ' ').trim();
  const fromGuess = [guess.first_name, guess.middle_name, guess.last_name].filter(Boolean).join(' ');
  if (words(raw).length < 2 && words(fromGuess).length > words(raw).length) raw = fromGuess;
  const forceTitle = raw === raw.toLowerCase();

  let surname;
  let given;
  const suffix = [];

  const comma = raw.indexOf(',');
  const afterComma = comma === -1 ? [] : words(raw.slice(comma + 1));
  const commaIsSuffix = afterComma.length > 0 && afterComma.every((t) => SUFFIXES.has(key(t)) || POSTNOMINALS.has(key(t)));

  if (comma !== -1 && !commaIsSuffix) {
    // "TAN, Joshua Miguel B."
    surname = words(raw.slice(0, comma));
    given = afterComma.filter((t) => !HONORIFICS.has(key(t)));
    for (const list of [surname, given]) {
      while (list.length > 1 && SUFFIXES.has(key(list[list.length - 1]))) suffix.unshift(list.pop());
    }
  } else {
    // "Engr. Juan Santos Dela Cruz Jr." / "Maria Santos, RN"
    let t = words(commaIsSuffix ? raw.slice(0, comma) : raw);
    if (commaIsSuffix) suffix.push(...afterComma.filter((w) => SUFFIXES.has(key(w))));
    while (t.length > 1 && HONORIFICS.has(key(t[0]))) t.shift();
    while (t.length > 1 && (SUFFIXES.has(key(t[t.length - 1])) || POSTNOMINALS.has(key(t[t.length - 1])))) {
      const w = t.pop();
      if (SUFFIXES.has(key(w))) suffix.unshift(w);
    }
    // The AI sometimes repeats the surname ("Reyes Villanueva Villanueva").
    t = t.filter((w, i) => i === 0 || key(w) !== key(t[i - 1]));
    if (t.length === 1) {
      surname = [];
      given = t;
    } else {
      const start = takeSurname(t, 1);
      surname = t.slice(start);
      given = t.slice(0, start);
    }
  }

  // Given tokens -> first name + middle name.
  let middle = [];
  if (given.length >= 2) {
    const last = given[given.length - 1];
    const guessMid = words(guess.middle_name).map(key);
    const tail = (n) => given.slice(-n).map(key).join(' ');
    if (isInitial(last)) {
      middle = [last]; // "Joshua Miguel B."
    } else if (guessMid.length && guessMid.length < given.length && tail(guessMid.length) === guessMid.join(' ')) {
      middle = given.slice(-guessMid.length); // AI's middle name sits right before the surname
    } else if (!guessMid.length && guess.first_name && given.length === 2) {
      middle = []; // "Joshua Miguel Tan": AI read both as given names
    } else {
      middle = given.slice(takeSurname(given, 1)); // middle name is itself a surname
    }
  }
  const first = given.slice(0, given.length - middle.length);

  const join = (list) => list.map((t) => fixCase(t, forceTitle)).join(' ');
  return {
    first_name: join(first),
    middle_name: join(middle),
    last_name: join([...surname, ...suffix]),
  };
}

// Any PH mobile format -> 09XXXXXXXXX, or '' if it is not one.
function toPhMobile(value) {
  let d = String(value || '').replace(/\D/g, '');
  if (d.length === 12 && d.startsWith('639')) d = `0${d.slice(2)}`;
  else if (d.length === 10 && d.startsWith('9')) d = `0${d}`;
  return /^09\d{9}$/.test(d) ? d : '';
}

function normalizeMobile(aiValue, text) {
  const direct = toPhMobile(aiValue);
  if (direct) return direct;
  const found = text.match(/(?:\+?63|0)?[\s.\-()]*9\d{2}[\s.\-()]*\d{3}[\s.\-()]*\d{4}/g) || [];
  for (const m of found) {
    const v = toPhMobile(m);
    if (v) return v;
  }
  return '';
}

const EMAIL_RE = /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/gi;

// Trust the AI's email only if it really is in the CV; otherwise take the first one in the text.
function normalizeEmail(aiValue, text) {
  const ai = String(aiValue || '').trim().toLowerCase();
  const inText = (text.match(EMAIL_RE) || []).map((e) => e.toLowerCase());
  if (ai && inText.includes(ai)) return ai;
  return inText[0] || '';
}

function normalizeCity(aiValue) {
  const city = String(aiValue || '').replace(/\s+/g, ' ').trim();
  return city.split(' ').map((t) => fixCase(t, false)).join(' ');
}

/**
 * Maps the AI's suggestion onto one exact open position name, or '' if none fits.
 * Accepts exact names, acronyms both ways (CSR <-> Customer Service Representative)
 * and a partial name only when it points to a single position.
 */
function matchPosition(suggested, positions) {
  const norm = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const acronym = (s) => norm(s).split(' ').map((w) => w[0]).join('');
  const s = norm(suggested);
  if (!s || s === 'none' || !positions.length) return '';

  const exact = positions.find((p) => norm(p) === s);
  if (exact) return exact;
  const byAcronym = positions.find((p) => acronym(p) === s.replace(/ /g, '') || acronym(suggested) === norm(p).replace(/ /g, ''));
  if (byAcronym) return byAcronym;
  const partial = positions.filter((p) => norm(p).includes(s) || s.includes(norm(p)));
  return partial.length === 1 ? partial[0] : '';
}

module.exports = { splitName, normalizeMobile, normalizeEmail, normalizeCity, matchPosition, toPhMobile };
