const {
  Application,
  Applicant,
  Mrf,
  Site,
  Interview,
  JobOffer,
  Document201,
  DocumentType,
} = require("../models");
const auditService = require("../services/auditService");
const { generateIcs } = require("../utils/ics");

async function listByMrf(req, res) {
  try {
    const mrf = await Mrf.findByPk(req.params.mrfId);
    if (!mrf) return res.status(404).json({ error: "MRF not found" });

    if (req.siteScope && mrf.site_id !== req.siteScope) {
      return res.status(403).json({ error: "Forbidden: site scope" });
    }

    const where = { mrf_id: req.params.mrfId };
    if (req.query.stage) where.stage = req.query.stage;
    if (req.query.outcome) where.outcome = req.query.outcome;

    const applications = await Application.findAll({
      where,
      include: [
        { model: Applicant, as: "applicant" },
        { model: Site, as: "site" },
        { model: JobOffer, as: "job_offer", attributes: ["accepted_at"] },
        { model: Document201, as: "documents", attributes: ["status"] },
      ],
      order: [["stage_entered_at", "DESC"]],
    });

    res.json({ data: applications });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function get(req, res) {
  try {
    const application = await Application.findByPk(req.params.id, {
      include: [
        { model: Applicant, as: "applicant" },
        { model: Mrf, as: "mrf" },
        { model: Site, as: "site" },
        { model: Interview, as: "interviews" },
        { model: JobOffer, as: "job_offer" },
      ],
    });

    if (!application)
      return res.status(404).json({ error: "Application not found" });

    if (req.siteScope && application.site_id !== req.siteScope) {
      return res.status(403).json({ error: "Forbidden: site scope" });
    }

    res.json({ data: application });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function advanceStage(req, res) {
  try {
    const application = await Application.findByPk(req.params.id);
    if (!application)
      return res.status(404).json({ error: "Application not found" });

    if (req.siteScope && application.site_id !== req.siteScope) {
      return res.status(403).json({ error: "Forbidden: site scope" });
    }

    const oldStage = application.stage;
    const { stage } = req.body;

    const validStages = [
      "pooled",
      "initial_interview",
      "final_interview",
      "job_offer",
      "ready_to_endorse",
    ];
    if (!validStages.includes(stage)) {
      return res.status(400).json({ error: "Invalid stage" });
    }

    application.stage = stage;
    application.stage_entered_at = new Date();
    if (["final_interview", "job_offer", "ready_to_endorse"].includes(stage)) {
      application.counts_toward_mrf = true;
    }
    await application.save();

    await auditService.log({
      userId: req.user.id,
      action: "advance_stage",
      entityType: "Application",
      entityId: application.id,
      oldValue: { stage: oldStage },
      newValue: { stage: application.stage },
      req,
    });

    res.json({ data: application });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function release(req, res) {
  try {
    const application = await Application.findByPk(req.params.id);
    if (!application)
      return res.status(404).json({ error: "Application not found" });

    if (req.siteScope && application.site_id !== req.siteScope) {
      return res.status(403).json({ error: "Forbidden: site scope" });
    }

    const { outcome, reason } = req.body;
    const validOutcomes = [
      "withdrawn",
      "not_passed",
      "declined",
      "moved",
      "reserve",
    ];
    if (!validOutcomes.includes(outcome)) {
      return res.status(400).json({ error: "Invalid outcome" });
    }

    const oldOutcome = application.outcome;
    application.outcome = outcome;
    application.released_at = new Date();
    application.release_reason = reason || null;
    await application.save();

    await auditService.log({
      userId: req.user.id,
      action: "release_application",
      entityType: "Application",
      entityId: application.id,
      oldValue: { outcome: oldOutcome },
      newValue: { outcome, reason },
      req,
    });

    res.json({ data: application });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function getIcs(req, res) {
  try {
    const app = await Application.findByPk(req.params.id, {
      include: [
        { model: Applicant, as: "applicant" },
        { model: Mrf, as: "mrf", include: [{ model: Site, as: "site" }] },
        { model: Interview, as: "interviews" },
      ],
    });

    if (!app) return res.status(404).json({ error: "Application not found" });

    if (req.siteScope && app.site_id !== req.siteScope) {
      return res.status(403).json({ error: "Forbidden: site scope" });
    }

    // Earliest pending interview that has a schedule
    const interview = (app.interviews || [])
      .filter((i) => i.scheduled_at && i.result === "pending")
      .sort((a, b) => new Date(a.scheduled_at) - new Date(b.scheduled_at))[0];
    if (!interview) {
      return res.status(404).json({ error: "No pending interview scheduled" });
    }

    const start = new Date(interview.scheduled_at);
    const end = new Date(start.getTime() + 60 * 60 * 1000); // 1 hour duration

    const icsContent = generateIcs({
      title: `${interview.type === "initial" ? "Initial" : "Final"} Interview · ${app.mrf?.position_name || "Position"}`,
      description: `Applicant: ${app.applicant?.first_name} ${app.applicant?.last_name}\nMRF: ${app.mrf?.mrf_number}\nInterviewer: ${interview.interviewer || "TBD"}`,
      location: app.mrf?.site?.name || "TBD",
      start,
      end,
      uid: `equitrack-interview-${interview.id}@equicomservices.com`,
    });

    res.setHeader("Content-Type", "text/calendar; charset=utf-8");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="interview-${app.applicant?.last_name || "applicant"}.ics"`,
    );
    res.send(icsContent);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function scheduleInterview(req, res) {
  try {
    const { id } = req.params;
    const { type, scheduled_at, interviewer, notes } = req.body; // type: 'initial' or 'final'

    const app = await Application.findByPk(id);
    if (!app) return res.status(404).json({ error: "Application not found" });

    if (req.siteScope && app.site_id !== req.siteScope) {
      return res.status(403).json({ error: "Forbidden: site scope" });
    }

    // Check kung existing na yung interview (para hindi mag-duplicate)
    let interview = await Interview.findOne({
      where: { application_id: app.id, type }
    });

    if (interview) {
      // Update kung meron na
      interview.scheduled_at = scheduled_at;
      interview.interviewer = interviewer;
      interview.notes = notes;
      interview.result = 'pending'; // Reset to pending kung ni-reschedule
      await interview.save();
    } else {
      // Create bago
      interview = await Interview.create({
        application_id: app.id,
        type,
        result: 'pending',
        scheduled_at,
        interviewer,
        notes
      });
    }

    // Advance stage automatically kung pooled pa
    if (app.stage === 'pooled' && type === 'initial') {
      app.stage = 'initial_interview';
      app.stage_entered_at = new Date();
      await app.save();
    }

    await auditService.log({
      userId: req.user.id,
      action: "schedule_interview",
      entityType: "Interview",
      entityId: interview.id,
      newValue: { type, scheduled_at, interviewer },
      req,
    });

    res.json({ data: interview });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

module.exports = { listByMrf, get, advanceStage, release, getIcs, scheduleInterview };
