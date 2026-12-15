const OpenAI = require('openai');
const { splitName, normalizeMobile, normalizeEmail, normalizeCity, matchPosition } = require('../utils/cvFields');

const aiClient = new OpenAI({
  baseURL: process.env.OLLAMA_BASE_URL || 'http://host.docker.internal:11434/v1',
  apiKey: 'ollama', // Ollama ignores the key, but the SDK requires one
});

const MODEL = process.env.AI_MODEL || 'llama3.2';

// Ollama's default context is small and it drops the START of an overlong prompt,
// which is where the name and contact details are. Long CVs are cut from the end instead.
const MAX_CV_CHARS = 7000;

const SYSTEM_PROMPT = `You read CVs/resumes of Filipino job applicants and reply with one JSON object only.

Fields:
- "full_name": the applicant's name copied EXACTLY as written on the CV: same words, same order, same commas.
  It is usually the first line or after "Name:". Leave out titles (Mr., Ms., Engr.). Never use a reference's or employer's name.
- "first_name", "middle_name", "last_name": your best split of full_name. Filipino order is First Middle Last.
  The middle name is the mother's maiden surname. Surnames can have particles (Dela Cruz, De los Santos, San Juan).
  If written "LAST, First Middle", the part before the comma is the last name. Never repeat the last name in middle_name.
- "mobile": the applicant's own mobile number as written.
- "email": the applicant's own email address.
- "city": city or municipality of the applicant's current address only (e.g. "Caloocan City", "Bacoor").
- "suggested_position": exactly one name copied from OPEN POSITIONS that best fits the work experience, or "NONE" if nothing fits.
- "reasoning": one sentence on why that position fits, citing their actual experience.

Use "" for anything the CV does not show. Do not invent data.`;

function describePositions(positions) {
  if (!positions.length) return '(none open right now, answer "NONE")';
  return positions
    .map((p) => {
      const extra = [p.campaigns.length && `campaigns: ${p.campaigns.join(', ')}`, p.shifts.length && `shifts: ${p.shifts.join(', ')}`]
        .filter(Boolean)
        .join('; ');
      return `- ${p.name}${extra ? ` (${extra})` : ''}`;
    })
    .join('\n');
}

function parseJson(content) {
  const cleaned = String(content || '').replace(/```(?:json)?/g, '').trim();
  const start = cleaned.indexOf('{');
  const end = cleaned.lastIndexOf('}');
  return JSON.parse(cleaned.slice(start, end + 1));
}

/**
 * Reads CV text and returns form-ready fields plus a suggested open position.
 * @param {string} text  plain text of the CV (any source format)
 * @param {{name: string, campaigns: string[], shifts: string[]}[]} positions  open MRF positions
 */
async function parseCv(text, positions = []) {
  const cvText = text.length > MAX_CV_CHARS ? text.slice(0, MAX_CV_CHARS) : text;

  let data;
  try {
    const response = await aiClient.chat.completions.create({
      model: MODEL,
      temperature: 0.1,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: `OPEN POSITIONS:\n${describePositions(positions)}\n\nCV TEXT:\n---\n${cvText}\n---` },
      ],
    });
    data = parseJson(response.choices[0].message.content);
  } catch (error) {
    console.error('[aiService] Failed to parse CV:', error);
    throw new Error(`AI parsing failed: ${error.message}`);
  }

  const suggested = matchPosition(data.suggested_position, positions.map((p) => p.name));
  return {
    ...splitName(data.full_name, data),
    mobile: normalizeMobile(data.mobile, text),
    email: normalizeEmail(data.email, text),
    city: normalizeCity(data.city),
    suggested_position: suggested,
    reasoning: suggested
      ? String(data.reasoning || '').trim()
      : 'None of the open MRF positions match this applicant\'s experience.',
  };
}

module.exports = { parseCv };
