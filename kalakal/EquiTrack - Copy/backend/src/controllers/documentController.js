const {
  Document201,
  DocumentType,
  Application,
  Applicant,
} = require("../models");
const auditService = require("../services/auditService");
const fs = require("fs");
const path = require("path");

function isExpired(validUntil) {
  if (!validUntil) return false;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const expiry = new Date(validUntil);
  return expiry < today;
}

async function listByApplication(req, res) {
  try {
    const application = await Application.findByPk(req.params.applicationId);
    if (!application)
      return res.status(404).json({ error: "Application not found" });

    if (req.siteScope && application.site_id !== req.siteScope) {
      return res.status(403).json({ error: "Forbidden: site scope" });
    }

    const documents = await Document201.findAll({
      where: { application_id: req.params.applicationId },
      include: [{ model: DocumentType, as: "document_type" }],
      order: [
        [{ model: DocumentType, as: "document_type" }, "sort_order", "ASC"],
      ],
    });

    // Add derived is_expired field
    const documentsWithExpiry = documents.map((doc) => {
      const plain = doc.toJSON();
      return {
        ...plain,
        is_expired: isExpired(plain.valid_until),
      };
    });

    const summary = {
      total: documents.length,
      missing: documents.filter((d) => d.status === "missing").length,
      received: documents.filter((d) => d.status === "received").length,
      verified: documents.filter((d) => d.status === "verified").length,
      rejected: documents.filter((d) => d.status === "rejected").length,
      expired: documentsWithExpiry.filter((d) => d.is_expired).length,
    };

    res.json({ data: documentsWithExpiry, summary });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function update(req, res) {
  try {
    const doc = await Document201.findByPk(req.params.id, {
      include: [{ model: Application, as: "application" }],
    });
    if (!doc) return res.status(404).json({ error: "Document not found" });

    const oldStatus = doc.status;
    const { status, id_number, valid_until, file_path, original_seen } =
      req.body;

    const validStatuses = ["missing", "received", "verified", "rejected"];
    if (status && !validStatuses.includes(status)) {
      return res.status(400).json({ error: "Invalid status" });
    }

    if (status) doc.status = status;
    if (id_number !== undefined) doc.id_number = id_number;
    if (valid_until !== undefined) doc.valid_until = valid_until;
    if (file_path !== undefined) doc.file_path = file_path;
    if (original_seen !== undefined) doc.original_seen = original_seen;
    if (status === "verified") {
      doc.verified_by = req.user.id;
      doc.verified_at = new Date();
    }
    await doc.save();

    await auditService.log({
      userId: req.user.id,
      action: "update_document_201",
      entityType: "Document201",
      entityId: doc.id,
      oldValue: { status: oldStatus },
      newValue: { status: doc.status },
      req,
    });

    res.json({ data: doc });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function setUploadContext(req, res, next) {
  try {
    const doc = await Document201.findByPk(req.params.id, {
      include: [
        { model: DocumentType, as: "document_type" },
        {
          model: Application,
          as: "application",
          include: [{ model: Applicant, as: "applicant" }],
        },
      ],
    });

    if (!doc) return res.status(404).json({ error: "Document not found" });
    if (!doc.application)
      return res.status(404).json({ error: "Application not found" });

    if (req.siteScope && doc.application.site_id !== req.siteScope) {
      return res.status(403).json({ error: "Forbidden: site scope" });
    }

    const first = (doc.application.applicant?.first_name || "unknown").replace(
      /[^a-zA-Z0-9]/g,
      "",
    );
    const last = (doc.application.applicant?.last_name || "unknown").replace(
      /[^a-zA-Z0-9]/g,
      "",
    );
    const appIdShort = doc.application.id.slice(0, 8);
    const folderName = `${first}_${last}_${appIdShort}`.slice(0, 80);

    req.uploadContext = {
      folderName,
      documentCode: doc.document_type?.code || "doc",
    };
    req.document = doc;
    next();
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function uploadDocument(req, res) {
  try {
    const doc = req.document;
    if (!doc) return res.status(404).json({ error: "Document not found" });
    if (!req.file) return res.status(400).json({ error: "No file uploaded" });

    const oldStatus = doc.status;

    // Build relative path
    const relativePath = path
      .relative(path.join(__dirname, "..", ".."), req.file.path)
      .replace(/\\/g, "/");

    doc.file_path = relativePath;
    doc.status = "received";
    doc.last_followup_at = new Date();

    if (req.body.id_number !== undefined)
      doc.id_number = req.body.id_number || null;
    if (req.body.valid_until !== undefined)
      doc.valid_until = req.body.valid_until || null;
    if (req.body.original_seen !== undefined) {
      doc.original_seen =
        req.body.original_seen === "true" || req.body.original_seen === true;
    }

    await doc.save();

    await auditService.log({
      userId: req.user.id,
      action: "upload_document_201",
      entityType: "Document201",
      entityId: doc.id,
      oldValue: { status: oldStatus },
      newValue: { status: doc.status, file_path: relativePath },
      req,
    });

    res.json({ data: doc });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

module.exports = {
  listByApplication,
  update,
  setUploadContext,
  uploadDocument,
};
