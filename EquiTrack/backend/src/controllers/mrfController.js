const {
  sequelize,
  Mrf,
  Site,
  Application,
  BatchEndorsement,
  BatchEndorsementApplicant,
} = require("../models");
const auditService = require("../services/auditService");
const { Op, fn, col } = require("sequelize");

async function list(req, res) {
  try {
    const where = {};

    // Site scoping
    if (req.siteScope) {
      where.site_id = req.siteScope;
    }

    // Filters
    if (req.query.track) {
      where.hiring_track = req.query.track; // 'With training' | 'No training'
    }
    if (req.query.status) {
      where.status = req.query.status;
    }
    if (req.query.q) {
      where[Op.or] = [
        { mrf_number: { [Op.like]: `%${req.query.q}%` } },
        { position_name: { [Op.like]: `%${req.query.q}%` } },
      ];
    }

    const mrfs = await Mrf.findAll({
      where,
      include: [{ model: Site, as: "site" }],
      order: [["date_needed", "ASC"]],
    });

    res.json({ data: mrfs });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function get(req, res) {
  try {
    const mrf = await Mrf.findByPk(req.params.id, {
      include: [{ model: Site, as: "site" }],
    });

    if (!mrf) return res.status(404).json({ error: "MRF not found" });

    if (req.siteScope && mrf.site_id !== req.siteScope) {
      return res.status(403).json({ error: "Forbidden: site scope" });
    }

    // Stats
    const counts = await Application.findAll({
      where: { mrf_id: mrf.id },
      attributes: ["stage", [require("sequelize").fn("COUNT", "*"), "count"]],
      group: ["stage"],
      raw: true,
    });

    const stats = {
      passed: mrf.passed_final_count,
      requested: mrf.requested_headcount,
      over: Math.max(0, mrf.passed_final_count - mrf.requested_headcount),
      still_to_fill: Math.max(
        0,
        mrf.requested_headcount - mrf.passed_final_count,
      ),
      stages: Object.fromEntries(
        counts.map((c) => [c.stage, parseInt(c.count, 10)]),
      ),
    };

    res.json({ data: mrf, stats });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function endorseBatch(req, res) {
  const transaction = await sequelize.transaction();
  try {
    const mrf = await Mrf.findByPk(req.params.id, { transaction });
    if (!mrf) {
      await transaction.rollback();
      return res.status(404).json({ error: "MRF not found" });
    }

    if (req.siteScope && mrf.site_id !== req.siteScope) {
      await transaction.rollback();
      return res.status(403).json({ error: "Forbidden: site scope" });
    }

    // Get ready_to_endorse apps (active only)
    const readyApps = await Application.findAll({
      where: {
        mrf_id: mrf.id,
        stage: "ready_to_endorse",
        outcome: "active",
      },
      transaction,
      lock: transaction.LOCK.UPDATE, // Lock para iwas double endorse
    });

    if (readyApps.length === 0) {
      await transaction.rollback();
      return res
        .status(400)
        .json({ error: "No applications ready to endorse" });
    }

    const { batch_start, batch_end, notes, trainer } = req.body;

    const batch = await BatchEndorsement.create(
      {
        mrf_id: mrf.id,
        endorsed_by: req.user.id,
        endorsed_at: new Date(),
        batch_start: batch_start || null,
        batch_end: batch_end || null,
        trainer: trainer || null,
        notes: notes || null,
      },
      { transaction },
    );

    // Create batch entries
    await Promise.all(
      readyApps.map((app) =>
        BatchEndorsementApplicant.create(
          {
            batch_id: batch.id,
            application_id: app.id,
            outcome: "pending",
          },
          { transaction },
        ),
      ),
    );

    // Advance apps to 'endorsed'
    await Application.update(
      { stage: "endorsed", stage_entered_at: new Date() },
      {
        where: { id: readyApps.map((a) => a.id) },
        transaction,
      },
    );

    await transaction.commit();

    // Audit log after commit (walang transaction support ang auditService)
    await auditService.log({
      userId: req.user.id,
      action: "endorse_batch",
      entityType: "BatchEndorsement",
      entityId: batch.id,
      newValue: { mrf_id: mrf.id, count: readyApps.length },
      req,
    });

    res.json({
      data: {
        batch,
        count: readyApps.length,
      },
    });
  } catch (err) {
    await transaction.rollback();
    res.status(500).json({ error: err.message });
  }
}

module.exports = { list, get, endorseBatch };
