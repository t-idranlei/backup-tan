import { Router } from "express";
import { assignDocument } from "../controllers/supporting.controller.js";

const router = Router();

// PATCH /api/documents/:id — assign a document to a claim line (or unassign with null)
router.patch("/:id", assignDocument);

export default router;
