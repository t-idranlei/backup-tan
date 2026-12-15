const {
  sequelize,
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
const emailService = require("../services/emailService");
const { generateIcs } = require("../utils/ics");
const {
  buildInviteEmail,
  interviewLocationText,
} = require("../services/interviewEmail");

const NEXT_STAGE = {
  pooled: "initial_interview",
  initial_interview: "final_interview",
  final_interview: "ready_to_endorse",
};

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
        { model: Interview, as: "interviews" },
        // { model: JobOffer, as: "job_offer", attributes: ["accepted_at"] },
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

    if (application.outcome !== "active") {
      return res
        .status(409)
        .json({ error: "Only active applications can be moved" });
    }
    const allowedNext = NEXT_STAGE[oldStage];
    if (!allowedNext) {
      return res.status(409).json({
        error: `Applications in ${oldStage} can't be moved from the board`,
      });
    }
    if (stage !== allowedNext) {
      return res
        .status(409)
        .json({ error: `Can only move forward to ${allowedNext}` });
    }

    application.stage = stage;
    application.stage_entered_at = new Date();
    if (["final_interview", "job_offer", "ready_to_endorse"].includes(stage)) {
      application.counts_toward_mrf = true;
    }
    await application.save();

    if (stage === "initial_interview" || stage === "final_interview") {
      const existingCount = await Document201.count({
        where: { application_id: application.id },
      });

      if (existingCount === 0) {
        const documentTypes = await DocumentType.findAll();
        await Document201.bulkCreate(
          documentTypes.map((dt) => ({
            application_id: application.id,
            document_type_id: dt.id,
            status: "missing",
          })),
        );
      }
    }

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
      location: interviewLocationText(app, interview),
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

// Runs after the booking is saved and is not awaited: a slow or failed email
// never fails or delays the booking. Problems only go to the API error log.
function emailInviteInBackground(applicationId, interview) {
  Application.findByPk(applicationId, {
    include: [
      { model: Applicant, as: "applicant" },
      { model: Mrf, as: "mrf", include: [{ model: Site, as: "site" }] },
    ],
  })
    .then((full) => {
      if (!full?.applicant?.email) {
        console.error(
          `[email] interview invite skipped: application ${applicationId} has no applicant email`,
        );
        return;
      }
      emailService.sendEmailInBackground(
        buildInviteEmail(full, interview),
        "interview invite",
      );
    })
    .catch((err) =>
      console.error(`[email] interview invite not sent: ${err.message}`),
    );
}

async function scheduleInterview(req, res) {
  try {
    const { id } = req.params;
    const { type, scheduled_at, interviewer, notes } = req.body; // type: 'initial' or 'final'

    // Onsite (at the MRF's site) or online through Google Meet, which needs the meeting link.
    const mode = req.body.mode || "onsite";
    if (!["onsite", "online"].includes(mode)) {
      return res
        .status(400)
        .json({ error: "Interview mode must be 'onsite' or 'online'" });
    }
    const meeting_link =
      mode === "online" ? String(req.body.meeting_link || "").trim() : null;
    if (mode === "online" && !/^https:\/\/\S+$/.test(meeting_link)) {
      return res.status(400).json({
        error:
          "A Google Meet link starting with https:// is required for an online interview",
      });
    }
    if (meeting_link && meeting_link.length > 500) {
      return res.status(400).json({ error: "The meeting link is too long" });
    }

    const app = await Application.findByPk(id);
    if (!app) return res.status(404).json({ error: "Application not found" });

    if (req.siteScope && app.site_id !== req.siteScope) {
      return res.status(403).json({ error: "Forbidden: site scope" });
    }

    if (!["initial", "final"].includes(type)) {
      return res
        .status(400)
        .json({ error: "Interview type must be 'initial' or 'final'" });
    }
    if (app.outcome !== "active") {
      return res
        .status(409)
        .json({ error: "Only active applications can be booked" });
    }
    if (type === "final" && app.stage !== "final_interview") {
      return res.status(409).json({
        error:
          "A final interview can only be booked in the Final Interview stage",
      });
    }

    // Check kung existing na yung interview (para hindi mag-duplicate)
    let interview = await Interview.findOne({
      where: { application_id: app.id, type },
    });

    if (interview) {
      interview.scheduled_at = scheduled_at;
      interview.interviewer = interviewer;
      interview.mode = mode;
      interview.meeting_link = meeting_link;
      interview.notes = notes;
      interview.result = "pending";
      interview.decided_at = null;
      interview.decided_by = null;
      await interview.save();
    } else {
      interview = await Interview.create({
        application_id: app.id,
        type,
        result: "pending",
        scheduled_at,
        interviewer,
        mode,
        meeting_link,
        notes,
      });
    }

    // if (!["initial", "final"].includes(type)) {
    //   return res
    //     .status(400)
    //     .json({ error: "Interview type must be 'initial' or 'final'" });
    // }
    // if (app.outcome !== "active") {
    //   return res
    //     .status(409)
    //     .json({ error: "Only active applications can be booked" });
    // }
    // if (type === "final" && app.stage !== "final_interview") {
    //   return res.status(409).json({
    //     error:
    //       "A final interview can only be booked in the Final Interview stage",
    //   });
    // }

    // Advance stage automatically kung pooled pa
    if (app.stage === "pooled" && type === "initial") {
      app.stage = "initial_interview";
      app.stage_entered_at = new Date();
      await app.save();
    }

    await auditService.log({
      userId: req.user.id,
      action: "schedule_interview",
      entityType: "Interview",
      entityId: interview.id,
      newValue: { type, scheduled_at, interviewer, mode, meeting_link },
      req,
    });

    if (interview.scheduled_at) emailInviteInBackground(app.id, interview);

    res.json({ data: interview });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function sendInterviewEmail(req, res) {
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

    const interview = (app.interviews || [])
      .filter((i) => i.scheduled_at && i.result === "pending")
      .sort((a, b) => new Date(a.scheduled_at) - new Date(b.scheduled_at))[0];

    if (!interview) {
      return res.status(400).json({ error: "No pending interview scheduled" });
    }
    if (!app.applicant?.email) {
      return res
        .status(400)
        .json({ error: "Applicant has no email address on file" });
    }

    await emailService.sendEmail(buildInviteEmail(app, interview));

    res.json({ message: `Interview email sent to ${app.applicant.email}` });
  } catch (err) {
    console.error("[send-interview-email]", err.message);
    res.status(500).json({ error: err.message });
  }
}

async function moveToMrf(req, res) {
  const transaction = await sequelize.transaction();
  try {
    const { mrf_id } = req.body;
    if (!mrf_id) {
      await transaction.rollback();
      return res.status(400).json({ error: "mrf_id is required" });
    }

    const app = await Application.findByPk(req.params.id, { transaction });
    if (!app) {
      await transaction.rollback();
      return res.status(404).json({ error: "Application not found" });
    }
    if (req.siteScope && app.site_id !== req.siteScope) {
      await transaction.rollback();
      return res.status(403).json({ error: "Forbidden: site scope" });
    }

    const newMrf = await Mrf.findByPk(mrf_id, { transaction });
    if (!newMrf) {
      await transaction.rollback();
      return res.status(404).json({ error: "MRF not found" });
    }
    if (req.siteScope && newMrf.site_id !== req.siteScope) {
      await transaction.rollback();
      return res.status(403).json({ error: "Forbidden: site scope" });
    }

    if (app.outcome !== "active") {
      await transaction.rollback();
      return res
        .status(409)
        .json({ error: "Only active applications can be moved" });
    }
    if (["endorsed", "hired"].includes(app.stage)) {
      await transaction.rollback();
      return res.status(409).json({
        error: "Endorsed or hired applicants can't be moved to another MRF",
      });
    }
    if (newMrf.id === app.mrf_id) {
      await transaction.rollback();
      return res
        .status(400)
        .json({ error: "Applicant is already in this MRF" });
    }

    app.outcome = "moved";
    app.released_at = new Date();
    app.release_reason = `Moved to ${newMrf.mrf_number}`;
    await app.save({ transaction });

    const newApp = await Application.create(
      {
        applicant_id: app.applicant_id,
        mrf_id: newMrf.id,
        site_id: newMrf.site_id,
        stage: "pooled",
        stage_entered_at: new Date(),
        counts_toward_mrf: false,
        outcome: "active",
      },
      { transaction },
    );

    // Create 201 checklist rows for the new application
    const documentTypes = await DocumentType.findAll({ transaction });
    await Document201.bulkCreate(
      documentTypes.map((dt) => ({
        application_id: newApp.id,
        document_type_id: dt.id,
        status: "missing",
      })),
      { transaction },
    );

    await transaction.commit();
    res.json({ data: newApp });
  } catch (err) {
    await transaction.rollback();
    res.status(500).json({ error: err.message });
  }
}

async function updateInterviewVerdict(req, res) {
  try {
    const { verdict, remarks } = req.body;
    if (!["pending", "passed", "not_passed"].includes(verdict)) {
      return res.status(400).json({ error: "Invalid verdict" });
    }

    const interview = await Interview.findByPk(req.params.id, {
      include: [{ model: Application, as: "application" }],
    });
    if (!interview)
      return res.status(404).json({ error: "Interview not found" });

    if (req.siteScope && interview.application?.site_id !== req.siteScope) {
      return res.status(403).json({ error: "Forbidden: site scope" });
    }

    const oldValue = { result: interview.result, remarks: interview.remarks };
    interview.result = verdict;
    interview.remarks = remarks?.trim() || null;
    interview.decided_at = verdict === "pending" ? null : new Date();
    interview.decided_by = verdict === "pending" ? null : req.user.id;
    await interview.save();

    await auditService.log({
      userId: req.user.id,
      action: "update_interview_verdict",
      entityType: "Interview",
      entityId: interview.id,
      oldValue,
      newValue: { result: interview.result, remarks: interview.remarks },
      req,
    });

    res.json({ data: interview });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

// Card 21: save remarks only (the floating panel). Leaves the verdict and decided_at alone.
async function updateInterviewRemarks(req, res) {
  try {
    const remarks =
      typeof req.body.remarks === "string" ? req.body.remarks.trim() : "";
    if (remarks.length > 5000) {
      return res.status(400).json({ error: "Remarks are too long (max 5000 characters)" });
    }

    const interview = await Interview.findByPk(req.params.id, {
      include: [{ model: Application, as: "application" }],
    });
    if (!interview)
      return res.status(404).json({ error: "Interview not found" });

    if (req.siteScope && interview.application?.site_id !== req.siteScope) {
      return res.status(403).json({ error: "Forbidden: site scope" });
    }

    const oldValue = { remarks: interview.remarks };
    interview.remarks = remarks || null;
    await interview.save();

    await auditService.log({
      userId: req.user.id,
      action: "update_interview_remarks",
      entityType: "Interview",
      entityId: interview.id,
      oldValue,
      newValue: { remarks: interview.remarks },
      req,
    });

    res.json({ data: interview });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

module.exports = {
  listByMrf,
  get,
  advanceStage,
  release,
  getIcs,
  scheduleInterview,
  sendInterviewEmail,
  moveToMrf,
  updateInterviewVerdict,
  updateInterviewRemarks,
};
