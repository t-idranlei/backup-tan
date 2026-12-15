const {
  sequelize,
  Applicant,
  Application,
  Mrf,
  Site,
  Interview,
  Document201,
  DocumentType
} = require("../models");
const auditService = require("../services/auditService");
const { Op } = require("sequelize");
const fs = require("fs");
const path = require("path");

const { UPLOAD_DIR, toStoredPath } = require("../config/paths");

async function saveCv(applicant, file) {
  const first = (applicant.first_name || "unknown").replace(
    /[^a-zA-Z0-9]/g,
    "",
  );
  const last = (applicant.last_name || "unknown").replace(/[^a-zA-Z0-9]/g, "");
  const folderName = `${first}_${last}_${applicant.id.slice(0, 8)}`.slice(
    0,
    80,
  );
  const folderPath = path.join(UPLOAD_DIR, folderName);
  await fs.promises.mkdir(folderPath, { recursive: true });

  const ext = path.extname(file.originalname).toLowerCase();
  const fullPath = path.join(folderPath, `cv-${Date.now()}${ext}`);
  await fs.promises.writeFile(fullPath, file.buffer);
  return toStoredPath(fullPath);
}

// 1. Search Endpoint (Para sa Step 1 ng Mockup)
async function search(req, res) {
  try {
    const q = String(req.query.q || "").trim();
    if (!q) {
      const recent = await Applicant.findAll({
        order: [["created_at", "DESC"]],
        limit: 20,
      });
      return res.json({ data: recent });
    }
    if (q.length < 2) {
      return res.json({ data: [] });
    }

    const applicants = await Applicant.findAll({
      where: {
        [Op.and]: q
          .trim()
          .split(/\s+/)
          .slice(0, 4)
          .map((w) => {
            const digits = w.replace(/\D/g, "");
            const mobile = digits.startsWith("63")
              ? "0" + digits.slice(2)
              : digits;
            return {
              [Op.or]: [
                ...(digits.length >= 3
                  ? [{ mobile: { [Op.like]: `%${mobile}%` } }]
                  : []),
                { email: { [Op.like]: `%${w}%` } },
                { first_name: { [Op.like]: `%${w}%` } },
                { last_name: { [Op.like]: `%${w}%` } },
              ],
            };
          }),
      },
      limit: 5,
      include: [
        {
          model: Application,
          as: "applications",
          include: [
            {
              model: Mrf,
              as: "mrf",
              attributes: ["mrf_number", "position_name"],
            },
          ],
          order: [["created_at", "DESC"]],
          limit: 1,
        },
      ],
    });

    res.json({ data: applicants });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

// 2. Pool Endpoint (Para sa Step 3)
async function pool(req, res) {
  const transaction = await sequelize.transaction();
  try {
    const {
      applicant_id,
      first_name,
      middle_name,
      last_name,
      mobile,
      email,
      city,
      source,
      mrf_id,
      start_at_stage = "pooled",
      confirm_existing,
    } = req.body;

    if (!mrf_id) {
      await transaction.rollback();
      return res.status(400).json({ error: "mrf_id is required" });
    }

    const mrf = await Mrf.findByPk(mrf_id, { transaction });
    if (!mrf) {
      await transaction.rollback();
      return res.status(404).json({ error: "MRF not found" });
    }

    if (req.siteScope && mrf.site_id !== req.siteScope) {
      await transaction.rollback();
      return res.status(403).json({ error: "Forbidden: site scope" });
    }

    if (!applicant_id && mobile && !/^09\d{9}$/.test(mobile)) {
      await transaction.rollback();
      return res
        .status(400)
        .json({ error: "Mobile must be 09XXXXXXXXX (11 digits)" });
    }

    let applicant;

    // ── Resolve applicant ─────────────────────────────────────────
    if (applicant_id) {
      applicant = await Applicant.findByPk(applicant_id, { transaction });
      if (!applicant) {
        await transaction.rollback();
        return res.status(404).json({ error: "Applicant not found" });
      }
    } else {
      // Dedupe by mobile OR email
      const orConditions = [{ mobile }];
      if (email) orConditions.push({ email });

      applicant = await Applicant.findOne({
        where: { [Op.or]: orConditions },
        transaction,
        lock: transaction.LOCK.UPDATE,
      });

      // Kung may match at walang confirmation → 409
      if (applicant && !confirm_existing) {
        await transaction.rollback();
        return res.status(409).json({
          code: "EXISTING_APPLICANT",
          applicant: {
            id: applicant.id,
            applicant_number: applicant.applicant_number,
            first_name: applicant.first_name,
            last_name: applicant.last_name,
            cv_file_path: applicant.cv_file_path,
            cv_original_name: applicant.cv_original_name,
          },
        });
      }
    }

    // ── Required CV check ────────────────────────────────────────
    // Bagong applicant → kailangan may upload
    // Existing applicant → pwede walang upload kung may CV na
    const isNewApplicant = !applicant;
    if (!req.file && !applicant?.cv_file_path) {
      await transaction.rollback();
      return res.status(400).json({ error: "CV is required" });
    }

    // ── Create new applicant kung wala ───────────────────────────
    if (isNewApplicant) {
      // applicant_number via MAX (with lock)
      const lastApplicant = await Applicant.findOne({
        order: [["applicant_number", "DESC"]],
        transaction,
        lock: transaction.LOCK.UPDATE,
      });
      const lastSeq = lastApplicant
        ? parseInt(lastApplicant.applicant_number.split("-")[2], 10)
        : 0;
      const seq = String(lastSeq + 1).padStart(4, "0");
      const year = new Date().getFullYear();

      applicant = await Applicant.create(
        {
          applicant_number: `APP-${year}-${seq}`,
          first_name,
          middle_name: middle_name || null,
          last_name,
          mobile,
          email: email || null,
          city: city || null,
          source: source || null,
          on_file_since: new Date(),
        },
        { transaction },
      );
    }

    // ── One-active-MRF check ─────────────────────────────────────
    const existingApp = await Application.findOne({
      where: { applicant_id: applicant.id, outcome: "active" },
      transaction,
    });

    if (existingApp && existingApp.mrf_id !== mrf.id) {
      await transaction.rollback();
      return res.status(400).json({
        error:
          'Applicant is already in an active pool. Use "Move to another MRF".',
        existing_mrf_id: existingApp.mrf_id,
      });
    }

    // ── CV upload (kung may bagong file) ─────────────────────────
    let cvPath = null;
    if (req.file) {
      cvPath = await saveCv(applicant, req.file);
      applicant.cv_file_path = cvPath;
      applicant.cv_original_name = req.file.originalname.slice(0, 255);
      await applicant.save({ transaction });
    }

    // ── Create application ───────────────────────────────────────
    const application = await Application.create(
      {
        applicant_id: applicant.id,
        mrf_id: mrf.id,
        site_id: mrf.site_id,
        stage: start_at_stage,
        stage_entered_at: new Date(),
        counts_toward_mrf: false,
        outcome: "active",
      },
      { transaction },
    );

    // // Create 201 checklist rows for the new application
    //   const documentTypes = await DocumentType.findAll({ transaction });
    //   await Document201.bulkCreate(
    //     documentTypes.map((dt) => ({
    //       application_id: application.id,
    //       document_type_id: dt.id,
    //       status: 'missing',
    //     })),
    //     { transaction }
    //   );

    await transaction.commit();

    // Audit after commit (walang transaction support ang auditService)
    await auditService.log({
      userId: req.user.id,
      action: "pool_applicant",
      entityType: "Application",
      entityId: application.id,
      newValue: {
        applicant_id: applicant.id,
        mrf_id: mrf.id,
        stage: start_at_stage,
        cv_file_path: cvPath,
        reused_applicant: !isNewApplicant,
        confirmed_existing: !!confirm_existing,
      },
      req,
    });

    res.status(201).json({ data: { applicant, application } });
  } catch (err) {
    await transaction.rollback();

    // Unique constraint sa mobile → 409 (race condition fallback)
    if (err.name === "SequelizeUniqueConstraintError") {
      return res.status(409).json({
        code: "EXISTING_APPLICANT",
        error: "Applicant with this mobile already exists",
      });
    }

    res.status(500).json({ error: err.message });
  }
}

module.exports = { search, pool };
