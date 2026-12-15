// backend/src/controllers/dashboardController.js
const { Op } = require("sequelize");
const {
  Application,
  Applicant,
  Mrf,
  Site,
  Document201,
  DocumentType,
  BatchEndorsement,
  BatchEndorsementApplicant,
} = require("../models");

// Today's date in Manila, as YYYY-MM-DD (same format as valid_until)
const todayKey = () =>
  new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Manila" });

// GET /api/dashboard/endorsed
// Endorsed / hired applicants, their 201 status and their endorsement batch.
async function endorsed(req, res) {
  try {
    const where = {
      stage: { [Op.in]: ["endorsed", "hired"] },
      outcome: "active",
    };
    if (req.siteScope) where.site_id = req.siteScope;

    const apps = await Application.findAll({
      where,
      include: [
        {
          model: Applicant,
          as: "applicant",
          attributes: [
            "id",
            "applicant_number",
            "first_name",
            "last_name",
            "mobile",
          ],
        },
        {
          model: Mrf,
          as: "mrf",
          attributes: ["id", "mrf_number", "position_name"],
        },
        { model: Site, as: "site", attributes: ["id", "code", "name"] },
        {
          model: Document201,
          as: "documents",
          separate: true,
          include: [
            {
              model: DocumentType,
              as: "document_type",
              attributes: ["name", "sort_order", "is_active"],
            },
          ],
        },
        {
          model: BatchEndorsementApplicant,
          as: "batch_entries",
          separate: true,
          include: [
            {
              model: BatchEndorsement,
              as: "batch",
              attributes: [
                "endorsed_at",
                "batch_start",
                "batch_end",
                "trainer",
              ],
            },
          ],
        },
      ],
    });

    const today = todayKey();

    const rows = apps.map((app) => {
      const docs = (app.documents || [])
        .filter((d) => d.document_type?.is_active !== false)
        .sort(
          (a, b) =>
            (a.document_type?.sort_order ?? 0) -
            (b.document_type?.sort_order ?? 0),
        );

      const lacking = [];
      let verified = 0;
      let received = 0;
      for (const d of docs) {
        const name = d.document_type?.name || "Document";
        if (d.status === "missing" || d.status === "rejected") {
          lacking.push({ id: d.id, name, reason: d.status });
        } else if (d.valid_until && d.valid_until < today) {
          lacking.push({
            id: d.id,
            name,
            reason: "expired",
            valid_until: d.valid_until,
          });
        } else if (d.status === "verified") {
          verified++;
        } else if (d.status === "received") {
          received++;
          lacking.push({ id: d.id, name, reason: "unverified" });
        }
      }

      // Latest batch this application was endorsed in
      const entry = [...(app.batch_entries || [])].sort(
        (a, b) =>
          new Date(b.batch?.endorsed_at || 0) -
          new Date(a.batch?.endorsed_at || 0),
      )[0];

      return {
        application_id: app.id,
        applicant_name:
          `${app.applicant?.first_name || ""} ${app.applicant?.last_name || ""}`.trim(),
        applicant_number: app.applicant?.applicant_number || null,
        mobile: app.applicant?.mobile || null,
        stage: app.stage,
        mrf: app.mrf
          ? {
              id: app.mrf.id,
              mrf_number: app.mrf.mrf_number,
              position_name: app.mrf.position_name,
            }
          : null,
        site_code: app.site?.code || null,
        endorsed_at: entry?.batch?.endorsed_at || app.stage_entered_at,
        batch_start: entry?.batch?.batch_start || null,
        trainer: entry?.batch?.trainer || null,
        training_outcome: entry?.outcome || null,
        docs: { total: docs.length, verified, received },
        lacking,
      };
    });

    // Most documents lacking first, then the longest-endorsed
    rows.sort(
      (a, b) =>
        b.lacking.length - a.lacking.length ||
        new Date(a.endorsed_at) - new Date(b.endorsed_at),
    );

    const allLacking = rows.flatMap((r) => r.lacking);
    const summary = {
      endorsed: rows.length,
      lacking: rows.filter((r) => r.lacking.length > 0).length,
      missing_docs: allLacking.filter(
        (l) => l.reason === "missing" || l.reason === "rejected",
      ).length,
      expired_docs: allLacking.filter((l) => l.reason === "expired").length,
      unverified_docs: allLacking.filter((l) => l.reason === "unverified")
        .length,
    };

    res.json({ data: { summary, rows } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

module.exports = { endorsed };
