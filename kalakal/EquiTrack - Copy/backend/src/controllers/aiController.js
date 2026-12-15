const aiService = require('../services/aiService');
const { extractCvText, CvTextError } = require('../services/cvTextService');
const { Mrf } = require('../models');

// Open positions the AI may suggest: one entry per position name, with the
// campaigns and shifts of its approved MRFs so the AI can judge the fit.
async function openPositions() {
  const mrfs = await Mrf.findAll({
    where: { status: 'Approved' },
    attributes: ['position_name', 'campaign', 'shift'],
  });
  const byName = new Map();
  for (const m of mrfs) {
    if (!m.position_name) continue;
    const p = byName.get(m.position_name) || { name: m.position_name, campaigns: new Set(), shifts: new Set() };
    if (m.campaign) p.campaigns.add(m.campaign);
    if (m.shift) p.shifts.add(m.shift);
    byName.set(m.position_name, p);
  }
  return [...byName.values()].map((p) => ({ name: p.name, campaigns: [...p.campaigns], shifts: [...p.shifts] }));
}

async function parseCv(req, res) {
  if (!req.file) {
    return res.status(400).json({ error: 'CV file is required' });
  }

  try {
    const { text } = await extractCvText(req.file.buffer);
    const positions = await openPositions();
    const parsedData = await aiService.parseCv(text, positions);
    res.json({ data: parsedData });
  } catch (err) {
    if (err instanceof CvTextError) {
      return res.status(400).json({ error: err.message });
    }
    console.error('[parse-cv]', err);
    res.status(500).json({ error: err.message });
  }
}

module.exports = { parseCv };
