import { Router } from "express";
import multer from "multer";
import path from "path";
import { UPLOAD_DIR } from "../middleware/upload.middleware.js";
import { handleDocumentUpload } from "../controllers/document.controller.js";
import { updateLineRemarks } from "../controllers/line.controller.js";

const router = Router();
const upload = multer({ dest: path.join(UPLOAD_DIR, "temp") });

router.post("/:lineId/documents", upload.single("file"), handleDocumentUpload);
router.patch("/:lineId/remarks", updateLineRemarks);

export default router;
