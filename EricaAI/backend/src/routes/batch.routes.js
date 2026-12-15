import { Router } from "express";
import { listUnattachedBatches } from "../controllers/supporting.controller.js";

const router = Router();

// GET /api/batches/unattached — scans with only supporting documents, not yet attached to an SOA
router.get("/unattached", listUnattachedBatches);

export default router;
