const ExcelJS = require("exceljs");
const { Readable } = require("stream");
const { sequelize, Mrf, Applicant, Application } = require("../models");
const applicantService = require("../services/applicantService");
const auditService = require("../services/auditService");
const { Op } = require("sequelize");

const TEMPLATE_CSV = `first_name,middle_name,last_name,mobile,email,city,source,mrf_number,start_at_stage
Juan,,Dela Cruz,09171234567,juan@example.com,Manila,walk_in,MRF-2026-0001,pooled
Maria,,Santos,09181234567,maria@example.com,Makati,jobstreet,MRF-2026-0001,pooled`;

async function getTemplate(req, res) {
  // Pwede pa natin gawing .xlsx file ito later, pero goods na ang CSV template
  res.setHeader("Content-Type", "text/csv");
  res.setHeader(
    "Content-Disposition",
    'attachment; filename="equitrack_import_template.csv"',
  );
  res.send(TEMPLATE_CSV);
}

// Bagong parseFile function gamit si exceljs
async function parseFile(buffer) {
  const workbook = new ExcelJS.Workbook();

  try {
    await workbook.xlsx.load(buffer);
  } catch (err) {
    // Fallback for CSV
    const stream = Readable.from(buffer.toString());
    await workbook.csv.read(stream);
  }

  const worksheet = workbook.worksheets[0];
  if (!worksheet) throw new Error("Empty file");

  const rows = [];
  worksheet.eachRow((row, rowNumber) => {
    if (rowNumber === 1) return; // Skip header

    // Siguraduhing may laman yung unang cell bago isama (para iwas empty rows)
    const firstCell = row.getCell(1).text?.trim();
    if (!firstCell) return;

    rows.push({
      first_name: firstCell,
      middle_name: row.getCell(2).text?.trim() || null,
      last_name: row.getCell(3).text?.trim(),
      mobile: row.getCell(4).text?.trim(),
      email: row.getCell(5).text?.trim() || null,
      city: row.getCell(6).text?.trim() || null,
      source: row.getCell(7).text?.trim() || "walk_in",
      mrf_number: row.getCell(8).text?.trim(),
      start_at_stage: row.getCell(9).text?.trim() || "pooled",
    });
  });

  return rows;
}

async function processRows(rows, req) {
  const mrfs = await Mrf.findAll({
    attributes: ["id", "mrf_number", "site_id"],
    include: [{ association: "site", attributes: ["name", "code"] }],
  });
  const mrfMap = {};
  mrfs.forEach((m) => {
    mrfMap[m.mrf_number] = m;
  });

  const results = [];

  for (const [index, row] of rows.entries()) {
    const rowNum = index + 1;
    const errors = [];
    const data = { ...row, mobile: normalizeMobile(row.mobile) };

    // 1. Validation
    if (!data.first_name) errors.push("first_name is required");
    if (!data.last_name) errors.push("last_name is required");
    if (!data.mobile) errors.push("mobile is required");
    else if (!/^09\d{9}$/.test(data.mobile))
      errors.push("mobile must be 09XXXXXXXXX");

    // 2. MRF validation
    const mrf = mrfMap[row.mrf_number];
    if (!row.mrf_number) errors.push("mrf_number is required");
    else if (!mrf) errors.push(`MRF ${row.mrf_number} not found`);
    else if (req.siteScope && mrf.site_id !== req.siteScope)
      errors.push(`MRF outside your site`);

    const siteLabel = mrf?.site?.code
      ? `${mrf.site.code} (${mrf.site.name})`
      : mrf?.site?.name || "Unknown";

    if (!["pooled", "final_interview"].includes(data.start_at_stage)) {
      errors.push("start_at_stage must be pooled or final_interview");
    }

    if (errors.length > 0) {
      results.push({
        row: rowNum,
        status: "fix_needed",
        errors,
        data,
        site_name: siteLabel,
      });
      continue;
    }

    // 3. On File Dedupe Check
    const existing = await Applicant.findOne({
      where: {
        [Op.or]: [
          { mobile: data.mobile },
          ...(data.email ? [{ email: data.email }] : []),
        ],
      },
    });

    if (existing) {
      const activeApp = await Application.findOne({
        where: { applicant_id: existing.id, outcome: "active" },
      });

      if (activeApp) {
        const activeMrf = await Mrf.findByPk(activeApp.mrf_id);
        results.push({
          row: rowNum,
          status: "already_pooled",
          data,
          mrf_id: mrf.id,
          site_name: siteLabel,
          existing_applicant_id: existing.id,
          existing_applicant_number: existing.applicant_number,
          existing_mrf_number: activeMrf?.mrf_number,
        });
      } else {
        results.push({
          row: rowNum,
          status: "on_file",
          data,
          mrf_id: mrf.id,
          site_name: siteLabel,
          existing_applicant_id: existing.id,
          existing_applicant_number: existing.applicant_number,
        });
      }
    } else {
      results.push({
        row: rowNum,
        status: "ready",
        data,
        mrf_id: mrf.id,
        site_name: siteLabel,
      });
    }
  }

  return results;
}

async function check(req, res) {
  try {
    if (!req.file) return res.status(400).json({ error: "File is required" });
    const rows = await parseFile(req.file.buffer);
    const results = await processRows(rows, req);

    const summary = {
      total: results.length,
      ready: results.filter((r) => r.status === "ready").length,
      fix_needed: results.filter((r) => r.status === "fix_needed").length,
      on_file: results.filter((r) => r.status === "on_file").length,
      already_pooled: results.filter((r) => r.status === "already_pooled")
        .length,
    };

    res.json({ summary, data: results });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function commit(req, res) {
  const transaction = await sequelize.transaction();
  try {
    if (!req.file) {
      await transaction.rollback();
      return res.status(400).json({ error: "File is required" });
    }

    // Kunin yung decisions from frontend (e.g. { "4": "same_person", "5": "different_person" })
    const decisions = req.body.decisions ? JSON.parse(req.body.decisions) : {};

    const rows = await parseFile(req.file.buffer);
    const results = await processRows(rows, req);

    const imported = [];

    for (const row of results) {
      // Laktawan ang may errors at yung already pooled
      if (row.status === "fix_needed" || row.status === "already_pooled")
        continue;

      let targetApplicantId = null;

      if (row.status === "on_file") {
        const decision = decisions[row.row];
        if (decision === "same_person") {
          targetApplicantId = row.existing_applicant_id;
        } else if (decision === "different_person") {
          // Para gawing "different person", kailangan nating i-bypass yung dedupe.
          // Since unique ang mobile sa DB, kailangan nating i-treat siya as new applicant.
          // (Note: Baka mag-fail sa DB unique constraint kung same mobile.
          // Sa totoong buhay, dapat ibahin yung mobile ng "Different person").
          targetApplicantId = null;
        } else {
          continue; // Walang decision, skip muna
        }
      }

      const mrf = await Mrf.findByPk(row.mrf_id, { transaction });

      const { application } = await applicantService.createOrReuseApplication({
        ...row.data,
        applicant_id: targetApplicantId,
        mrf,
        transaction,
      });

      imported.push(application.id);
    }

    await transaction.commit();

    await auditService.log({
      userId: req.user.id,
      action: "import_applicants",
      entityType: "Application",
      newValue: { count: imported.length, batch_size: results.length },
      req,
    });

    res.json({
      message: `Successfully imported ${imported.length} applicants.`,
    });
  } catch (err) {
    await transaction.rollback();
    res.status(500).json({ error: err.message });
  }
}

function normalizeMobile(mobile) {
  if (!mobile) return mobile;
  
  let digits = mobile.replace(/\D/g, '');

  if (digits.startsWith('639') && digits.length === 12) {
    digits = '0' + digits.substring(2);
  } else if (digits.startsWith('63') && digits.length === 11) {
    digits = '0' + digits.substring(2);
  } else if (digits.startsWith('9') && digits.length === 10) {
    digits = '0' + digits; 
  }
  if (digits.length === 11 && digits.startsWith('09')) {
    return digits;
  }

  return mobile;
}

module.exports = { getTemplate, check, commit, normalizeMobile };
