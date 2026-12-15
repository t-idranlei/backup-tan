const express = require("express");
const router = express.Router();
const documentController = require("../controllers/documentController");
const auth = require("../middlewares/auth");
const siteScope = require("../middlewares/siteScope");
const { requireRole } = require("../middlewares/rbac");
const upload = require("../middlewares/upload");

router.use(auth);
router.use(siteScope);

router.get("/application/:applicationId", documentController.listByApplication);

router.patch(
  "/:id",
  requireRole("super_admin", "admin", "recruiter"),
  documentController.update,
);

router.post(
  "/:id/upload",
  requireRole("super_admin", "admin", "recruiter"),
  documentController.setUploadContext,
  upload.single("file"),
  documentController.uploadDocument,
);

module.exports = router;
