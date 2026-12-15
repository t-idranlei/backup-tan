const { sequelize, Applicant, Application } = require("../models");
const { Op } = require("sequelize");

async function createOrReuseApplication({
  applicant_id,
  first_name,
  middle_name,
  last_name,
  mobile,
  email,
  city,
  source,
  mrf,
  start_at_stage = "pooled",
  transaction,
}) {
  let applicant;

  if (applicant_id) {
    applicant = await Applicant.findByPk(applicant_id, { transaction });
    if (!applicant) throw new Error("Applicant not found");
  } else {
    const orConditions = [{ mobile }];
    if (email) orConditions.push({ email });

    applicant = await Applicant.findOne({
      where: { [Op.or]: orConditions },
      transaction,
      lock: transaction.LOCK.UPDATE,
    });

    if (!applicant) {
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
  }

  // Check if already active in another MRF
  const existingApp = await Application.findOne({
    where: { applicant_id: applicant.id, outcome: "active" },
    transaction,
  });

  if (existingApp && existingApp.mrf_id !== mrf.id) {
    throw new Error("Applicant is already in an active pool in another MRF.");
  }

  // Create the application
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

  return { applicant, application };
}

module.exports = { createOrReuseApplication };
