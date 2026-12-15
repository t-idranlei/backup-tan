/**
 * Generate a username from a full name.
 * Format: firstInitial + fullLastName (all words after first name),
 *         lowercase, letters only, no spaces.
 *
 * Strips suffixes like "Jr.", "Sr.", "II", "III", "IV" from the name.
 *
 * Examples:
 *   "Hughie Campbell"       -> "hcampbell"
 *   "Maria Dela Cruz"       -> "mdelacruz"
 *   "Juan Dela Cruz"        -> "jdelacruz"
 *   "Jose Rizal Jr."        -> "jrizal"
 *   "Juan Dela Cruz Sr."    -> "jdelacruz"
 *   "Juan Dela Cruz III"    -> "jdelacruz"
 */
function generateUsername(fullName) {
  if (!fullName || typeof fullName !== 'string') {
    return null;
  }

  // Strip common suffixes
  const suffixPattern = /\b(jr\.?|sr\.?|ii|iii|iv|v)\.?$/i;
  const cleaned = fullName.trim().replace(suffixPattern, '').trim();

  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length < 2) {
    return null;
  }

  const firstInitial = parts[0][0].toLowerCase();
  const lastName = parts
    .slice(1)
    .join('')
    .toLowerCase()
    .replace(/[^a-z]/g, '');

  if (!firstInitial || !lastName) {
    return null;
  }

  return firstInitial + lastName;
}

module.exports = { generateUsername };