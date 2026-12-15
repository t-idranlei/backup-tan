const aiService = require("../services/aiService");
const { extractCvText, CvTextError } = require("../services/cvTextService");
const { Mrf, Interview, Application } = require("../models");
const auditService = require("../services/auditService");

// Open positions the AI may suggest: one entry per position name, with the
// campaigns and shifts of its approved MRFs so the AI can judge the fit.
async function openPositions() {
  const mrfs = await Mrf.findAll({
    where: { status: "Approved" },
    attributes: ["position_name", "campaign", "shift"],
  });
  const byName = new Map();
  for (const m of mrfs) {
    if (!m.position_name) continue;
    const p = byName.get(m.position_name) || {
      name: m.position_name,
      campaigns: new Set(),
      shifts: new Set(),
    };
    if (m.campaign) p.campaigns.add(m.campaign);
    if (m.shift) p.shifts.add(m.shift);
    byName.set(m.position_name, p);
  }
  return [...byName.values()].map((p) => ({
    name: p.name,
    campaigns: [...p.campaigns],
    shifts: [...p.shifts],
  }));
}

async function parseCv(req, res) {
  if (!req.file) {
    return res.status(400).json({ error: "CV file is required" });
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
    console.error("[parse-cv]", err.message);
    res.status(err.status || 500).json({ error: err.message });
  }
}

// Card 25: summarize one interview from pasted notes or a transcript.
// The pasted text is sent to Claude and NOT stored; only the summary is saved.
async function summarizeInterview(req, res) {
  const notes = typeof req.body.notes === "string" ? req.body.notes.trim() : "";
  if (notes.length < 30) {
    return res.status(400).json({ error: "Paste the interview notes or transcript first (at least a few sentences)." });
  }

  try {
    const interview = await Interview.findByPk(req.params.id, {
      include: [
        {
          model: Application,
          as: "application",
          include: [{ model: Mrf, as: "mrf", attributes: ["position_name"] }],
        },
      ],
    });
    if (!interview) return res.status(404).json({ error: "Interview not found" });
    if (req.siteScope && interview.application?.site_id !== req.siteScope) {
      return res.status(403).json({ error: "Forbidden: site scope" });
    }

    const summary = await aiService.summarizeInterview({
      notes,
      remarks: interview.remarks,
      position: interview.application?.mrf?.position_name,
      interviewType: interview.type,
    });

    const oldRecommendation = interview.ai_summary?.recommendation ?? null;
    interview.ai_summary = summary;
    interview.ai_summary_at = new Date();
    interview.ai_summary_by = req.user.id;
    await interview.save();

    await auditService.log({
      userId: req.user.id,
      action: "ai_summarize_interview",
      entityType: "Interview",
      entityId: interview.id,
      oldValue: oldRecommendation ? { recommendation: oldRecommendation } : null,
      newValue: { recommendation: summary.recommendation, notes_chars: notes.length },
      req,
    });

    const { application, ...data } = interview.toJSON();
    res.json({ data });
  } catch (err) {
    console.error("[summarize-interview]", err.message);
    res.status(err.status || 500).json({ error: err.message });
  }
}

module.exports = { parseCv, summarizeInterview };
